import {classifyPokerUtility,isGgProcess,fitPokerUtilitySlot} from './poker-workspace.js';

const near=(a,b,tolerance=2)=>!!a&&!!b&&['x','y','width','height'].every(k=>Math.abs(a[k]-b[k])<=tolerance);
// macOS fixed-size plans (plan.fixedTableSize): a fixed tool window is
// recognised within 2 px of its size, and the window server can report it a
// pixel or two larger for a moment after a move, so its slot is matched with
// the same tolerance. Windows plans keep the exact fit.
function fitSlot(plan,region,info){
  const fit=fitPokerUtilitySlot(region,info,plan.scaleFactor);
  if(fit||!plan.fixedTableSize||!region)return fit;
  const fixed=['width','height'].every(k=>Number.isFinite(info?.min?.[k])&&info.min[k]===info.max?.[k]&&info.min[k]<=region[k]+2);
  return fixed?{...region}:null;
}

export class WorkspaceManager {
  constructor({adapter,error=()=>{}}){this.adapter=adapter;this.error=error;this.assigned=new Map();this.drift=new Map();this.bindings=new Map();this.capacityErrors=new Map();this.origins=new Map();}
  sync(windows,plan,now=Date.now()){
    if(!plan){this.assigned.clear();this.drift.clear();this.bindings.clear();this.capacityErrors.clear();this.origins.clear();return;}
    const records=[],seen=new Set(),present=new Set(),slotless=[];
    for(const win of windows){
      try{
        if(!isGgProcess(win)||!this.adapter.visible(win))continue;
        const info=this.adapter.inspect(win),role=classifyPokerUtility(win,info);
        if(!role)continue;
        present.add(win.id);
        const keys=Object.keys(plan.slots).filter(k=>k===role||new RegExp(`^${role}[2-9]$`).test(k));
        if(!keys.length){slotless.push({win,info});continue;}
        const identity=JSON.stringify([win.processId,win.path,role]);
        const shared=Array.isArray(plan.sharedRoles)&&plan.sharedRoles.includes(role);
        records.push({win,info,role,keys,identity,shared});seen.add(win.id);
      }catch(error){this.error(error);}
    }
    for(const map of [this.bindings,this.assigned,this.drift,this.capacityErrors])for(const id of map.keys())if(!seen.has(id))map.delete(id);
    for(const id of this.origins.keys())if(!present.has(id))this.origins.delete(id);
    const used=new Set();
    // Reserve all existing owners before allocating newly opened windows. A
    // change in focus/z-order must never let a new replay steal another's slot.
    for(const r of records){
      const binding=this.bindings.get(r.win.id);
      if(binding&&binding.identity===r.identity&&r.keys.includes(binding.slotKey)&&(r.shared||!used.has(binding.slotKey))&&
        fitSlot(plan,plan.slots[binding.slotKey],r.info))used.add(binding.slotKey);
      else this.bindings.delete(r.win.id);
    }
    records.sort((a,b)=>Number(a.win.id)-Number(b.win.id));
    for(const {win,info,role,keys,identity,shared} of records){
      try{
        let binding=this.bindings.get(win.id);
        if(!binding){
          const slotKey=keys.find(k=>(shared||!used.has(k))&&fitSlot(plan,plan.slots[k],info));
          if(!slotKey){
            if(plan.fixedTableSize)slotless.push({win,info});
            const capacityKey=JSON.stringify([identity,keys.map(k=>plan.slots[k])]);
            if(this.capacityErrors.get(win.id)!==capacityKey){this.capacityErrors.set(win.id,capacityKey);this.error(new Error(`No free compatible ${role} slot; window left unchanged.`));}
            this.assigned.delete(win.id);this.drift.delete(win.id);continue;
          }
          binding={identity,slotKey,pid:win.processId};this.bindings.set(win.id,binding);used.add(slotKey);
        }
        this.capacityErrors.delete(win.id);
        const slot=fitSlot(plan,plan.slots[binding.slotKey],info);
        const key=JSON.stringify([identity,binding.slotKey,slot]);
        const current=this.adapter.bounds(win);
        // macOS: remember where the tool was before GridRoll first docked it,
        // recorded before the move (a move is confirmed only on a later scan).
        if(plan.fixedTableSize)this.origins.set(win.id,{origin:this.origins.get(win.id)?.origin||current,docked:slot});
        if(Object.keys(slot).every(k=>Math.abs(current[k]-slot[k])<=2)){
          this.assigned.set(win.id,key);this.drift.delete(win.id);continue;
        }
        if(this.assigned.get(win.id)===key){
          const boundsKey=JSON.stringify(current),previous=this.drift.get(win.id);
          if(previous?.boundsKey!==boundsKey){this.drift.set(win.id,{boundsKey,changed:now});continue;}
          if(this.adapter.isDragging?.(win)||now-previous.changed<250)continue;
        }
        if(this.adapter.place(win,slot,info,plan.scaleFactor)!==false){this.assigned.set(win.id,key);this.drift.delete(win.id);}
      }catch(error){this.error(error);}
    }
    // macOS: when tables grow (more tables, larger tables) a docked tool can
    // lose its slot. It would then sit over a table, so it goes back to where
    // it was before GridRoll docked it, unless the user has moved it since.
    for(const {win,info} of slotless){
      try{
        const record=this.origins.get(win.id);
        if(!record)continue;
        this.origins.delete(win.id);
        const current=this.adapter.bounds(win);
        if(near(current,record.docked)&&!this.adapter.isDragging?.(win))
          this.adapter.place(win,{...record.origin,width:current.width,height:current.height},info,plan.scaleFactor);
      }catch(error){this.error(error);}
    }
  }
}

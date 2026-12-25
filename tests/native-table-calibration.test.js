import test from 'node:test';
import assert from 'node:assert/strict';
import {inferNativeTableAspectRatio} from '../src/native-window-bounds.js';
import {AutomaticPokerWorkspace} from '../src/automatic-poker-workspace.js';
import {TableLayoutManager} from '../src/table-layout-manager.js';
import {createSimulationModel} from '../src/simulation-model.js';
import {calculatePokerWorkspace} from '../src/poker-workspace.js';

const target=[{x:0,y:0,width:1242,height:887},{x:0,y:887,width:1242,height:887},
 {x:1242,y:0,width:1242,height:887},{x:1242,y:887,width:1242,height:887}];
const observed=[{x:9,y:0,width:1221,height:885},{x:9,y:885,width:1221,height:885},
 {x:1251,y:0,width:1221,height:885},{x:1251,y:885,width:1221,height:885}];

test('reported four-table 150% native shrink implies a common 1.38 aspect',()=>{
 assert.equal(inferNativeTableAspectRatio(target,observed,1.5),1.38);
});
test('does not infer a native constraint from normal rounding, a moved table, or unequal sizes',()=>{
 assert.equal(inferNativeTableAspectRatio(target,target.map(r=>({...r,height:886.5})),1.5),null);
 const moved=structuredClone(observed);moved[2].x+=100;
 assert.equal(inferNativeTableAspectRatio(target,moved,1.5),null);
 const unequal=structuredClone(observed);unequal[0].width-=30;
 assert.equal(inferNativeTableAspectRatio(target,unequal,1.5),null);
 assert.equal(inferNativeTableAspectRatio(target.slice(0,1),observed.slice(0,1),1.5),null);
});

test('a settled native clamp calibrates the automatic planner once, retaining tool reservations',()=>{
 const work={x:0,y:0,width:3840,height:2088},scale=1.5;
 const profile={id:'automatic',monitorId:'primary',rows:0,columns:0,gap:0,margin:0};
 const config={enabled:true,autoArrange:true,arrangeOnStartup:true,lockLayout:false,activeProfileId:profile.id,profiles:[profile]};
 const model=createSimulationModel();model.setScale(scale);
 model.tables.forEach((w,i)=>{w.visible=i<4;
  const set=w.setBounds.bind(w);
  // A synthetic client accepting the bounded aspect and pixel granularity
  // observed in the 1.3.1 user's four-table diagnostics; not a native GG test.
  w.setBounds=r=>{const p=Object.fromEntries(Object.entries(r).map(([k,v])=>[k,Math.floor(v*scale)]));
   const h=Math.floor(p.height/3)*3, width=Math.min(p.width,Math.floor(h*1.38+1e-7));
   set({x:(p.x+Math.floor((p.width-width)/2))/scale,y:Math.floor(p.y/3)*3/scale,width:width/scale,height:h/scale});};
 });
 const monitor=model.windowManager.getMonitors()[0];monitor.getWorkArea=()=>work;monitor.getBounds=()=>work;
 const session=new AutomaticPokerWorkspace();let plan;
 const manager=new TableLayoutManager({windowManager:model.windowManager,canMove:model.workspaceAdapter.visible,
  getLayoutWorkArea:()=>plan?.tableArea,getLayoutTargets:(_,windows)=>session.targetsFor(windows)});
 const scan=now=>{const result=session.prepare({tables:model.tables,nativeWindows:model.windowManager.getWindows(),
  adapter:model.workspaceAdapter,monitor:{workArea:work,scaleFactor:scale},profile,now});
  plan=result.plan;manager.maybeArrange(result.layoutWindows,config);};
 scan(0);scan(2100);
 assert.equal(plan.tableRects[0].width,1242);assert.equal(plan.tableRects[0].height,887);
 scan(2400);
 assert.equal(plan.tableRects[0].height,887,'one readback is not enough');
 scan(2700);
 assert.equal(plan.tableRects[0].width,1242);assert.equal(plan.tableRects[0].height,900);
 assert.equal(plan.nativeTableAspectRatio,1.38);
 assert.equal(plan.tableRects[2].x,plan.tableRects[0].x+plan.tableRects[0].width);
 assert.equal(plan.tableRects[1].y,plan.tableRects[0].y+plan.tableRects[0].height);
 for(const owner of session.reservations)assert.deepEqual(model.tables.find(w=>w.id===owner.id).physicalBounds(),owner.target);
 for(const t of plan.tableRects)for(const s of Object.values(plan.slots))assert.ok(t.x+t.width<=s.x||s.x+s.width<=t.x||t.y+t.height<=s.y||s.y+s.height<=t.y);
 assert.equal(plan.slots.notes.width,606);assert.equal(plan.slots.notes.height,873);
 const writes=model.moves.length;
 for(let i=0;i<20;i++)scan(3000+i*500);
 assert.equal(model.moves.length,writes,'no repeated resizing on steady scans');
});

test('calibrated geometry retains minimum sizes and non-overlap across automatic counts and DPI',()=>{
 for(const scale of [1,1.25,1.5,1.75,2])for(let count=1;count<=12;count++){
  const work={x:-3840,y:0,width:3840,height:2088};
  const p=calculatePokerWorkspace(work,count,{scaleFactor:scale,automaticPolicy:true,tableAspectRatio:1.38});
  if(p.mode!=='full')continue;
  for(const r of p.tableRects){assert.ok(r.width>=560*scale&&r.height>=415*scale);
   assert.ok(r.x>=work.x&&r.y>=work.y&&r.x+r.width<=work.x+work.width&&r.y+r.height<=work.y+work.height);
   for(const s of [...p.tableRects.filter(x=>x!==r),...Object.values(p.slots)])
    assert.ok(r.x+r.width<=s.x||s.x+s.width<=r.x||r.y+r.height<=s.y||s.y+s.height<=r.y);
  }
 }
});

test('asynchronous native size changes are measured on settled scans, not immediately after MoveWindow',()=>{
 const work={x:0,y:0,width:3840,height:2088},scale=1.5;
 const profile={id:'automatic',monitorId:'primary',rows:0,columns:0,gap:0,margin:0};
 const config={enabled:true,autoArrange:true,arrangeOnStartup:true,lockLayout:false,activeProfileId:profile.id,profiles:[profile]};
 const model=createSimulationModel();model.setScale(scale);
 let now=0,dragging=false;
 const pending=new Map();
 const adapter={...model.workspaceAdapter,isDragging:()=>dragging};
 model.tables.forEach((w,i)=>{w.visible=i<4;const set=w.setBounds.bind(w);
  w.setBounds=r=>{
   set(r); // Immediate readback returns the requested size.
   const p=w.physicalBounds(),h=Math.floor(p.height/3)*3,width=Math.min(p.width,Math.floor(h*1.38+1e-7));
   pending.set(w.id,{due:now+200,rect:{x:p.x+Math.floor((p.width-width)/2),y:Math.floor(p.y/3)*3,width,height:h}});
  };
 });
 const monitor=model.windowManager.getMonitors()[0];monitor.getWorkArea=()=>work;monitor.getBounds=()=>work;
 const session=new AutomaticPokerWorkspace();let plan;
 const manager=new TableLayoutManager({windowManager:model.windowManager,canMove:adapter.visible,now:()=>now,isDragging:()=>dragging,deferRecovery:()=>session.calibrationStatus.state==='sampling',
  getLayoutWorkArea:()=>plan?.tableArea,getLayoutTargets:(_,windows)=>session.targetsFor(windows)});
 const scan=time=>{now=time;for(const w of model.tables){const p=pending.get(w.id);if(p&&p.due<=now){w.setPhysicalBounds(p.rect);pending.delete(w.id);}}
  const result=session.prepare({tables:model.tables,nativeWindows:model.windowManager.getWindows(),adapter,
   monitor:{workArea:work,scaleFactor:scale},profile,now});plan=result.plan;manager.maybeArrange(result.layoutWindows,config);
 };
 scan(0);scan(2100);assert.equal(plan.tableRects[0].height,887);
 // All four adjust only after the write; the first settled observation is insufficient.
 scan(2400);assert.equal(plan.tableRects[0].height,887);
 dragging=true;scan(2700);assert.equal(plan.tableRects[0].height,887,'do not calibrate with a mouse button down');
 dragging=false;scan(3000);assert.equal(plan.tableRects[0].height,887,'require a fresh stable sample after release');
 scan(3300);assert.equal(plan.nativeTableAspectRatio,1.38);
 assert.equal(plan.tableRects[0].height,900);
 scan(3550);assert.deepEqual(session.reservations.map(r=>model.tables.find(w=>w.id===r.id).physicalBounds()),plan.tableRects);
 const writes=model.moves.length;for(let i=0;i<20;i++)scan(3800+i*500);
 assert.equal(model.moves.length,writes,'no repeated writes after settling');
});

test('recovery does not overwrite a late native readback before two stable samples',()=>{
 const work={x:0,y:0,width:3840,height:2088},scale=1.5,profile={id:'automatic',monitorId:'primary',rows:0,columns:0,gap:0,margin:0};
 const config={enabled:true,autoArrange:true,arrangeOnStartup:true,activeProfileId:profile.id,profiles:[profile]};
 const model=createSimulationModel();model.setScale(scale);model.tables.forEach((w,i)=>w.visible=i<4);
 const monitor=model.windowManager.getMonitors()[0];monitor.getWorkArea=()=>work;monitor.getBounds=()=>work;
 const session=new AutomaticPokerWorkspace();let plan,now=0;
 const manager=new TableLayoutManager({windowManager:model.windowManager,canMove:model.workspaceAdapter.visible,now:()=>now,
  deferRecovery:()=>session.calibrationStatus.state==='sampling',getLayoutWorkArea:()=>plan?.tableArea,getLayoutTargets:(_,windows)=>session.targetsFor(windows)});
 const scan=t=>{now=t;const result=session.prepare({tables:model.tables,nativeWindows:model.windowManager.getWindows(),adapter:model.workspaceAdapter,monitor:{workArea:work,scaleFactor:scale},profile,now});plan=result.plan;manager.maybeArrange(result.layoutWindows,config);};
 scan(0);scan(2100);const writes=model.moves.length;
 for(const [i,w] of model.tables.slice(0,4).entries())w.setPhysicalBounds(observed[i]);
 scan(3600);assert.equal(session.calibrationStatus.state,'sampling');assert.equal(model.moves.length,writes,'do not retry the incompatible target at the recovery deadline');
 scan(3900);assert.equal(plan.nativeTableAspectRatio,1.38);assert.equal(session.calibrationStatus.state,'calibrated');
});

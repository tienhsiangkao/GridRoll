import {calculatePokerWorkspace,isGgProcess,classifyPokerUtility} from './poker-workspace.js';
import {stakeBadgeForTitle} from './table-stakes.js';
import {inferNativeTableAspectRatio} from './native-window-bounds.js';
const key=r=>`${r.pid??r.processId}:${r.id}`;
const goodMinimum=m=>m&&['width','height'].every(k=>Number.isFinite(m[k])&&m[k]>0);
const TABLE_SETTLE_MS=2000;
const NATIVE_SAMPLE_SETTLE_MS=300,NATIVE_SAMPLE_WINDOW_MS=15000,NATIVE_SAMPLE_MAX_GAP_MS=3000;
const boundsKey=r=>Object.fromEntries(['x','y','width','height'].map(k=>[k,r?.[k]]));
const unavailable=message=>({mode:'unavailable',layout:'automatic-count-grid',tableArea:null,tableRects:null,slots:{},sharedRoles:['replay'],message});

// One identity/count lifecycle for every automatic GG layout. Native operations
// stay in the existing placement managers; this class only returns a plan.
export class AutomaticPokerWorkspace {
 kind='automatic-counts';
 #owners=new Map();#minimums=new Map();#arrival=new Map();#nextOrder=1;
 #pending=null;#plan=null;#planKey='';
 #displayKey='';#nativeAspect=null;
 #calibrationStarted=null;#nativeSample=null;#calibrationStatus={state:'idle'};
 get active(){return this.#owners.size>0;}
 get calibrationStatus(){return {...this.#calibrationStatus};}
 #ordered(){return [...this.#owners.values()].sort((a,b)=>b.level-a.level||a.order-b.order);}
 get reservations(){return this.#ordered().map((r,slot)=>({...r,slot,target:this.#plan?.tableRects?.[slot]?{...this.#plan.tableRects[slot]}:null}));}
 reset({preserveMinimums=false}={}){this.#owners.clear();this.#pending=null;this.#plan=null;this.#planKey='';this.#displayKey='';this.#nativeAspect=null;this.#calibrationStarted=null;this.#nativeSample=null;this.#calibrationStatus={state:'idle'};this.#arrival.clear();this.#nextOrder=1;if(!preserveMinimums)this.#minimums.clear();}
 targetsFor(windows){
  if(this.#plan?.mode!=='full')return null;
  const targets=new Map(this.reservations.map(r=>[key(r),r.target]));
  return windows.map(w=>targets.get(key(w)));
 }
 // Sample the complete grid before the table manager writes again. GG may
 // report the requested bounds immediately after MoveWindow, then constrain
 // them later. Require two coherent, stable pre-write scans within a bounded
 // startup/reflow window; never calibrate from arbitrary idle or drag states.
 #observeStableNativeBounds({windows,adapter,monitor,now,blocked}){
  if(this.#nativeAspect!==null||this.#plan?.mode!=='full'||this.#calibrationStarted===null)return false;
  const invalidate=state=>{this.#nativeSample=null;this.#calibrationStatus={state};return false;};
  if(!Number.isFinite(now)||now<this.#calibrationStarted||now-this.#calibrationStarted>NATIVE_SAMPLE_WINDOW_MS)return invalidate('expired');
  if(blocked||this.#pending||windows.length!==this.#owners.size||windows.length<2)return invalidate('waiting-complete-grid');
  try{if(adapter.isDragging?.()!==false)return invalidate('waiting-mouse-release');}catch{return invalidate('waiting-mouse-release');}
  const ordered=[...windows].sort((a,b)=>key(a).localeCompare(key(b))),targets=this.targetsFor(ordered);
  let actual;try{actual=ordered.map(w=>adapter.bounds(w));}catch{return invalidate('unavailable-readback');}
  const ratio=inferNativeTableAspectRatio(targets,actual,monitor.scaleFactor);
  if(ratio===null)return invalidate('no-uniform-shrink');
  const sampleKey=JSON.stringify([ordered.map(key),targets.map(boundsKey)]);
  const tolerance=Math.max(1,monitor.scaleFactor);
  const consistent=this.#nativeSample?.key===sampleKey&&Math.abs(this.#nativeSample.ratio-ratio)<=.002&&
   actual.every((r,i)=>['x','y','width','height'].every(k=>Math.abs(r[k]-this.#nativeSample.actual[i][k])<=tolerance));
  if(!consistent||now<this.#nativeSample.last||now-this.#nativeSample.last>NATIVE_SAMPLE_MAX_GAP_MS){
   this.#nativeSample={key:sampleKey,since:now,last:now,ratio,actual:actual.map(boundsKey)};this.#calibrationStatus={state:'sampling',ratio};return false;
  }
  this.#nativeSample.last=now;
  if(now-this.#nativeSample.since<NATIVE_SAMPLE_SETTLE_MS)return false;
  this.#nativeAspect=ratio;this.#nativeSample=null;this.#calibrationStatus={state:'calibrated',ratio};return true;
 }
 #remember(win,adapter){
  const identity=key(win);let minimum;
  try{minimum=adapter.inspect(win)?.min;}catch{}
  if(goodMinimum(minimum)){this.#minimums.delete(identity);this.#minimums.set(identity,{width:minimum.width,height:minimum.height});}
  while(this.#minimums.size>512){const stale=[...this.#minimums.keys()].find(k=>!this.#owners.has(k));if(!stale)break;this.#minimums.delete(stale);}
  return this.#minimums.has(identity);
 }
 #geometry(monitor,profile,now,replayCount,challengeOpen){
  if(!this.active)return null;
  const minimum={width:0,height:0};
  for(const k of this.#owners.keys()){
   const m=this.#minimums.get(k);if(!m)return unavailable('Waiting for verified table size limits.');
   for(const d of ['width','height'])minimum[d]=Math.max(minimum[d],m[d]);
  }
  const displayKey=JSON.stringify([monitor.workArea,monitor.scaleFactor]);
  if(displayKey!==this.#displayKey){this.#displayKey=displayKey;this.#nativeAspect=null;this.#nativeSample=null;}
  const signature=JSON.stringify([monitor.workArea,monitor.scaleFactor,this.#owners.size,minimum,profile,replayCount,challengeOpen,this.#nativeAspect]);
  if(signature!==this.#planKey){
   const options={scaleFactor:monitor.scaleFactor,tableMinimum:minimum,profile,replayCount,challengeOpen,automaticPolicy:true};
   const calibrated=calculatePokerWorkspace(monitor.workArea,this.#owners.size,{...options,tableAspectRatio:this.#nativeAspect??1.4});
   this.#plan=calibrated.mode==='full'&&this.#nativeAspect!==null?{...calibrated,nativeTableAspectRatio:this.#nativeAspect}:
    this.#nativeAspect===null?calibrated:calculatePokerWorkspace(monitor.workArea,this.#owners.size,options);
   this.#planKey=signature;
   this.#nativeSample=null;
   if(this.#nativeAspect===null){this.#calibrationStarted=Number.isFinite(now)?now:null;this.#calibrationStatus={state:'waiting-readback'};}
   else this.#calibrationStatus={state:this.#plan.nativeTableAspectRatio?'calibrated':'calibrated-ratio-infeasible',ratio:this.#nativeAspect};
  }
  return this.#plan;
 }
 prepare({tables,nativeWindows,adapter,monitor,profile,now=performance.now(),mixedPresence=false,replayCount=1}){
  const visible=tables.filter(w=>{try{return adapter.visible(w)===true;}catch{return false;}});
  const gg=visible.filter(isGgProcess),matched=new Map(gg.map(w=>[key(w),w]));
  if((!this.active&&visible.length!==gg.length)||(!this.active&&!gg.length)||
    ((profile.rows||profile.columns)&&visible.length!==gg.length)){
   if(this.active)this.reset({preserveMinimums:true});
   return {plan:null,layoutWindows:visible};
  }
  if(profile.rows||profile.columns){
   // Explicit grids keep their fixed shape and existing manual semantics.
   this.reset({preserveMinimums:true});
   const minimum={width:560,height:415};
   for(const w of visible){this.#remember(w,adapter);const m=this.#minimums.get(key(w));if(m)for(const d of ['width','height'])minimum[d]=Math.max(minimum[d],m[d]);}
   return {plan:calculatePokerWorkspace(monitor.workArea,visible.length,{scaleFactor:monitor.scaleFactor,tableMinimum:minimum,profile,replayCount}),layoutWindows:visible};
  }
  const native=new Map(nativeWindows.map(w=>[key(w),w])),states=new Map();
  const read=w=>{const k=key(w);if(!states.has(k)){try{states.set(k,adapter.layoutState?.(w));}catch{states.set(k,null);}}return states.get(k);};
  const positive=w=>{const s=read(w);return s?.nativeVisible===true&&s.minimized===false&&s.cloaked===false;};
  let blocked=mixedPresence||visible.length!==gg.length||!Number.isFinite(now),allDestroyed=this.active;
  const desired=new Map();
  for(const [k,owner]of this.#owners){
   const win=native.get(k);
   if(!win){
    let dead=false;try{dead=adapter.isAlive(owner)===false;}catch{}
    if(!dead){blocked=true;allDestroyed=false;desired.set(k,owner);}continue;
   }
   allDestroyed=false;
   const state=read(win);
   if(state?.nativeVisible===false&&state.minimized===false&&state.cloaked===false)continue;
   desired.set(k,owner);
   if(!positive(win)||!matched.has(k))blocked=true;
  }
  for(const win of gg){
   const k=key(win);
   if(!this.#owners.has(k)&&desired.size>=144){blocked=true;continue;}
   if(!native.has(k)||!positive(win)){blocked=true;continue;}
   if(!this.#remember(win,adapter)){blocked=true;continue;}
   if(!this.#arrival.has(k))this.#arrival.set(k,this.#nextOrder++);
   let level=0;try{level=stakeBadgeForTitle(win.getTitle?.()||'')?.level||0;}catch{}
   const record={id:win.id,pid:win.processId,level,order:this.#arrival.get(k)};
   desired.set(k,record);
   if(this.#owners.has(k))this.#owners.set(k,record);
  }
  // Once every GG owner is positively destroyed, unrelated clients must not
  // keep a dead GG session alive. They return to their ordinary routing.
  if(allDestroyed&&!gg.length)blocked=!Number.isFinite(now);
  const topology=records=>JSON.stringify([...records.keys()].sort());
  // Five and six share the same slots. Take over this expansion promptly so
  // GG's interim five-table arrangement does not linger during the debounce.
  const fillsSixPreset=this.#owners.size>=4&&this.#owners.size<desired.size&&desired.size<=6&&
    [...this.#owners.keys()].every(identity=>desired.has(identity));
  if(blocked||(!desired.size&&!allDestroyed)||!Number.isFinite(now))this.#pending=null;
  else if(topology(desired)===topology(this.#owners))this.#pending=null;
  else if(fillsSixPreset){this.#owners=new Map(desired);this.#pending=null;}
  else{
   const proposal=topology(desired);
   if(!this.#pending||this.#pending.key!==proposal||now<this.#pending.last||now-this.#pending.last>5000)this.#pending={key:proposal,since:now,last:now};
   else{
    this.#pending.last=now;
    if(now-this.#pending.since>=TABLE_SETTLE_MS){
     if(!desired.size)this.reset();
     else if(desired.size<=144){this.#owners=new Map(desired);this.#pending=null;}
    }
   }
  }
  // A raw-hidden GG window can return with the same identity while its size
  // query temporarily fails. Keep its last verified constraints, bounded.
  for(const map of [this.#minimums,this.#arrival]){
   for(const k of map.keys())if(!this.#owners.has(k)&&!desired.has(k)&&!native.has(k)){
    const [pid,id]=k.split(':').map(Number);let dead=false;
    try{dead=adapter.isAlive({pid,id})===false;}catch{}
    if(dead)map.delete(k);
   }
   while(map.size>512){const stale=[...map.keys()].find(k=>!this.#owners.has(k)&&!desired.has(k));if(!stale)break;map.delete(stale);}
  }
  const challengeOpen=this.#owners.size===4 && replayCount===0 && nativeWindows.some(w=>{
   try{return classifyPokerUtility(w)==='challenge' && adapter.visible(w)!==false;}
   catch{return true;}
  });
  let plan=this.#geometry(monitor,profile,now,replayCount,challengeOpen);
  if(!this.active){
   if(!gg.length&&visible.length&&!this.#plan)return {plan:null,layoutWindows:visible};
   return {plan:gg.length?unavailable('Waiting for verified GG table metadata.'):null,layoutWindows:[]};
  }
  const layoutWindows=gg.filter(w=>this.#owners.has(key(w))&&positive(w));
  if(this.#observeStableNativeBounds({windows:layoutWindows,adapter,monitor,now,blocked}))plan=this.#geometry(monitor,profile,now,replayCount,challengeOpen);
  return {plan,layoutWindows};
 }
}

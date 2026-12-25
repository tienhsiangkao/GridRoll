import test from 'node:test';
import assert from 'node:assert/strict';
import {TableLayoutManager} from '../src/table-layout-manager.js';
import {calculatePokerWorkspace} from '../src/poker-workspace.js';
import {isWptGlobalTableWindow} from '../src/window-classifier.js';
import {createSimulationModel} from '../src/simulation-model.js';
const area={x:0,y:0,width:3840,height:2088};
const config={enabled:true,autoArrange:true,lockLayout:true,profiles:[{id:'default',monitorId:'primary',rows:0,columns:0,gap:0,margin:0}]};
for(const count of [4,6,8])for(const replayCount of [0,1])test('GG 150% delayed shrink '+count+' tables, detached replay '+replayCount,()=>{
 const p=calculatePokerWorkspace(area,count,{scaleFactor:1.5,automaticPolicy:true,replayCount});
 assert.ok(p.slots.notes.width>=606&&p.slots.notes.height>=873);
 if(!replayCount)assert.equal(p.slots.replay,undefined);
 const m=createSimulationModel();m.setScale(1.5);
 let now=0,drag=false;
 const wins=Array.from({length:count},(_,i)=>m.tables[i]??m.addTable(i+1));
 const manager=new TableLayoutManager({windowManager:m.windowManager,now:()=>now,isDragging:()=>drag,getLayoutWorkArea:()=>p.tableArea,getLayoutTargets:()=>p.tableRects});
 manager.maybeArrange(wins,config);
 const first=p.tableRects[0],width=Math.floor((first.width-20)/3)*3,height=Math.floor(first.height/3)*3;
 wins.forEach((w,i)=>{const r=manager.assignedBounds.get(w.id);w.setPhysicalBounds({x:r.x+9,y:r.y-(i%p.grid.rows)*2,width:width+(i%2)*3,height});});
 const before=m.moves.length;now=500;drag=true;manager.maybeArrange(wins,config);assert.equal(m.moves.length,before);
 now=850;drag=false;manager.maybeArrange(wins,config);
 const rects=wins.map(w=>w.physicalBounds()).sort((a,b)=>a.x-b.x||a.y-b.y);
 for(const [i,r] of rects.entries()){
  assert.equal(r.width,width);assert.equal(r.height,height);
  if(i>=p.grid.rows){const l=rects[i-p.grid.rows];assert.equal(l.x+l.width,r.x);}
  if(i%p.grid.rows){const u=rects[i-1];assert.equal(u.y+u.height,r.y);}
  for(const s of Object.values(p.slots))assert.ok(r.x+r.width<=s.x||s.x+s.width<=r.x||r.y+r.height<=s.y||s.y+s.height<=r.y);
 }
 const settled=m.moves.length;now=3500;manager.maybeArrange(wins,config);assert.equal(m.moves.length,settled);
});
test('Puke cash title with three amounts joins four GG windows and excludes the lobby',()=>{
 const m=createSimulationModel();m.setScale(1.5);
 const w=m.tables[4];w.path='C:/WPT Global Puke/WPT Global Puke.exe';w.title='HL4180 - 5/10/20(2) - NLHE';
 assert.ok(isWptGlobalTableWindow(w));assert.equal(isWptGlobalTableWindow({...w,title:'09:50 China Standard Time'}),false);
 const wins=m.tables.slice(0,5),manager=new TableLayoutManager({windowManager:m.windowManager});
 assert.ok(manager.maybeArrange(wins,config));assert.equal(manager.assignedBounds.size,5);
 const rs=wins.map(x=>x.physicalBounds());
 assert.ok(rs.slice(0,4).every(r=>r.x<rs[4].x));
 for(const [i,a] of rs.entries())for(const b of rs.slice(i+1))assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y);
});

test('automatic grids keep spare width on the right at every supported count',()=>{
 for(const x of [0,-3840,1920])for(const scaleFactor of [1,1.25,1.5])for(const replayCount of [0,1])for(const tableAspectRatio of [1.4,1.382])for(let count=1;count<=12;count++){
  const p=calculatePokerWorkspace({...area,x},count,{automaticPolicy:true,scaleFactor,replayCount,tableAspectRatio});
  if(!p.tableRects){assert.equal(p.mode,'unavailable');continue;}
  assert.equal(p.tableArea.x,x);
  for(const y of new Set(p.tableRects.map(r=>r.y)))assert.equal(Math.min(...p.tableRects.filter(r=>r.y===y).map(r=>r.x)),x);
 }
});
test('left edge stays fixed when WPT closes on a 150% 4K display',()=>{
 const p=calculatePokerWorkspace(area,4,{automaticPolicy:true,scaleFactor:1.5,replayCount:0});
 assert.deepEqual(p.tableRects[0],{x:0,y:0,width:1461,height:1044});
 assert.equal(p.tableRects[1].x,0);
 assert.equal(p.tableRects[2].x,1461);
});

test('laptop four-table mode uses the free width up to the Notes edge',()=>{
 const work={x:0,y:0,width:2560,height:1552};
 const options={automaticPolicy:true,scaleFactor:1,replayCount:0};
 const p=calculatePokerWorkspace(work,4,{...options,challengeOpen:false});
 assert.deepEqual(p.tableRects[0],{x:0,y:0,width:1078,height:770});
 assert.equal(p.slots.notes.width,404);
 assert.equal(p.tableRects[2].x+p.tableRects[2].width,p.slots.notes.x);
 assert.equal(p.tableRects[3].y+p.tableRects[3].height,1540);
 assert.ok(p.slots.clock.y+p.slots.clock.height<=work.height);
 const full=calculatePokerWorkspace(work,4,{...options,challengeOpen:true});
 assert.ok(full.slots.challenge);
 assert.equal(full.tableRects[0].width,1064);
 for(const n of [4,6,8])for(const replayCount of [0,1]){
  const o={automaticPolicy:true,scaleFactor:1.5,replayCount};
  assert.deepEqual(calculatePokerWorkspace(area,n,{...o,challengeOpen:false}),calculatePokerWorkspace(area,n,o));
 }
});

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

import test from 'node:test';
import assert from 'node:assert/strict';
import {calculatePokerWorkspace,fitPokerUtilitySlot} from '../src/poker-workspace.js';
test('automatic 4K geometry remains physical while native tools fit the selected Windows DPI',()=>{
 const work={x:0,y:0,width:3840,height:2088};
 for(const count of [4,5,6,8,9]){
  const base=calculatePokerWorkspace(work,count,{automaticPolicy:true,scaleFactor:1});
  const scaled=calculatePokerWorkspace(work,count,{automaticPolicy:true,scaleFactor:1.5});
  assert.equal(scaled.mode,'full');
  // A literal unchanged slot would leave Notes at 404×582 physical pixels,
  // below its 606×873 native requirement. Adapt the tool reservation without
  // treating the entire 4K work area as a smaller logical desktop.
  assert.deepEqual(scaled.grid,base.grid);
  assert.equal(scaled.tableRects.length,count);
  assert.equal(new Set(scaled.tableRects.map(r=>`${r.width}x${r.height}`)).size,1);
  for(const r of scaled.tableRects){
   assert.ok(r.width>=840&&r.height>=622.5);
   assert.ok(r.width>base.tableRects[0].width/1.5,`count ${count}: do not shrink all tables by DPI`);
   assert.ok(r.x>=work.x&&r.y>=work.y&&r.x+r.width<=work.width&&r.y+r.height<=work.height);
   for(const s of Object.values(scaled.slots))assert.ok(r.x+r.width<=s.x||s.x+s.width<=r.x||r.y+r.height<=s.y||s.y+s.height<=r.y);
  }
  const fixedNotes={min:{width:404,height:582},max:{width:404,height:582}};
  const target=fitPokerUtilitySlot(scaled.slots.notes,fixedNotes,1.5);
  assert.ok(target,`count ${count}: Player Notes must be dockable`);
  assert.equal(target.width,606);
  assert.equal(target.height,873);
  assert.ok(target.x>=work.x&&target.y>=work.y&&target.x+target.width<=work.width&&target.y+target.height<=work.height);
  for(const [role,r] of Object.entries(scaled.slots)){
   if(role==='challenge')assert.ok(fitPokerUtilitySlot(r,{min:{width:424,height:600},max:{width:424,height:600}},1.5));
   if(role==='replay')assert.ok(fitPokerUtilitySlot(r,{min:{width:898,height:700},max:{width:898,height:2160}},1.5));
  }
  assert.equal(scaled.scaleFactor,1.5,'retain actual display DPI for native compatibility checks');
 }
});


test('twelve at 150% falls back to a non-overlapping grid and clock when full tools cannot fit',()=>{
 const p=calculatePokerWorkspace({x:0,y:0,width:3840,height:2088},12,{automaticPolicy:true,scaleFactor:1.5});
 assert.equal(p.mode,'full');assert.equal(p.tableRects.length,12);assert.equal(p.toolsLimited,true);
 for(const r of p.tableRects){assert.ok(r.width>=840&&r.height>=622.5);for(const s of Object.values(p.slots))assert.ok(r.x+r.width<=s.x||s.x+s.width<=r.x||r.y+r.height<=s.y||s.y+s.height<=r.y);}
 assert.ok(p.slots.clock);assert.equal(p.slots.replay,undefined);
});

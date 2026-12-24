import test from 'node:test';
import assert from 'node:assert/strict';
import {calculatePokerWorkspace,fitPokerUtilitySlot} from '../src/poker-workspace.js';
import {WorkspaceManager} from '../src/workspace-manager.js';

const work={x:-3840,y:0,width:3840,height:2112};
const limits={
  notes:{className:'ApolloRuntimeContentWindow',min:{width:404,height:582},max:{width:404,height:582}},
  challenge:{min:{width:424,height:600},max:{width:424,height:600}},
  replay:{min:{width:898,height:700},max:{width:898,height:2160}}
};
const overlaps=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;

test('4K automatic layout reserves compatible native utilities at 100%, 125%, 150% and feasible 175%',()=>{
  for(const scaleFactor of [1,1.25,1.5,1.75])for(const count of scaleFactor===1.75?[4,6]:[4,6,8,9]){
    const p=calculatePokerWorkspace(work,count,{automaticPolicy:true,scaleFactor});
    assert.equal(p.mode,'full');
    assert.ok(fitPokerUtilitySlot(p.slots.notes,limits.notes,scaleFactor),`notes must fit: ${scaleFactor}, ${count} tables`);
    for(const [role,info] of Object.entries(limits)){
      if(p.slots[role])assert.ok(fitPokerUtilitySlot(p.slots[role],info,scaleFactor),`${role} must fit: ${scaleFactor}, ${count} tables`);
    }
    const all=[...p.tableRects,...Object.values(p.slots)];
    for(const [role,r] of [...p.tableRects.map(r=>['table',r]),...Object.entries(p.slots)])
      assert.ok(r.x>=work.x&&r.x+r.width<=work.x+work.width&&r.y>=work.y&&r.y+r.height<=work.y+work.height+(role==='replay'?128:0));
    for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)assert.ok(!overlaps(all[i],all[j]),JSON.stringify({scaleFactor,count,a:all[i],b:all[j]}));
  }
});

test('automatic plans only advertise compatible native slots over monitor sizes, counts and DPI',()=>{
  let fitted=0;
  for(const [width,height] of [[3840,2112],[3840,2088],[3841,2113],[2560,1600],[3440,1400],[1920,1040],[7680,4272]])
    for(const scaleFactor of [1,1.25,1.5,1.75,2])for(let count=1;count<=12;count++){
      const area={x:-width,y:37,width,height};
      const p=calculatePokerWorkspace(area,count,{automaticPolicy:true,scaleFactor});
      if(p.mode==='unavailable'){assert.deepEqual(p.slots,{});continue;}
      fitted++;
      const all=[...p.tableRects.map(r=>['table',r]),...Object.entries(p.slots)];
      for(const [role,r] of all){
        assert.ok(r.x>=area.x&&r.x+r.width<=area.x+width&&r.y>=area.y&&r.y+r.height<=area.y+height+(role==='replay'?128:0));
        if(limits[role])assert.ok(fitPokerUtilitySlot(r,limits[role],scaleFactor),JSON.stringify({width,height,scaleFactor,count,role}));
      }
      for(let i=0;i<all.length;i++)for(let j=0;j<i;j++)assert.ok(!overlaps(all[i][1],all[j][1]),JSON.stringify({width,height,scaleFactor,count,a:all[i],b:all[j]}));
    }
  assert.ok(fitted>200);
});

test('a newly opened Notes window waits for mouse release before docking',()=>{
  const plan=calculatePokerWorkspace(work,8,{automaticPolicy:true,scaleFactor:1.5});
  const w={id:1,processId:20,path:'C:\\GG\\GGnet.exe',title:'PlayerOne',bounds:{x:100,y:100,width:606,height:873}};
  let dragging=true,moves=0;
  const adapter={inspect:()=>limits.notes,visible:()=>true,bounds:w=>({...w.bounds}),isDragging:()=>dragging,place:(w,r)=>{w.bounds={...r};moves++;}};
  const manager=new WorkspaceManager({adapter});
  manager.sync([w],plan,0);manager.sync([w],plan,300);assert.equal(moves,0);
  dragging=false;manager.sync([w],plan,600);assert.equal(moves,1);
  assert.deepEqual(w.bounds,fitPokerUtilitySlot(plan.slots.notes,limits.notes,1.5));
  dragging=true;
  const moved=calculatePokerWorkspace(work,8,{automaticPolicy:true,scaleFactor:1.25});
  manager.sync([w],moved,900);assert.equal(moves,1,'DPI reflow must also respect an active drag');
  dragging=false;manager.sync([w],moved,1200);assert.equal(moves,2);
  assert.deepEqual(w.bounds,fitPokerUtilitySlot(moved.slots.notes,limits.notes,1.25));
});

test('notes return to the same DPI-correct slot after drag, close and reopen',()=>{
  const p=calculatePokerWorkspace(work,8,{automaticPolicy:true,scaleFactor:1.5});
  const make=id=>({id,processId:20,path:'C:\\GG\\GGnet.exe',title:'PlayerOne',visible:true,bounds:{x:100,y:100,width:606,height:873}});
  let dragging=false,moves=0;
  const adapter={inspect:()=>limits.notes,visible:w=>w.visible,bounds:w=>({...w.bounds}),isDragging:()=>dragging,place:(w,r)=>{w.bounds={...r};moves++;}};
  const manager=new WorkspaceManager({adapter});
  const w=make(1),expected=fitPokerUtilitySlot(p.slots.notes,limits.notes,p.scaleFactor);
  assert.ok(expected);
  manager.sync([w],p,0);assert.deepEqual(w.bounds,expected);assert.equal(moves,1);
  dragging=true;w.bounds.x=100;manager.sync([w],p,100);manager.sync([w],p,500);
  assert.equal(w.bounds.x,100);assert.equal(moves,1);
  dragging=false;manager.sync([w],p,800);assert.deepEqual(w.bounds,expected);assert.equal(moves,2);
  manager.sync([],p,900);const reopened=make(2);manager.sync([reopened],p,1000);
  assert.deepEqual(reopened.bounds,expected);assert.equal(moves,3);
  manager.sync([reopened],p,1500);assert.equal(moves,3);
});

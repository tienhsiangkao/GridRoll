// GGPoker on macOS refuses programmatic resizing. The layout manager must then
// move tables into their slots at their own size, and never keep "repairing"
// a size it cannot change.
import test from 'node:test';
import assert from 'node:assert/strict';
import {TableLayoutManager} from '../src/table-layout-manager.js';

const GG='/Users/me/Loader/GG扑克.app/Contents/MacOS/GGnet';
const work={x:0,y:39,width:2056,height:1290};
const monitor={id:1,isValid:()=>true,isPrimary:()=>true,getBounds:()=>({...work}),getWorkArea:()=>({...work}),getScaleFactor:()=>1};
function fixedTable(id,bounds){
  let current={...bounds};const writes=[];
  return {id,processId:75043,path:GG,writes,getTitle:()=>'Rush & Cash - $0.10 / $0.25',getMonitor:()=>monitor,
    getBounds:()=>({...current}),
    setBounds(next){writes.push({...next});current={...current,x:next.x,y:next.y};},
    userResize(size){current={...current,...size};},userMove(point){current={...current,...point};}};
}
const config=(extra={})=>({enabled:true,arrangeOnStartup:true,autoArrange:true,lockLayout:false,activeProfileId:'grid',
  profiles:[{id:'grid',name:'Grid',monitorId:'primary',rows:1,columns:2,gap:0,margin:0}],...extra});
const manager=(options={})=>new TableLayoutManager({windowManager:{getMonitors:()=>[monitor]},fixedSize:()=>true,...options});
// Automatic (the default profile) hands the manager exact cell targets.
const cells=[{x:0,y:39,width:1000,height:700},{x:1008,y:39,width:1000,height:700}];
const automatic=()=>manager({getLayoutWorkArea:()=>work,getLayoutTargets:()=>cells.map(c=>({...c}))});

test('fixed-size tables are moved to their slot origins and keep their size',()=>{
  const tables=[fixedTable(1,{x:300,y:300,width:893,height:645}),fixedTable(2,{x:900,y:500,width:768,height:558})];
  const layout=manager();
  assert.equal(layout.maybeArrange(tables,config()),true);
  assert.deepEqual(tables.map(t=>t.getBounds()),[{x:0,y:39,width:893,height:645},{x:1028,y:39,width:768,height:558}]);
  assert.deepEqual(tables.map(t=>t.writes[0]),[{x:0,y:39,width:893,height:645},{x:1028,y:39,width:768,height:558}],
    'the requested size is the table\'s own, never the cell size');
});

test('an automatic fixed-size layout is stable: no drift and no further writes',()=>{
  const tables=[fixedTable(1,{x:300,y:300,width:893,height:645}),fixedTable(2,{x:900,y:500,width:893,height:645})];
  const layout=automatic();
  layout.maybeArrange(tables,config({lockLayout:true}));
  for(let i=0;i<5;i++)layout.maybeArrange(tables,config({lockLayout:true}));
  assert.equal(layout.hasDrift(tables),false);
  assert.deepEqual(tables.map(t=>t.writes.length),[1,1]);
  assert.deepEqual(tables.map(t=>t.getBounds()),[{x:0,y:39,width:893,height:645},{x:1008,y:39,width:893,height:645}]);
});

test('Lock layout snaps a dragged table back once, and a hand resize is accepted, not fought',()=>{
  const tables=[fixedTable(1,{x:300,y:300,width:893,height:645}),fixedTable(2,{x:900,y:500,width:893,height:645})];
  const layout=manager(),locked=config({lockLayout:true});
  layout.maybeArrange(tables,locked);
  tables[1].userMove({x:1200,y:400});
  assert.equal(layout.maybeArrange(tables,locked),true);
  assert.deepEqual(tables[1].getBounds(),{x:1028,y:39,width:893,height:645});
  tables[0].userResize({width:768,height:558});
  for(let i=0;i<3;i++)layout.maybeArrange(tables,locked);
  assert.equal(tables[0].writes.length,1,'resized by hand: position unchanged, so nothing to repair');
  assert.equal(layout.hasDrift(tables),false);
});

test('without fixedSize the manager still resizes, as on Windows',()=>{
  let current={x:300,y:300,width:893,height:645};
  const table={id:1,processId:1,path:'C:\\GG\\GGnet.exe',getTitle:()=>'Rush & Cash - $0.10 / $0.25',getMonitor:()=>monitor,
    getBounds:()=>({...current}),setBounds:next=>{current={...next};}};
  new TableLayoutManager({windowManager:{getMonitors:()=>[monitor]}}).maybeArrange([table],config({profiles:[{id:'grid',name:'Grid',monitorId:'primary',rows:1,columns:1,gap:0,margin:0}]}));
  assert.notEqual(current.width,893);
});

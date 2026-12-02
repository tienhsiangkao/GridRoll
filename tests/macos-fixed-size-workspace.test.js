// macOS: GG tables keep their own size, so the Automatic workspace must plan
// around that size and give the remaining space to tools, the clock and the
// focus panel (live: 902×645 cells for 850×615 tables left no room at all).
import test from 'node:test';
import assert from 'node:assert/strict';
import {calculatePokerWorkspace,classifyPokerUtility} from '../src/poker-workspace.js';
import {AutomaticPokerWorkspace} from '../src/automatic-poker-workspace.js';
import {ownedPanelLayout} from '../src/owned-panel-layout.js';

const GG='/Users/me/Library/Application Support/com.nsuslab.ncf.launcher.live.mbp/Loader/GG扑克.app/Contents/MacOS/GGnet';
const work={x:0,y:39,width:2056,height:1290};
const hit=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;
const inside=(a,b)=>a.x>=b.x&&a.y>=b.y&&a.x+a.width<=b.x+b.width&&a.y+a.height<=b.y+b.height;

test('fixed 850×615 tables keep their size top-left, leaving the right band for the clock and focus panel',()=>{
  const plan=calculatePokerWorkspace(work,4,{tableMinimum:{width:850,height:615},tableFixed:{width:850,height:615},automaticPolicy:true});
  assert.equal(plan.mode,'full');
  assert.deepEqual(plan.tableRects,[{x:0,y:39,width:850,height:615},{x:0,y:654,width:850,height:615},
    {x:850,y:39,width:850,height:615},{x:850,y:654,width:850,height:615}]);
  assert.deepEqual(plan.slots,{},'GG notes (404 wide) cannot fit the 348 px band');
  // Live: docking the 898×700 hand history window over a table column hid a
  // whole table. Tool windows never cover tables; the plan names the table
  // width at which the hand history window docks instead.
  assert.equal(plan.replayFitsAtTableWidth,575);
  assert.match(plan.message,/575 px wide/);
  const smaller=calculatePokerWorkspace(work,4,{tableMinimum:{width:575,height:416},tableFixed:{width:575,height:416},automaticPolicy:true});
  assert.ok(smaller.slots.replay,'at the hinted width the hand history window docks');
  for(const t of smaller.tableRects)assert.ok(!hit(t,smaller.slots.replay));
  assert.equal(plan.toolsLimited,true);
  const panels=ownedPanelLayout(work,{tables:plan.tableRects,slots:plan.slots});
  assert.ok(panels.clock&&panels.focus,'clock and focus panel both fit beside the tables');
  for(const r of [panels.clock,panels.focus]){
    assert.ok(inside(r,work));
    for(const t of plan.tableRects)assert.ok(!hit(r,t));
  }
});

test('smaller fixed tables dock the GG tools that fit, never overlapping tables',()=>{
  const plan=calculatePokerWorkspace(work,4,{tableMinimum:{width:560,height:400},tableFixed:{width:560,height:400},automaticPolicy:true});
  assert.equal(plan.mode,'full');
  assert.deepEqual(Object.keys(plan.slots).sort(),['notes','replay']);
  assert.equal(plan.toolsLimited,true);
  assert.equal(plan.replayFitsAtTableWidth,undefined,'the replay fits a free band here');
  const all=[...plan.tableRects,...Object.values(plan.slots)];
  for(const r of all)assert.ok(inside(r,work),JSON.stringify(r));
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)assert.ok(!hit(all[i],all[j]),`${JSON.stringify(all[i])} overlaps ${JSON.stringify(all[j])}`);
});

test('one fixed table takes one cell, and every GG tool docks around it',()=>{
  const plan=calculatePokerWorkspace(work,1,{tableMinimum:{width:850,height:615},tableFixed:{width:850,height:615},automaticPolicy:true});
  assert.deepEqual(plan.tableRects,[{x:0,y:39,width:850,height:615}]);
  assert.deepEqual(Object.keys(plan.slots).sort(),['challenge','notes','replay']);
  assert.equal(plan.toolsLimited,undefined);
  const all=[...plan.tableRects,...Object.values(plan.slots)];
  for(const r of all)assert.ok(inside(r,work),JSON.stringify(r));
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)assert.ok(!hit(all[i],all[j]),`${JSON.stringify(all[i])} overlaps ${JSON.stringify(all[j])}`);
});

test('fixed tables that do not fit the display leave positions alone',()=>{
  const plan=calculatePokerWorkspace(work,6,{tableMinimum:{width:850,height:615},tableFixed:{width:850,height:615},automaticPolicy:true});
  assert.equal(plan.mode,'unavailable');
});

test('without fixed sizes (Windows) the planner is unchanged',()=>{
  const options={tableMinimum:{width:850,height:615},automaticPolicy:true};
  assert.deepEqual(calculatePokerWorkspace(work,4,{...options,tableFixed:null}),calculatePokerWorkspace(work,4,options));
});

function table(id,{resizable=false}={}){
  return {id,processId:75043,path:GG,getTitle:()=>'Rush & Cash - $0.10 / $0.25',
    info:resizable?{className:'',resizable:true,min:{width:560,height:415},max:{}}:{className:'',resizable:false,min:{width:850,height:615},max:{width:850,height:615}}};
}
function adapter(){
  const state={nativeVisible:true,minimized:false,cloaked:false};
  return {visible:()=>true,isAlive:()=>true,layoutState:()=>state,inspect:w=>w.info};
}
function settle(session,tables,adapterImpl){
  const monitor={workArea:{...work},scaleFactor:1};const profile={rows:0,columns:0,gap:0,margin:0};
  session.prepare({tables,nativeWindows:tables,adapter:adapterImpl,monitor,profile,now:0});
  return session.prepare({tables,nativeWindows:tables,adapter:adapterImpl,monitor,profile,now:2500});
}

test('the workspace session plans fixed-size Mac tables at their own size',()=>{
  const {plan}=settle(new AutomaticPokerWorkspace(),[1,2,3,4].map(id=>table(id)),adapter());
  assert.equal(plan.mode,'full');
  assert.ok(plan.tableRects.every(r=>r.width===850&&r.height===615));
  assert.deepEqual(plan.fixedTableSize,{width:850,height:615});
});

test('tables of different sizes keep disjoint cells and the plan says they differ',()=>{
  const tables=[1,2,3,4].map(id=>table(id));
  tables[0].info={className:'',resizable:false,min:{width:742,height:541},max:{width:742,height:541}};
  const {plan}=settle(new AutomaticPokerWorkspace(),tables,adapter());
  assert.equal(plan.mode,'full');
  assert.equal(plan.mixedTableSizes,true);
  assert.match(plan.message,/different sizes.*850×615/);
  assert.ok(plan.tableRects.every(r=>r.width===850&&r.height===615),'cells fit the largest table');
  const equal=settle(new AutomaticPokerWorkspace(),[1,2,3,4].map(id=>table(id)),adapter()).plan;
  assert.equal(equal.mixedTableSizes,undefined);
});

test('resizable tables keep the regular planner',()=>{
  const {plan}=settle(new AutomaticPokerWorkspace(),[1,2,3,4].map(id=>table(id,{resizable:true})),adapter());
  assert.equal(plan.fixedTableSize,undefined);
});

test('GG notes on macOS are recognised by their fixed 404×582 size',()=>{
  const notes={id:5762,processId:75043,path:GG,getTitle:()=>''};
  assert.equal(classifyPokerUtility(notes,{className:'',resizable:false,min:{width:404,height:582},max:{width:404,height:582}}),'notes');
  assert.equal(classifyPokerUtility(notes,{className:'',resizable:true,min:{width:404,height:582},max:{}}),null);
  assert.equal(classifyPokerUtility({...notes,path:'C:/GG/GGnet.exe'},{className:'',min:{width:404,height:582},max:{width:404,height:582}}),null,
    'Windows still requires the Apollo window class');
});

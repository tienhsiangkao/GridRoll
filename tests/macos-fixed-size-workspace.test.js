// macOS: GG tables keep their own size, so the Automatic workspace must plan
// around that size and give the remaining space to tools, the clock and the
// focus panel (live: 902×645 cells for 850×615 tables left no room at all).
import test from 'node:test';
import assert from 'node:assert/strict';
import {calculatePokerWorkspace,classifyPokerUtility} from '../src/poker-workspace.js';
import {AutomaticPokerWorkspace} from '../src/automatic-poker-workspace.js';
import {ownedPanelLayout,panelZoom} from '../src/owned-panel-layout.js';

const GG='/Users/me/Library/Application Support/com.nsuslab.ncf.launcher.live.mbp/Loader/GG扑克.app/Contents/MacOS/GGnet';
const work={x:0,y:39,width:2056,height:1290};
const hit=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;
const inside=(a,b)=>a.x>=b.x&&a.y>=b.y&&a.x+a.width<=b.x+b.width&&a.y+a.height<=b.y+b.height;

const disjoint=(rects)=>{
  for(const r of rects)assert.ok(inside(r,work),JSON.stringify(r));
  for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++)assert.ok(!hit(rects[i],rects[j]),`${JSON.stringify(rects[i])} overlaps ${JSON.stringify(rects[j])}`);
};
const fixed=(count,width,height)=>calculatePokerWorkspace(work,count,{tableMinimum:{width,height},tableFixed:{width,height},automaticPolicy:true});

test('fixed 850×615 tables keep their size top-left and the plan names the largest size that docks the tools',()=>{
  const plan=fixed(4,850,615);
  assert.equal(plan.mode,'full');
  assert.deepEqual(plan.tableRects,[{x:0,y:39,width:850,height:615},{x:0,y:654,width:850,height:615},
    {x:850,y:39,width:850,height:615},{x:850,y:654,width:850,height:615}]);
  assert.deepEqual(plan.slots,{},'GG notes (404 wide) cannot fit the 348 px band');
  // Live: docking the 898×700 hand history window over a table column hid a
  // whole table. Tool windows never cover tables; the plan names the table
  // size at which the hand history window docks instead.
  assert.equal(plan.replayFitsAtTableWidth,685);
  assert.deepEqual(plan.largestTableSize,{width:685,height:501},'GG table sizes: height = 0.6897 × width + 28.8');
  assert.match(plan.message,/685×501 px/);
  assert.equal(plan.toolsLimited,true);
  const panels=ownedPanelLayout(work,{tables:plan.tableRects,slots:plan.slots});
  assert.ok(panels.clock&&panels.focus,'clock and focus panel both fit beside the tables');
  disjoint([...plan.tableRects,panels.clock,panels.focus]);
});

test('four tables as large as possible: three on top, one below, notes and hand history beside it, compact clock and focus under it',()=>{
  // The user's choice: tables as big as possible with the hand history docked;
  // the clock and focus panel may shrink. 2×2 would cap tables at 575 px.
  const plan=fixed(4,685,501);
  assert.equal(plan.mode,'full');
  assert.deepEqual(plan.tableRects.map(r=>[r.x,r.y]),[[0,39],[0,540],[685,39],[1370,39]],'left column first, then the top row');
  assert.ok(plan.tableRects.every(r=>r.width===685&&r.height===501),'never resized');
  assert.deepEqual(plan.slots.notes,{x:693,y:548,width:404,height:582});
  assert.deepEqual(plan.slots.replay,{x:1105,y:548,width:898,height:700});
  assert.equal(plan.largestTableSize,undefined,'already the largest size');
  assert.doesNotMatch(plan.message,/Largest table size/);
  assert.equal(ownedPanelLayout(work,{tables:plan.tableRects,slots:plan.slots}).focus,null,'the regular focus panel does not fit');
  const panels=ownedPanelLayout(work,{tables:plan.tableRects,slots:plan.slots,compact:true});
  assert.ok(panels.clock&&panels.focus,'compact clock and focus fit');
  assert.ok(panelZoom('focus',panels.focus)>=0.6&&panelZoom('focus',panels.focus)<1);
  assert.equal(panelZoom('clock',panels.clock),1);
  disjoint([...plan.tableRects,...Object.values(plan.slots),panels.clock,panels.focus]);
  // One pixel wider and three no longer fit across the screen.
  assert.equal(fixed(4,686,502).slots.replay,undefined);
});

test('smaller tables keep the 2×2 grid and say they can grow',()=>{
  const plan=fixed(4,561,416);
  assert.deepEqual(plan.tableRects.map(r=>[r.x,r.y]),[[0,39],[0,455],[561,39],[561,455]]);
  assert.deepEqual(Object.keys(plan.slots).sort(),['notes','replay']);
  assert.deepEqual(plan.largestTableSize,{width:685,height:501});
  assert.match(plan.message,/685×501 px/);
});

test('regular panel sizes are unchanged without compact, and zoom is 1 at regular sizes',()=>{
  assert.equal(panelZoom('focus',{width:280,height:340}),1);
  assert.equal(panelZoom('clock',{width:520,height:308}),1);
  assert.equal(panelZoom('focus',{width:224,height:272}),0.8);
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

test('six tables, four sized by the 4-table GG layout: the message names the GG layout to pick, not "cannot fit"',()=>{
  // Live (MacBook native): four 1275×908 tables from "GridRoll 1-4" and two
  // more at GG's own 850×615 cannot share cells of the largest table.
  const native={x:0,y:65,width:3456,height:2169};
  const tables=[1,2,3,4,5,6].map(id=>table(id));
  for(const t of tables.slice(0,4))t.info={className:'',resizable:false,min:{width:1275,height:908},max:{width:1275,height:908}};
  const session=new AutomaticPokerWorkspace(),monitor={workArea:native,scaleFactor:1},profile={rows:0,columns:0,gap:0,margin:0};
  session.prepare({tables,nativeWindows:tables,adapter:adapter(),monitor,profile,now:0});
  const {plan}=session.prepare({tables,nativeWindows:tables,adapter:adapter(),monitor,profile,now:2500});
  assert.notEqual(plan.mode,'full');
  assert.equal(plan.mixedTableSizes,true);
  assert.match(plan.message,/6 tables do not fit at 1275×908 .*pick "GridRoll 6" from the layout button/);
  assert.doesNotMatch(plan.message,/minimum sizes/);
});

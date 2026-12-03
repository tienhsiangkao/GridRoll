// macOS window layer, driven through a fake native module so it runs on any OS.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMacWindowManager} from '../src/macos-window-manager.js';
import {createMacWorkspaceAdapter} from '../src/macos-workspace-adapter.js';
import {createMacFocusAdapter} from '../src/macos-focus-adapter.js';
import {createMacScreen} from '../src/macos-screen.js';

const GG='/Users/me/Library/Application Support/com.nsuslab.ncf.launcher.live.mbp/Loader/GG扑克.app/Contents/MacOS/GGnet';
const NOTES='/Applications/Notes.app/Contents/MacOS/Notes';

function fakeNative({trusted=true,resizable=false}={}){
  const windows=[
    {id:5785,pid:75043,layer:0,onscreen:true,alpha:1,name:null,owner:'GG扑克',bounds:{x:1028,y:684,width:893,height:645}},
    {id:5790,pid:75043,layer:0,onscreen:false,alpha:1,name:null,owner:'GG扑克',bounds:{x:668,y:565,width:850,height:100}},
    {id:5778,pid:75043,layer:0,onscreen:false,alpha:1,name:null,owner:'GG扑克',bounds:{x:135,y:684,width:893,height:645}},
    {id:900,pid:500,layer:0,onscreen:true,alpha:1,name:'Shopping list',owner:'Notes',bounds:{x:10,y:10,width:600,height:400}},
    {id:901,pid:500,layer:0,onscreen:true,alpha:1,name:null,owner:'Notes',bounds:{x:0,y:0,width:1,height:1}},
    {id:7,pid:300,layer:25,onscreen:true,alpha:1,name:null,owner:'Dock',bounds:{x:0,y:0,width:2056,height:80}}
  ];
  const ax=new Map([[5785,{title:'Rush & Cash - $0.10 / $0.25',minimized:false}],[5778,{title:'Rush & Cash - $0.10 / $0.25',minimized:true}],
    [900,{title:'Shopping list',minimized:false}]]);
  const calls={axWindows:[],setSize:[],setPosition:[],released:0,listed:0,minimized:[]};
  return {calls,windows,
    isTrusted:()=>trusted,
    windowList:()=>{calls.listed++;return windows.map(w=>({...w,bounds:{...w.bounds}}));},
    windowInfo:id=>{const w=windows.find(w=>w.id===id);return w?{...w,bounds:{...w.bounds}}:null;},
    processPath:pid=>pid===75043?GG:pid===500?NOTES:'',
    axWindows:pid=>{calls.axWindows.push(pid);return windows.filter(w=>w.pid===pid&&ax.has(w.id)).map(w=>({id:w.id,ref:{id:w.id}}));},
    title:ref=>ax.get(ref.id).title,
    minimized:ref=>ax.get(ref.id).minimized,
    settable:(ref,name)=>name==='AXSize'?resizable:true,
    setSize:(ref,size)=>{calls.setSize.push({id:ref.id,...size});if(!resizable)return -25200;const w=windows.find(w=>w.id===ref.id);Object.assign(w.bounds,size);return 0;},
    setPosition:(ref,point)=>{calls.setPosition.push({id:ref.id,...point});const w=windows.find(w=>w.id===ref.id);Object.assign(w.bounds,point);return 0;},
    setMinimized:(ref,value)=>{calls.minimized.push({id:ref.id,value});ax.get(ref.id).minimized=value;const w=windows.find(w=>w.id===ref.id);w.onscreen=!value;return 0;},
    raise:()=>0,focusedWindowId:()=>5785,mouseButtonDown:()=>false,release:()=>{calls.released++;}};
}
const fakeScreen={getAllDisplays:()=>[{id:1,bounds:{x:0,y:0,width:2056,height:1329},workArea:{x:0,y:39,width:2056,height:1290},scaleFactor:2}],
  getPrimaryDisplay(){return this.getAllDisplays()[0];},getDisplayMatching(){return this.getAllDisplays()[0];}};
const clock=()=>{let t=0;const now=()=>t;now.advance=ms=>{t+=ms;};return now;};
const manager=(native,options={})=>createMacWindowManager(native,{screen:fakeScreen,now:clock(),titleFromAccessibility:p=>p===GG,...options});

test('lists normal-layer windows front to back like EnumWindows, skipping Dock layers and slivers',()=>{
  const wm=manager(fakeNative());
  assert.deepEqual(wm.getWindows().map(w=>w.id),[5785,5790,5778,900]);
  const table=wm.getWindows()[0];
  assert.equal(table.processId,75043);assert.equal(table.path,GG);assert.equal(table.getProcessName(),'GGnet');
});

test('titles come from the window server when shared, otherwise Accessibility for poker clients only',()=>{
  const native=fakeNative(),wm=manager(native);
  const [table,,,notes]=wm.getWindows();
  assert.equal(table.getTitle(),'Rush & Cash - $0.10 / $0.25');
  assert.equal(notes.getTitle(),'Shopping list');
  native.windows[3].name=null;
  assert.equal(manager(native).getWindows()[3].getTitle(),'','non-poker apps are never asked over Accessibility');
  assert.ok(!native.calls.axWindows.includes(500));
});

test('without Accessibility nothing is read or moved, but tables are still listed',()=>{
  const native=fakeNative({trusted:false}),wm=manager(native);
  const table=wm.getWindows()[0];
  assert.equal(table.getTitle(),'');assert.equal(table.setBounds({x:0,y:0,width:893,height:645}),false);
  assert.deepEqual(native.calls.setPosition,[]);
});

test('visible, minimized and alive map to window-server and Accessibility state',()=>{
  const wm=manager(fakeNative());
  const [onscreen,hidden,minimized]=wm.getWindows();
  assert.equal(onscreen.isVisible(),true);assert.equal(onscreen.isMinimized(),false);
  assert.equal(hidden.isVisible(),false);assert.equal(hidden.isMinimized(),false);
  assert.equal(minimized.isVisible(),false);assert.equal(minimized.isMinimized(),true);
  assert.equal(minimized.isWindow(),true);
});

test('a fixed-size GGPoker table is moved but never resized',()=>{
  const native=fakeNative(),wm=manager(native),table=wm.getWindows()[0];
  assert.equal(table.isResizable(),false);
  assert.equal(table.setBounds({x:100,y:39,width:700,height:500}),true);
  assert.deepEqual(native.calls.setSize,[]);
  assert.deepEqual(native.calls.setPosition,[{id:5785,x:100,y:39}]);
  assert.deepEqual(table.getBounds(),{x:100,y:39,width:893,height:645});
});

test('a resizable window gets size and position',()=>{
  const native=fakeNative({resizable:true}),wm=manager(native),table=wm.getWindows()[0];
  table.setBounds({x:100,y:39,width:700,height:500});
  assert.deepEqual(native.calls.setSize,[{id:5785,width:700,height:500}]);
  assert.deepEqual(table.getBounds(),{x:100,y:39,width:700,height:500});
});

test('every monitor is in points with scale 1, matching Electron on macOS',()=>{
  const wm=manager(fakeNative());
  const [monitor]=wm.getMonitors();
  assert.equal(monitor.getScaleFactor(),1);assert.equal(monitor.isPrimary(),true);
  assert.deepEqual(monitor.getWorkArea(),{x:0,y:39,width:2056,height:1290});
  assert.equal(wm.getWindows()[0].getMonitor().getScaleFactor(),1);
  assert.equal(wm.getActiveWindow().id,5785);
});

test('Accessibility window refs are refreshed after a second and the old ones released',()=>{
  const native=fakeNative(),now=clock(),wm=createMacWindowManager(native,{screen:fakeScreen,now,titleFromAccessibility:()=>true});
  const table=wm.getWindows()[0];table.getTitle();
  now.advance(1500);table.isResizable();
  assert.equal(native.calls.axWindows.filter(pid=>pid===75043).length,2);
  assert.equal(native.calls.released,2,'both refs from the first read were released');
});

test('workspace adapter reports a fixed table as min = max = its own size',()=>{
  const native=fakeNative(),wm=manager(native),adapter=createMacWorkspaceAdapter(native),table=wm.getWindows()[0];
  assert.deepEqual(adapter.inspect(table),{className:'',resizable:false,min:{width:893,height:645},max:{width:893,height:645}});
  assert.deepEqual(adapter.bounds(table),{x:1028,y:684,width:893,height:645});
});

test('workspace adapter places a fixed table by moving it, and refuses a slot it cannot fit',()=>{
  const native=fakeNative(),wm=manager(native),adapter=createMacWorkspaceAdapter(native),table=wm.getWindows()[0];
  assert.equal(adapter.place(table,{x:0,y:39,width:900,height:650},adapter.inspect(table)),true);
  assert.deepEqual(table.getBounds(),{x:0,y:39,width:893,height:645});
  assert.equal(adapter.place(table,{x:500,y:39,width:600,height:450},adapter.inspect(table)),false);
  assert.deepEqual(native.calls.setPosition.length,1);
});

test('workspace adapter maps other-Space windows to cloaked and minimized windows to minimized',()=>{
  const native=fakeNative(),wm=manager(native),adapter=createMacWorkspaceAdapter(native);
  const [onscreen,hidden,minimized]=wm.getWindows();
  assert.deepEqual(adapter.layoutState(onscreen),{nativeVisible:true,minimized:false,cloaked:false});
  // Live: GG hides a closed table; the window server still lists it off
  // screen, but Accessibility no longer does, so it is not on another Space.
  assert.deepEqual(adapter.layoutState(hidden),{nativeVisible:false,minimized:false,cloaked:false});
  const axWindows=native.axWindows;
  native.axWindows=pid=>[...axWindows(pid),{id:5790,ref:{id:5790}}];
  assert.deepEqual(adapter.layoutState(hidden),{nativeVisible:true,minimized:false,cloaked:true},'still listed: another Space');
  native.axWindows=axWindows;
  assert.deepEqual(adapter.layoutState(minimized),{nativeVisible:true,minimized:true,cloaked:false});
  assert.equal(adapter.visible(minimized),false);
  assert.equal(adapter.isAlive({id:5785,pid:75043}),true);assert.equal(adapter.isAlive({id:5785,pid:1}),false);
  assert.equal(adapter.isAlive({id:4242,pid:75043}),false);
  // Live: GG hides a closed table; only Accessibility knows it is gone.
  assert.equal(adapter.isAlive({id:5790,pid:75043}),false,'hidden and no longer an Accessibility window: closed');
  assert.equal(adapter.isAlive({id:5778,pid:75043}),true,'minimized windows stay alive');
});

test('focus adapter minimizes and restores app windows and leaves bare processes alone',()=>{
  const native=fakeNative(),wm=manager(native),focus=createMacFocusAdapter(wm);
  const notes=wm.getWindows().find(w=>w.id===900),state=focus.inspect(notes);
  assert.equal(state.eligible,true);assert.equal(state.path,NOTES.toLowerCase());
  assert.equal(focus.tag(notes,42),true);assert.equal(focus.hasTag(notes,42),true);assert.equal(focus.hasTag(notes,7),false);
  assert.equal(focus.minimize(notes),true);assert.equal(focus.inspect(notes).minimized,true);
  assert.equal(focus.restore(notes,'minimized'),true);
  assert.deepEqual(native.calls.minimized,[{id:900,value:true},{id:900,value:false}]);
  native.windows.push({id:950,pid:600,layer:0,onscreen:true,alpha:1,name:null,owner:'daemon',bounds:{x:0,y:0,width:50,height:50}});
  const daemon=manager(native).getWindows().find(w=>w.id===950);
  assert.equal(focus.inspect(daemon).eligible,false,'no app bundle, no focus minimizing');
});

test('screen wrapper presents points: scale 1 and identity conversions, everything else passed through',()=>{
  let listened=null;
  const real={...fakeScreen,getCursorScreenPoint:()=>({x:5,y:6}),on(event,fn){listened=[event,fn];return this;}};
  const screen=createMacScreen(real);
  assert.equal(screen.getPrimaryDisplay().scaleFactor,1);
  assert.deepEqual(screen.getAllDisplays().map(d=>d.scaleFactor),[1]);
  assert.deepEqual(screen.screenToDipRect(null,{x:1,y:2,width:3,height:4}),{x:1,y:2,width:3,height:4});
  assert.deepEqual(screen.dipToScreenRect(null,{x:1,y:2,width:3,height:4}),{x:1,y:2,width:3,height:4});
  assert.deepEqual(screen.getCursorScreenPoint(),{x:5,y:6});
  screen.on('display-metrics-changed',()=>{});assert.equal(listened[0],'display-metrics-changed');
  assert.equal(real.getAllDisplays()[0].scaleFactor,2,'the real screen is not modified');
});

test('a table keeps its title when an Accessibility read times out after a move',()=>{
  // Live run: right after arranging, GG was busy redrawing, the title read
  // timed out and the scan treated all four tables as gone (window-invalid).
  const native=fakeNative(),now=clock(),wm=manager(native,{now});
  const [table]=wm.getWindows();
  assert.equal(table.getTitle(),'Rush & Cash - $0.10 / $0.25');
  assert.equal(table.setBounds({x:135,y:39,width:893,height:645}),true);
  const read=native.title;native.title=()=>null;
  assert.equal(table.getTitle(),'Rush & Cash - $0.10 / $0.25','a move does not throw the title away');
  now.advance(5000);
  assert.equal(table.getTitle(),'Rush & Cash - $0.10 / $0.25','a failed read keeps the last title seen');
  native.title=read;native.title=()=>'Rush & Cash - $0.25 / $0.50';now.advance(5000);
  assert.equal(table.getTitle(),'Rush & Cash - $0.25 / $0.50','a successful read still updates it');
});

test('window order comes from the on-screen list, with off-screen windows after it',async()=>{
  // Live: the all-windows query listed Finder above GG tables that were in
  // front of it, so every overlay was hidden as covered.
  const {mergeWindowLists}=await import('../src/macos-native.js');
  const onscreen=[{id:4891,owner:'Claude'},{id:5760,owner:'GG'},{id:6019,owner:'Finder'}];
  const all=[{id:6019,owner:'Finder'},{id:5760,owner:'GG'},{id:5790,owner:'GG minimized'},{id:4891,owner:'Claude'}];
  assert.deepEqual(mergeWindowLists(onscreen,all).map(w=>w.id),[4891,5760,6019,5790]);
});

test('minimize asks Accessibility again when the first answer is empty and counts the animation as minimized',()=>{
  const native=fakeNative(),realAx=native.axWindows;let empties=1;
  // The first Accessibility call to a newly started app times out.
  native.axWindows=pid=>empties-->0?[]:realAx(pid);
  // The window server keeps the window on screen while the animation runs.
  native.setMinimized=(ref,value)=>{native.calls.minimized.push({id:ref.id,value});return 0;};
  const now=clock(),wm=manager(native,{now}),focus=createMacFocusAdapter(wm);
  const notes=wm.getWindows().find(w=>w.id===900);
  assert.equal(focus.minimize(notes),true,'an empty first answer is not cached for the action');
  assert.equal(focus.inspect(notes).minimized,false,'AX not yet reporting minimized');
  native.minimized=ref=>ref.id===900?true:false;now.advance(300);
  assert.equal(focus.inspect(notes).minimized,true,'still on screen but minimizing');
  assert.equal(focus.restore(notes,'minimized'),true);
  now.advance(300);assert.equal(focus.inspect(notes).minimized,false,'restored windows on screen are not minimized');
  assert.deepEqual(native.calls.minimized,[{id:900,value:true},{id:900,value:false}]);
});

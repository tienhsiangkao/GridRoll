// macOS counterpart of main-startup-harness.cjs: runs the real main.js against
// a fake GG client (tests/fixtures/mac-fake-gg.cjs, a separate process whose
// windows, like GG's on macOS, can be moved but not resized by other apps).
// Every rule is checked from the app's own state, not by looking at the screen.
//
// GridRoll under test sees only the fake processes' windows: the window list is
// filtered to them, so real GG tables and other apps are never read or moved.
// Settings live in a throwaway folder. Run through `npm run test:mac-live`,
// which launches this file with the Electron app that holds Accessibility.
//
//   --mode=attachment  overlays, plaques, frames, covering, hide/minimize/close
//   --mode=automatic   fixed-size workspace as configured on the user's Mac:
//                      stake order, equal disjoint slots, Lock layout, tool
//                      docking only into free space, clock/focus placement,
//                      mismatched sizes, count changes, Playing mode, quit
const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');
const { app, BrowserWindow, globalShortcut, Menu } = require('electron');

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const appRoot = path.resolve(arg('app', path.join(__dirname, '..')));
const mode = arg('mode', 'attachment');
const resultFile = arg('result', path.join(os.tmpdir(), `gridroll-mac-live-${mode}.json`));
const automatic = mode === 'automatic';
const GG_PATH = '/Users/test/Library/Application Support/com.ggnetwork.desktop.launcher.live.mbp/Loader/GGTest.app/Contents/MacOS/GGnet';
const OTHER_PATH = '/Applications/Distraction.app/Contents/MacOS/Distraction';

const passes = [];
const pass = (text) => { passes.push(text); console.log(`PASS: ${text}`); };
const finish = (error) => {
  try { fs.writeFileSync(resultFile, JSON.stringify({ ok: !error, mode, passes, error: error ? String(error.stack || error) : null }, null, 1)); } catch {}
  if (error) console.error(error.stack || error);
  for (const helper of helpers) try { helper.child.kill(); } catch {}
  if (error) app.exit(1);
};
process.on('uncaughtException', finish);
process.on('unhandledRejection', finish);
setTimeout(() => finish(new Error(`macOS ${mode} harness timed out`)), automatic ? 300000 : 150000).unref();

// ---- isolated settings, like the Windows harness --------------------------
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'gridroll-mac-live-'));
const settings = JSON.parse(fs.readFileSync(path.join(appRoot, 'settings.json'), 'utf8'));
Object.assign(settings, { scanMs: 120, quietMode: true, autoStartEnabled: false, comfortDefaultsVersion: 2 });
settings.overlays = { ...settings.overlays, buyInEnabled: true, clockEnabled: true, stakeFrameEnabled: true };
if (automatic) {
  // The user's Mac: Automatic profile, gap 0, Lock layout on, shared clock.
  settings.tableLayout = { enabled: true, autoArrange: true, lockLayout: true, arrangeOnStartup: true, restoreOnStop: false,
    activeProfileId: 'default', profiles: [{ id: 'default', name: 'Automatic', monitorId: 'primary', rows: 0, columns: 0, gap: 0, margin: 0 }] };
  settings.comfort = { clockMode: 'shared' };
  settings.workspace = { enabled: true };
  settings.sessionFocus = { enabled: true };
} else {
  settings.tableLayout = { ...settings.tableLayout, enabled: false };
  settings.comfort = { clockMode: 'table' };
}
fs.writeFileSync(path.join(userData, 'settings.json'), JSON.stringify(settings));
app.setName('GridRoll macOS Live Test');
app.setPath('userData', userData);
app.getAppPath = () => appRoot;
globalShortcut.register = () => true;
globalShortcut.unregisterAll = () => {};
let currentMenu = [];
const buildMenu = Menu.buildFromTemplate.bind(Menu);
Menu.buildFromTemplate = (template) => { if (template.some((item) => item.label === 'Settings...')) currentMenu = template; return buildMenu(template); };
const errors = [];
const originalError = console.error;
console.error = (...args) => { errors.push(args.map(String).join(' ')); originalError(...args); };

// ---- fake client processes -------------------------------------------------
const helpers = [];
function startHelper(name) {
  const helperData = fs.mkdtempSync(path.join(os.tmpdir(), `gridroll-fake-${name}-`));
  const child = spawn(process.execPath, [path.join(appRoot, 'tests', 'fixtures', 'mac-fake-gg.cjs'), `--user-data-dir=${helperData}`],
    { stdio: ['pipe', 'pipe', 'inherit'] });
  const pending = new Map();
  let seq = 0, readyResolve;
  const ready = new Promise((resolve) => { readyResolve = resolve; });
  readline.createInterface({ input: child.stdout }).on('line', (line) => {
    let message; try { message = JSON.parse(line); } catch { return; }
    if (message.ready) { readyResolve(message.pid); return; }
    const entry = pending.get(message.seq); if (!entry) return;
    pending.delete(message.seq);
    message.ok ? entry.resolve(message.result) : entry.reject(new Error(`${name} helper: ${message.error}`));
  });
  const call = (op, args = {}) => new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject });
    child.stdin.write(`${JSON.stringify({ seq: id, op, ...args })}\n`);
  });
  const helper = { name, child, ready, call, pid: 0 };
  helpers.push(helper);
  return helper;
}

// ---- helpers ---------------------------------------------------------------
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitUntil(condition, message, timeout = 8000) {
  const deadline = Date.now() + timeout;
  let last;
  while (Date.now() < deadline) {
    try { last = await condition(); if (last) return last; } catch (error) { last = error; }
    await sleep(80);
  }
  throw new Error(`${message}${last instanceof Error ? ` (${last.message})` : ''}`);
}
const report = () => { try { return JSON.parse(fs.readFileSync(path.join(userData, 'frame-status.json'), 'utf8')); } catch { return null; } };
const overlays = (title) => BrowserWindow.getAllWindows().filter((w) => !w.isDestroyed() && w.getTitle() === title);
const visibleOverlays = (title) => overlays(title).filter((w) => w.isVisible());
const near = (a, b, tolerance = 2) => ['x', 'y', 'width', 'height'].every((k) => Math.abs(a[k] - b[k]) <= tolerance);
const hit = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const inside = (a, b) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.width <= b.x + b.width + 1 && a.y + a.height <= b.y + b.height + 1;
const contains = (outer, point) => point.x >= outer.x && point.y >= outer.y && point.x < outer.x + outer.width && point.y < outer.y + outer.height;
const centre = (r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
const overlayFor = (title, table) => overlays(title).find((w) => contains(table, centre(w.getBounds())));
const js = (bw, code) => bw.webContents.executeJavaScript(code);

let gg, other;
async function openTable(key, title, bounds, helper = gg) {
  const info = await helper.call('open', { key, title, bounds });
  return { key, helper, id: info.id, title, bounds: () => helper.call('bounds', { key }) };
}

// ---- attachment ------------------------------------------------------------
async function testAttachment() {
  const work = require('electron').screen.getPrimaryDisplay().workArea;
  const table = await openTable('t1', 'Rush & Cash - $0.10 / $0.25', { x: work.x + 120, y: work.y + 60, width: 850, height: 615 });
  let tb = await table.bounds();
  const number = () => overlayFor('GridRoll', tb);
  await waitUntil(() => number()?.isVisible() && overlayFor('GridRoll Stakes', tb)?.isVisible() && overlayFor('GridRoll Frame', tb)?.isVisible(),
    'A visible fake GG table did not get its number, plaque and frame');
  pass('a visible fixed-size GG table gets its RNG number, stake plaque and frame');

  const before = number().getBounds();
  await gg.call('setBounds', { key: 't1', bounds: { ...tb, x: tb.x + 100, y: tb.y + 40 } });
  tb = await table.bounds();
  await waitUntil(() => { const n = number(); return n && Math.abs(n.getBounds().x - before.x - 100) <= 2 && Math.abs(n.getBounds().y - before.y - 40) <= 2; },
    'Overlay did not follow the table');
  pass('overlays follow the table when it moves');

  const plaque = () => overlayFor('GridRoll Stakes', tb);
  const frame = () => overlayFor('GridRoll Frame', tb);
  const readPlaque = () => js(plaque(), "({text:document.querySelector('.bi').textContent,color:getComputedStyle(document.body).color,border:getComputedStyle(document.querySelector('.stakes-panel')).borderTopColor,width:getComputedStyle(document.querySelector('.stakes-panel')).borderTopWidth})");
  await waitUntil(async () => (await readPlaque()).text === 'Z25', 'Rush $0.10/$0.25 did not show Z25');
  const z25 = await readPlaque();
  if (z25.border !== z25.color || z25.width !== '1px') throw new Error(`Plaque border is not a 1px stake-coloured line (${JSON.stringify(z25)})`);
  if (!inside(plaque().getBounds(), tb)) throw new Error('Plaque is not inside its table');
  await gg.call('setTitle', { key: 't1', title: 'NLH Gold 08 - $2 / $5' });
  await waitUntil(async () => (await readPlaque()).text === 'NL500', 'Gold 08 did not show NL500');
  await waitUntil(async () => (await js(frame(), "document.getElementById('frame').dataset.color")) === '#F3D27A', 'Frame did not take the NL500 colour');
  await gg.call('setTitle', { key: 't1', title: 'NLH Gold 09' });
  await waitUntil(() => !plaque()?.isVisible() && !frame()?.isVisible(), 'Unknown stake kept a stale plaque or frame');
  await gg.call('setTitle', { key: 't1', title: 'Rush & Cash - $0.10 / $0.25' });
  await waitUntil(async () => plaque()?.isVisible() && (await readPlaque()).text === 'Z25', 'Plaque did not return');
  pass('plaque text, colour and 1px stake-coloured border follow the title; unknown stakes show nothing');

  await waitUntil(async () => frame()?.isVisible() && await js(frame(), `(() => {
    const c=document.getElementById('frame'),x=c.getContext('2d'),r=devicePixelRatio,a=(px,py)=>x.getImageData(Math.floor(px*r),Math.floor(py*r),1,1).data[3];
    return Number(c.dataset.rectCount)===4&&a(1,1)>0&&a(innerWidth-2,1)>0&&a(1,innerHeight-2)>0&&a(innerWidth-2,innerHeight-2)>0&&a(innerWidth/2,innerHeight/2)===0;})()`),
  'Frame is not painted at all four corners with a transparent centre');
  if (frame().isFocusable()) throw new Error('Frame can take focus');
  pass('frame is painted to all four corners, transparent in the middle and never takes focus');

  const allHidden = () => ['GridRoll', 'GridRoll Stakes', 'GridRoll Frame', 'Clock'].every((t) => !overlayFor(t, tb)?.isVisible());
  const shown = () => number()?.isVisible() && plaque()?.isVisible() && frame()?.isVisible();
  await gg.call('hide', { key: 't1' });
  await waitUntil(allHidden, 'Hidden table left an overlay on screen');
  await gg.call('show', { key: 't1' });
  await waitUntil(shown, 'Overlays did not return when the table was shown');
  await gg.call('minimize', { key: 't1' });
  await waitUntil(allHidden, 'Minimized table left an overlay on screen', 10000);
  await gg.call('restore', { key: 't1' });
  await waitUntil(shown, 'Overlays did not return after restoring the table', 10000);
  pass('overlays hide with a hidden or minimized table and come back');

  await other.call('open', { key: 'cover', title: 'Cover', bounds: tb });
  await other.call('raise', { key: 'cover' });
  await waitUntil(allHidden, 'Overlays floated above a window covering the table');
  await other.call('hide', { key: 'cover' });
  await waitUntil(shown, 'Overlays did not return when the cover went away');
  pass('a window covering the table hides its overlays');

  // Live bug: a window over the plaque but not over the RNG left the plaque on top.
  const p = plaque().getBounds();
  await other.call('setBounds', { key: 'cover', bounds: { x: p.x - 20, y: p.y - 10, width: p.width + 60, height: p.height + 40 } });
  await other.call('show', { key: 'cover' }); await other.call('raise', { key: 'cover' });
  await waitUntil(() => !plaque()?.isVisible() && number()?.isVisible(), 'A window over the plaque alone left the plaque drawn on top of it');
  // The cover spans the left edge beside the plaque: that part of the left
  // border is cut out, the rest of it is still drawn.
  const coveredY = Math.round(p.y + p.height / 2 - tb.y), openY = Math.round(tb.height - 20);
  await waitUntil(async () => frame()?.isVisible() && await js(frame(), `(() => {const c=document.getElementById('frame'),x=c.getContext('2d'),r=devicePixelRatio;
    const a=(px,py)=>x.getImageData(Math.floor(px*r),Math.floor(py*r),1,1).data[3];
    return a(1,${coveredY})===0&&a(1,${openY})>0;})()`),
  'Frame was not clipped behind the covering window');
  await other.call('close', { key: 'cover' });
  await waitUntil(shown, 'Plaque did not return when uncovered');
  pass('a window over only the plaque hides the plaque and clips the frame, while the RNG stays');

  const hh = await openTable('hh', 'HH  Rush & Cash $0.05 / $0.10  ', { x: tb.x + tb.width + 10 > work.x + work.width - 898 ? work.x : tb.x + tb.width + 10, y: work.y + 20, width: 898, height: 700 });
  const hb = await hh.bounds();
  await sleep(1200);
  if (overlayFor('GridRoll Stakes', hb) || overlayFor('GridRoll Frame', hb)?.isVisible()) throw new Error('The hand history window got table overlays');
  await gg.call('close', { key: 'hh' });
  pass('the hand history window is never treated as a table');

  await gg.call('close', { key: 't1' });
  await waitUntil(() => ['GridRoll', 'GridRoll Stakes', 'GridRoll Frame', 'Clock'].every((t) => overlays(t).length === 0), 'Closing the table left overlay windows behind');
  await waitUntil(() => report()?.frames?.length === 0, 'Closed table stayed in the frame report');
  pass('closing the table removes every overlay window');
}

// ---- automatic workspace ----------------------------------------------------
async function testAutomatic() {
  const { stakeBadgeForTitle } = await import(pathToFileURL(path.join(appRoot, 'src', 'table-stakes.js')).href);
  const work = require('electron').screen.getPrimaryDisplay().workArea;
  const plan = () => report()?.workspace;
  const titles = ['Rush & Cash - $0.05 / $0.10', 'NLH Gold 08 - $2 / $5', 'Rush & Cash - $0.10 / $0.25', 'NLH - $0.25 / $0.50'];
  const all = async (list) => Promise.all(list.map((t) => t.bounds()));
  const clock = () => visibleOverlays('GridRoll Clock')[0];
  const focus = () => visibleOverlays('GridRoll Focus')[0];

  // Checks every automatic plan must satisfy (docs/LAYOUT-STABILITY.md).
  async function checkLayout(list, size, label) {
    let current, tableRects;
    await waitUntil(async () => {
      const p = plan(); if (p?.mode !== 'full' || p.tableRects?.length !== list.length) return false;
      tableRects = p.tableRects; current = await all(list);
      return current.every((b) => tableRects.some((r) => b.x === r.x && b.y === r.y));
    }, `${label}: tables did not reach their planned slots`, 12000).catch((error) => {
      console.log(JSON.stringify({ plan: plan(), current })); throw error;
    });
    current.forEach((b, i) => { if (Math.abs(b.width - size[i].width) > 1 || Math.abs(b.height - size[i].height) > 1) throw new Error(`${label}: a table was resized (${JSON.stringify(b)})`); });
    for (const r of tableRects) if (!inside(r, work)) throw new Error(`${label}: slot outside the work area ${JSON.stringify(r)}`);
    for (let i = 0; i < current.length; i++) for (let j = i + 1; j < current.length; j++)
      if (hit(current[i], current[j])) throw new Error(`${label}: tables overlap ${JSON.stringify([current[i], current[j]])}`);
    // Higher stakes take earlier (left-first, column-first) slots.
    const levels = list.map((t) => stakeBadgeForTitle(t.title)?.level || 0);
    const slotOf = current.map((b) => tableRects.findIndex((r) => r.x === b.x && r.y === b.y));
    for (let i = 0; i < list.length; i++) for (let j = 0; j < list.length; j++)
      if (levels[i] > levels[j] && slotOf[i] > slotOf[j]) throw new Error(`${label}: ${list[i].title} sits after lower stake ${list[j].title}`);
    // Every docked tool slot and GridRoll panel stays clear of every table.
    const p = plan();
    for (const [role, r] of Object.entries(p.slots || {})) {
      if (!inside(r, { ...work, height: work.height + 128 })) throw new Error(`${label}: ${role} slot is off screen`);
      for (const t of current) if (hit(r, t)) throw new Error(`${label}: ${role} slot covers a table`);
    }
    await waitUntil(() => clock() && focus(), `${label}: shared clock or focus panel missing`);
    for (const panel of [clock().getBounds(), focus().getBounds()]) {
      if (!inside(panel, work)) throw new Error(`${label}: GridRoll panel off screen ${JSON.stringify(panel)}`);
      for (const t of current) if (hit(panel, t)) throw new Error(`${label}: GridRoll panel covers a table ${JSON.stringify(panel)}`);
      for (const r of Object.values(p.slots || {})) if (hit(panel, r)) throw new Error(`${label}: GridRoll panel covers a tool slot`);
    }
    return { current, tableRects, plan: p };
  }

  const big = { width: 850, height: 615 };
  const scatter = (i, size) => ({ x: work.x + 40 + i * 37, y: work.y + 30 + i * 29, ...size });
  const tables = [];
  for (const [i, title] of titles.entries()) tables.push(await openTable(`a${i}`, title, scatter(i, big)));
  const first = await checkLayout(tables, tables.map(() => big), 'four 850×615 tables');
  if (first.tableRects[0].x !== work.x || first.tableRects[0].y !== work.y) throw new Error('Table grid does not start at the top-left of the work area');
  pass(`four fixed-size tables are sorted by stake into equal, disjoint slots from the top-left, never resized (${first.plan.message})`);

  const settled = await all(tables);
  await gg.call('setTitle', { key: 'a0', title: 'Rush & Cash - $0.05 / $0.10 [6]' });
  tables[0].title = 'Rush & Cash - $0.05 / $0.10 [6]';
  await sleep(1500);
  if (JSON.stringify(await all(tables)) !== JSON.stringify(settled)) throw new Error('A cosmetic title change moved tables');
  pass('a cosmetic title change moves nothing');

  const moved = settled[3];
  await gg.call('setBounds', { key: 'a3', bounds: { ...moved, x: moved.x + 140, y: moved.y + 90 } });
  await waitUntil(async () => near(await tables[3].bounds(), moved, 1), 'Lock layout did not snap a dragged table back');
  pass('Lock layout snaps a dragged table back to its slot');

  // Hand history: dock only into free space, never over a table.
  const hhStart = { x: work.x + 300, y: work.y + 200, width: 898, height: 700 };
  const hh = await openTable('hh', 'HH  Rush & Cash $0.05 / $0.10  ', hhStart);
  await sleep(3500);
  const withHh = plan();
  if (withHh.slots?.replay) {
    await waitUntil(async () => near(await hh.bounds(), withHh.slots.replay, 1), 'Hand history did not move into its free slot');
  } else {
    if (!near(await hh.bounds(), hhStart, 1)) throw new Error(`Hand history was moved without a free slot to ${JSON.stringify(await hh.bounds())}`);
    if (!/Largest table size .*\d+×\d+ px/.test(withHh.message || '')) throw new Error(`Plan does not say how to make room for the hand history (${withHh.message})`);
  }
  if (JSON.stringify(await all(tables)) !== JSON.stringify(settled)) throw new Error('Opening the hand history moved tables');
  pass(withHh.slots?.replay ? 'the hand history window docks into free space' :
    `with no free space the hand history window is left alone and the plan says what makes room (${withHh.replayFitsAtTableWidth} px)`);

  // The user resizes one table: cells keep the largest size, the plan says so.
  await gg.call('setBounds', { key: 'a1', bounds: { ...settled[1], width: 742, height: 541 } });
  await waitUntil(() => plan()?.mixedTableSizes === true && /different sizes/.test(plan().message), 'Mismatched table sizes were not reported');
  await sleep(800);
  const mixed = await all(tables);
  for (let i = 0; i < mixed.length; i++) for (let j = i + 1; j < mixed.length; j++) if (hit(mixed[i], mixed[j])) throw new Error('Mismatched sizes made tables overlap');
  if (mixed[1].width !== 742) throw new Error('GridRoll changed a table the user resized');
  await gg.call('setBounds', { key: 'a1', bounds: { ...mixed[1], width: 850, height: 615 } });
  await waitUntil(() => plan() && !plan().mixedTableSizes, 'The size warning stayed after the sizes matched again');
  pass('a table the user resizes keeps its size, nothing overlaps, and Settings says the sizes differ until they match');

  // Tables at the hinted size: every tool that fits is docked and kept there.
  const hint = withHh.replayFitsAtTableWidth;
  for (const t of tables) await gg.call('close', { key: t.key });
  await gg.call('close', { key: 'hh' });
  await waitUntil(() => report()?.frames?.length === 0, 'Closed tables stayed attached', 12000);
  const small = hint ? { width: hint, height: Math.round(hint * 615 / 850) } : { width: 560, height: 405 };
  const smallTables = [];
  for (const [i, title] of titles.entries()) smallTables.push(await openTable(`s${i}`, title, scatter(i, small)));
  const smallLayout = await checkLayout(smallTables, smallTables.map(() => small), `four ${small.width}×${small.height} tables`);
  const smallSettled = smallLayout.current;
  const hh2 = await openTable('hh2', 'HH  Rush & Cash $0.05 / $0.10  ', hhStart);
  await waitUntil(() => plan()?.slots?.replay, `At ${small.width} px the plan has no hand history slot (${plan()?.message})`);
  const slot = plan().slots.replay;
  await waitUntil(async () => near(await hh2.bounds(), slot, 1), 'Hand history did not dock into its slot');
  for (const t of smallSettled) if (hit(slot, t)) throw new Error('Hand history slot covers a table');
  await gg.call('setBounds', { key: 'hh2', bounds: { ...slot, x: slot.x - 200, y: slot.y + 50 } });
  await waitUntil(async () => near(await hh2.bounds(), slot, 1), 'Docked hand history did not snap back');
  const notesOpen = { x: work.x + 500, y: work.y + 300, width: 404, height: 582 };
  const notes = await openTable('notes', '', notesOpen);
  const notesStart = await notes.bounds();
  if (plan().slots.notes) await waitUntil(async () => near(await notes.bounds(), plan().slots.notes, 1), 'Notes window did not dock into its slot');
  else { await sleep(2500); if (!near(await notes.bounds(), notesStart, 1)) throw new Error('Notes window was moved although the plan has no room for it'); }
  if (JSON.stringify(await all(smallTables)) !== JSON.stringify(smallSettled)) throw new Error('Docking tools moved tables');
  await checkLayout(smallTables, smallTables.map(() => small), 'tables with docked tools');
  pass(`at the largest size the plan names (${small.width}×${small.height}, ${plan().grid.columns}+ columns) the hand history${plan().slots.notes ? ' and notes' : ''} dock beside the tables, snap back when dragged and never move a table; the clock and focus panel fit, shrunk if needed`);

  // Count changes reflow from the current count only.
  const extra = [];
  for (let i = 0; i < 2; i++) extra.push(await openTable(`x${i}`, 'Rush & Cash - $0.02 / $0.05', scatter(5 + i, small)));
  const six = [...smallTables, ...extra];
  if (plan()) {
    try {
      await checkLayout(six, six.map(() => small), 'six tables');
      // A docked tool that loses its slot goes back where GG opened it;
      // GridRoll must not leave it parked over the new tables.
      const tools = [[hh2, hhStart, 'replay', 'hand history'], [notes, notesOpen, 'notes', 'notes']];
      for (const [win, opened, role, name] of tools) {
        const slot = plan().slots[role];
        await waitUntil(async () => near(await win.bounds(), slot || { ...opened, width: (await win.bounds()).width, height: (await win.bounds()).height }, 2),
          slot ? `The ${name} window did not dock into its six-table slot` : `The ${name} window lost its slot but was not returned to where it was`);
      }
      pass(`opening two more tables reflows to six equal, disjoint slots; tools without room go back where they were (${plan().message})`);
    }
    catch (error) { if (plan()?.mode === 'full') throw error; pass(`six tables do not fit this display, so positions are kept (${plan()?.message})`); }
  }
  for (const t of extra) await gg.call('close', { key: t.key });
  const back = await checkLayout(smallTables, smallTables.map(() => small), 'back to four tables');
  if (JSON.stringify(back.tableRects) !== JSON.stringify(smallLayout.tableRects)) throw new Error('Returning to four tables did not return the same slots');
  await waitUntil(async () => near(await hh2.bounds(), plan().slots.replay, 1), 'The hand history window did not dock again at four tables');
  pass('closing them returns exactly to the four-table slots and the tools dock again');

  // Playing mode minimizes only unrelated windows and restores them.
  await other.call('open', { key: 'd0', title: 'Distraction', bounds: { x: work.x + 200, y: work.y + 200, width: 500, height: 350 } });
  await sleep(600);
  const menuItem = (label) => currentMenu.find((item) => item.label === label);
  await waitUntil(() => menuItem('Start playing'), 'Tray has no Start playing item');
  menuItem('Start playing').click();
  await waitUntil(async () => (await other.call('state', { key: 'd0' })).minimized, 'Playing did not minimize the unrelated window', 10000).catch((error) => {
    let journal = null; try { journal = fs.readFileSync(path.join(userData, 'focus-windows.json'), 'utf8'); } catch {}
    console.log(JSON.stringify({ session: report()?.session, journal})); throw error;
  });
  for (const t of smallTables) if ((await gg.call('state', { key: t.key })).minimized) throw new Error('Playing minimized a table');
  await waitUntil(() => report()?.session?.playing === true, 'Playing did not start the session');
  await waitUntil(() => menuItem('Pause playing'), 'Tray has no Pause playing item');
  menuItem('Pause playing').click();
  await waitUntil(async () => !(await other.call('state', { key: 'd0' })).minimized, 'Pause did not restore the unrelated window', 10000);
  await waitUntil(() => report()?.session?.playing === false, 'Pause did not stop the session');
  pass('Playing minimizes unrelated windows but never tables, and Pause restores them');
}

// ---- run ---------------------------------------------------------------------
(async () => {
  gg = startHelper('gg'); other = startHelper('other');
  [gg.pid, other.pid] = await Promise.all([gg.ready, other.ready]);
  const { createMacNative } = await import(pathToFileURL(path.join(appRoot, 'src', 'macos-native.js')).href);
  const native = createMacNative();
  if (!native.isTrusted()) throw new Error('This Electron app is not allowed under Accessibility; run through npm run test:mac-live');
  const ours = new Set([gg.pid, other.pid]);
  const { windowList, windowInfo, processPath } = native;
  native.windowList = () => windowList().filter((info) => ours.has(info.pid));
  native.windowInfo = (id) => { const info = windowInfo(id); return info && ours.has(info.pid) ? info : null; };
  native.processPath = (pid) => (pid === gg.pid ? GG_PATH : pid === other.pid ? OTHER_PATH : processPath(pid));
  native.focusedWindowId = () => null;
  native.mouseButtonDown = () => false;

  await import(pathToFileURL(path.join(appRoot, 'main.js')).href);
  await app.whenReady();
  await sleep(1800);
  if (errors.length) throw new Error(`Main startup logged errors: ${errors.join('; ')}`);
  pass('real main.js started on macOS without errors');
  if (automatic) await testAutomatic(); else await testAttachment();
  if (errors.length) throw new Error(`Errors were logged: ${errors.join('; ')}`);
  finish(null);
  // Quitting must not be cancelled by the overlays (live bug on macOS).
  app.quit();
  setTimeout(() => { fs.writeFileSync(resultFile, JSON.stringify({ ok: false, mode, passes, error: 'app.quit() did not exit within 8 s' })); app.exit(1); }, 8000).unref();
})().catch(finish);

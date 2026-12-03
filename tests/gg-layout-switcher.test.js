// macOS: GridRoll switches GG to the layout for the number of open tables
// with GG's layout hotkeys (Ctrl+Option+slot), only while GG is in front with
// the pointer at rest, after moving the pointer over a table (GG needs that
// to pick a table): 1 px and back on a table, else onto one and back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GgLayoutSwitcher, storedGridRollLayouts, currentLayouts, staleLayoutMessage, wantedLayout, ggHotkeyPoint, sendGgLayoutHotkey } from '../src/gg-layout-switcher.js';
import { gridRollLayouts, withGridRollLayouts } from '../src/gg-custom-layout.js';


const mbp = { x: 0, y: 65, width: 3456, height: 2169 };
const fresh = () => ({ layouts: [0, 1, 2, 3].map((index) => ({ tableBounds: [], name: '', index })), slotOrder: 'saved', coordinates: 'ratio', currentIndex: -1 });
const stored = withGridRollLayouts(fresh(), { layouts: gridRollLayouts(mbp), work: mbp }).stored;
const layouts = storedGridRollLayouts(stored, mbp);
const size = (name) => { const l = layouts.find((x) => x.name === name); return { width: l.width, height: l.height }; };
const clock = () => { let t = 0; const now = () => t; now.advance = (ms) => { t += ms; }; return now; };

test("GG's stored GridRoll layouts give slot and table size; the user's own layouts are ignored", () => {
  assert.deepEqual(layouts.map((l) => [l.name, l.index, l.width, l.height]),
    [['GridRoll 4', 0, 1275, 908], ['GridRoll 6', 1, 1017, 730], ['GridRoll 8', 2, 850, 615], ['GridRoll 9', 3, 850, 615]]);
  const mine = structuredClone(stored); mine.layouts[1].name = 'My layout';
  assert.deepEqual(storedGridRollLayouts(mine, mbp).map((l) => l.name), ['GridRoll 4', 'GridRoll 8', 'GridRoll 9']);
  assert.equal(wantedLayout(5, layouts).name, 'GridRoll 6');
  assert.equal(wantedLayout(10, layouts), null, 'no layout past nine tables');
});

test("after a display change GG's layouts for the old screen are not switched to", () => {
  assert.equal(currentLayouts(layouts, gridRollLayouts(mbp)).length, 4, 'made for this screen');
  const monitor = { x: 0, y: 30, width: 2560, height: 1380 };
  const there = storedGridRollLayouts(stored, monitor);
  assert.deepEqual(currentLayouts(there, gridRollLayouts(monitor)), [], 'the MacBook layouts give other sizes on a 2560×1440 monitor');
  const s = new GgLayoutSwitcher({ now: clock() });
  assert.equal(s.update({ sizes: [...Array(4)].map(() => ({ width: 742, height: 540 })), layouts: currentLayouts(there, gridRollLayouts(monitor)), ready: () => true }), null);
  assert.equal(s.switching, false, 'GridRoll arranges the tables itself meanwhile');
  assert.equal(staleLayoutMessage('4 tables at their own size. Largest table size that keeps the hand history and notes docked: 1467×1041 px (pick "GridRoll 4" from the layout button at the top right of a GG table, or drag a table\'s corner).'),
    "4 tables at their own size. Largest table size that keeps the hand history and notes docked: 1467×1041 px (quit and reopen GG so it loads GridRoll's layouts for this screen (GG still has the previous screen's), or drag a table's corner).",
    'the hint to pick a layout becomes reopening GG');
});

test('a fifth table switches to GridRoll 6 once the count is stable and the pointer is at rest', () => {
  const now = clock(), s = new GgLayoutSwitcher({ now });
  const sizes = [...Array(4)].map(() => size('GridRoll 4')).concat({ width: 850, height: 615 });
  let ready = false;
  assert.equal(s.update({ sizes, layouts, ready: () => ready }), null, 'waits for the count to settle');
  now.advance(1600);
  assert.equal(s.update({ sizes, layouts, ready: () => ready }), null, 'waits for the pointer');
  ready = true;
  assert.deepEqual(s.update({ sizes, layouts, ready: () => ready }), { name: 'GridRoll 6', index: 1, slot: 2 });
  s.skipped();
  assert.equal(s.update({ sizes, layouts, ready: () => ready })?.slot, 2, 'a skipped send (pointer moved) is tried again at once');
  assert.equal(s.pending.attempts, 1, 'and does not use up an attempt');
  assert.equal(s.update({ sizes, layouts, ready: () => ready }), null, 'not again right away');
  now.advance(8000);
  assert.equal(s.update({ sizes, layouts, ready: () => ready })?.slot, 2, 'retried when GG did not resize the tables');
  const done = [...Array(5)].map(() => size('GridRoll 6'));
  assert.equal(s.update({ sizes: done, layouts, ready: () => ready }), null);
  assert.equal(s.pending, null, 'done once every table has the layout size');
  assert.equal(s.switching, false);
  s.update({ sizes, layouts, ready: () => false }); s.clear();
  assert.equal(s.switching, false, 'turning switching off forgets a pending switch');
});

test('no switch while tables already have the size, between 8 and 9 tables, or past nine', () => {
  const now = clock(), s = new GgLayoutSwitcher({ now }), ready = () => true;
  now.advance(60000);
  assert.equal(s.update({ sizes: [...Array(9)].map(() => size('GridRoll 8')), layouts, ready }), null, 'nine tables at the 8/9 size');
  assert.equal(s.update({ sizes: [...Array(3)].map(() => size('GridRoll 4')), layouts, ready }), null);
  assert.equal(s.update({ sizes: [...Array(10)].map(() => size('GridRoll 9')), layouts, ready }), null);
  assert.equal(s.update({ sizes: [], layouts, ready }), null);
});

test('closing tables switches to the bigger layout a second after the last close, and gives up after three tries', () => {
  const now = clock(), s = new GgLayoutSwitcher({ now }), ready = () => true;
  const sizes = [...Array(4)].map(() => size('GridRoll 6'));
  assert.equal(s.update({ sizes: [...sizes, size('GridRoll 6')], layouts, ready }), null, 'five tables: already GridRoll 6');
  assert.equal(s.update({ sizes, layouts, ready }), null);
  assert.equal(s.switching, true, 'GridRoll holds the tables still as soon as a switch is coming');
  now.advance(500);
  assert.equal(s.update({ sizes, layouts, ready }), null, 'another table may close');
  now.advance(500);
  assert.equal(s.update({ sizes, layouts, ready })?.name, 'GridRoll 4');
  for (let i = 0; i < 2; i++) { now.advance(8000); assert.ok(s.update({ sizes, layouts, ready })); }
  now.advance(8000);
  assert.equal(s.update({ sizes, layouts, ready }), null, 'three tries, then it stays');
  assert.equal(s.switching, false, 'and GridRoll arranges the tables again');
  assert.equal(s.update({ sizes: sizes.slice(0, 3), layouts, ready }), null, 'a new count starts over');
});

test('the hotkey waits for GG in front and the pointer at rest; off the tables it goes to the nearest uncovered table', () => {
  const ggPid = 42, at = (id, x, y, width = 1017, height = 730) => ({ id, pid: ggPid, layer: 0, onscreen: true, bounds: { x, y, width, height } });
  const left = at(7, 0, 65), right = at(9, 1017, 65);
  const overlay = { id: 99, pid: 5, layer: 0, onscreen: true, bounds: { x: 0, y: 65, width: 1017, height: 730 } };
  const lobby = at(8, 0, 65, 3456, 2169);
  const base = { pointer: { x: 300, y: 300 }, last: { x: 300, y: 300 }, frontPid: ggPid, ggPid, windows: [overlay, left, right], tableIds: new Set([7, 9]), ownPid: 5 };
  assert.deepEqual(ggHotkeyPoint(base), { x: 300, y: 300, onTable: true }, "on a table; GridRoll's own overlay is looked through");
  assert.equal(ggHotkeyPoint({ ...base, last: { x: 299, y: 300 } }), null, 'moving');
  assert.equal(ggHotkeyPoint({ ...base, last: null }), null, 'first look');
  assert.equal(ggHotkeyPoint({ ...base, frontPid: 1 }), null, 'GG not in front');
  assert.equal(ggHotkeyPoint({ ...base, buttons: true }), null, 'button held');
  assert.equal(ggHotkeyPoint({ ...base, modifiers: 0x20000 }), null, 'shift held');
  const away = { ...base, pointer: { x: 2500, y: 1500 }, last: { x: 2500, y: 1500 } };
  assert.deepEqual(ggHotkeyPoint(away), { x: 1526, y: 430, onTable: false }, 'where a closed table was: the nearest table');
  assert.deepEqual(ggHotkeyPoint({ ...away, windows: [at(3, 1300, 300, 500, 300), overlay, left, right] }), { x: 509, y: 430, onTable: false },
    'a table whose middle is covered is skipped');
  assert.equal(ggHotkeyPoint({ ...base, windows: [lobby, left, right] }), null, 'the lobby covers every table');
});

test('the hotkey on a table: pointer one pixel and back, then Ctrl+Option+slot; nothing more if the user moved the pointer', async () => {
  const calls = [];
  const native = (moveTo) => {
    let at = { x: 300, y: 300 };
    return { pointer: () => ({ ...at }), postPointerMove: (p) => { calls.push(['move', p.x, p.y]); at = moveTo?.(p) ?? { ...p }; },
      postKey: (code, down, flags) => calls.push(['key', code, down, flags]) };
  };
  const sleep = async () => {};
  const keys = [['key', 59, true, 0x40000], ['key', 58, true, 0xc0000], ['key', 20, true, 0xc0000],
    ['key', 20, false, 0xc0000], ['key', 58, false, 0x40000], ['key', 59, false, 0]];
  assert.equal(await sendGgLayoutHotkey(native(), 3, { x: 300, y: 300, onTable: true }, { sleep }), true);
  assert.deepEqual(calls, [['move', 299, 300], ['move', 300, 300], ...keys]);
  calls.length = 0;
  assert.equal(await sendGgLayoutHotkey(native(() => ({ x: 640, y: 480 })), 2, null, { sleep }), false);
  assert.deepEqual(calls, [['move', 299, 300]], 'no move back and no keys');
  assert.equal(await sendGgLayoutHotkey(native(), 5, null, { sleep }), false, 'GG has four slots');

  calls.length = 0;
  assert.equal(await sendGgLayoutHotkey(native(), 3, { x: 1526, y: 430, onTable: false }, { sleep }), true);
  assert.deepEqual(calls, [['move', 1525, 430], ['move', 1526, 430], ...keys, ['move', 300, 300]],
    'off the tables: onto the table, the key, and back where the pointer was');
  calls.length = 0;
  let n = 0;
  assert.equal(await sendGgLayoutHotkey(native((p) => (++n === 2 ? { x: 10, y: 10 } : { ...p })), 3, { x: 1526, y: 430, onTable: false }, { sleep }), false);
  assert.deepEqual(calls, [['move', 1525, 430], ['move', 1526, 430]], 'the user took the pointer: no keys and no move back');
});

// A small GG: a table opens at the current layout's size while that layout
// has a free slot, otherwise at GG's own 850×615; a layout hotkey gives the
// layout's size to as many tables as it has slots.
for (const [screen, work] of [['MacBook', mbp], ['4K monitor', { x: 0, y: 30, width: 3840, height: 2130 }]]) {
  test(`opening tables one by one from 4 to 9 and closing them down to 1 switches once per layout crossing (${screen})`, () => {
    const st = withGridRollLayouts(fresh(), { layouts: gridRollLayouts(work), work }).stored;
    const ls = storedGridRollLayouts(st, work), byName = (n) => ls.find((l) => l.name === n);
    const slotsOf = (l) => Number(l.name.split(' ')[1]);
    let current = byName('GridRoll 4');
    let tables = [...Array(4)].map(() => ({ width: current.width, height: current.height }));
    const now = clock(), s = new GgLayoutSwitcher({ now }), sent = [];
    const settle = () => {
      for (let i = 0; i < 40; i++) {
        const action = s.update({ sizes: tables, layouts: ls, ready: () => true });
        if (action) {
          sent.push(`${tables.length}:${action.name}`);
          current = ls.find((l) => l.index === action.slot - 1);
          tables = tables.map((t, k) => (k < slotsOf(current) ? { width: current.width, height: current.height } : t));
        }
        now.advance(500);
      }
      assert.equal(s.switching, false, `${tables.length} tables: nothing left pending`);
      const want = wantedLayout(tables.length, ls);
      for (const t of tables) assert.ok(Math.abs(t.width - want.width) <= 2 && Math.abs(t.height - want.height) <= 2,
        `${tables.length} tables are at the ${want.name} size (${want.width}×${want.height}), not ${t.width}×${t.height}`);
    };
    settle();
    for (let n = 5; n <= 9; n++) {
      tables.push(tables.length < slotsOf(current) ? { width: current.width, height: current.height } : { width: 850, height: 615 });
      settle();
    }
    for (let n = 8; n >= 1; n--) { tables.pop(); settle(); }
    const same = (a, b) => Math.abs(a.width - b.width) <= 2 && Math.abs(a.height - b.height) <= 2;
    const expected = ['5:GridRoll 6', '7:GridRoll 8'];
    // A ninth table does not fit GridRoll 8's eight slots; GG opens it at its own size unless that is already the 8/9 size.
    if (!same({ width: 850, height: 615 }, byName('GridRoll 9'))) expected.push('9:GridRoll 9');
    expected.push('6:GridRoll 6');
    if (!same(byName('GridRoll 4'), byName('GridRoll 6'))) expected.push('4:GridRoll 4');
    assert.deepEqual(sent, expected);
  });
}

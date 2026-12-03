// macOS: GridRoll switches GG to the layout for the number of open tables
// with GG's layout hotkeys (Ctrl+Option+slot), only while the pointer rests
// on a GG table in front, after a 1 px pointer nudge GG needs to pick a table.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GgLayoutSwitcher, storedGridRollLayouts, wantedLayout, pointerOnGgTable, sendGgLayoutHotkey } from '../src/gg-layout-switcher.js';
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

test('a fifth table switches to GridRoll 6 once the count is stable and the pointer rests on a table', () => {
  const now = clock(), s = new GgLayoutSwitcher({ now });
  const sizes = [...Array(4)].map(() => size('GridRoll 4')).concat({ width: 850, height: 615 });
  let ready = false;
  assert.equal(s.update({ sizes, layouts, ready: () => ready }), null, 'waits for the count to settle');
  now.advance(2600);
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
});

test('no switch while tables already have the size, between 8 and 9 tables, or past nine', () => {
  const now = clock(), s = new GgLayoutSwitcher({ now }), ready = () => true;
  now.advance(60000);
  assert.equal(s.update({ sizes: [...Array(9)].map(() => size('GridRoll 8')), layouts, ready }), null, 'nine tables at the 8/9 size');
  assert.equal(s.update({ sizes: [...Array(3)].map(() => size('GridRoll 4')), layouts, ready }), null);
  assert.equal(s.update({ sizes: [...Array(10)].map(() => size('GridRoll 9')), layouts, ready }), null);
  assert.equal(s.update({ sizes: [], layouts, ready }), null);
});

test('closing tables switches to the bigger layout only after a longer wait, and gives up after three tries', () => {
  const now = clock(), s = new GgLayoutSwitcher({ now }), ready = () => true;
  const sizes = [...Array(4)].map(() => size('GridRoll 6'));
  assert.equal(s.update({ sizes, layouts, ready }), null);
  now.advance(5000);
  assert.equal(s.update({ sizes, layouts, ready }), null, 'a table may open again');
  now.advance(5000);
  assert.equal(s.update({ sizes, layouts, ready })?.name, 'GridRoll 4');
  for (let i = 0; i < 2; i++) { now.advance(8000); assert.ok(s.update({ sizes, layouts, ready })); }
  now.advance(8000);
  assert.equal(s.update({ sizes, layouts, ready }), null, 'three tries, then it stays');
  assert.equal(s.update({ sizes: sizes.slice(0, 3), layouts, ready }), null, 'a new count starts over');
});

test('the pointer counts as on a table only at rest, in front, over a GG table with nothing held', () => {
  const ggPid = 42, table = { id: 7, pid: ggPid, layer: 0, onscreen: true, bounds: { x: 0, y: 65, width: 1017, height: 730 } };
  const overlay = { id: 99, pid: 5, layer: 0, onscreen: true, bounds: { x: 0, y: 65, width: 1017, height: 730 } };
  const lobby = { id: 8, pid: ggPid, layer: 0, onscreen: true, bounds: { x: 0, y: 65, width: 1200, height: 2169 } };
  const base = { pointer: { x: 300, y: 300 }, last: { x: 300, y: 300 }, frontPid: ggPid, ggPid, windows: [overlay, table], tableIds: new Set([7]), ownPid: 5 };
  assert.equal(pointerOnGgTable(base), true, "GridRoll's own overlay is looked through");
  assert.equal(pointerOnGgTable({ ...base, last: { x: 299, y: 300 } }), false, 'moving');
  assert.equal(pointerOnGgTable({ ...base, frontPid: 1 }), false, 'GG not in front');
  assert.equal(pointerOnGgTable({ ...base, buttons: true }), false, 'button held');
  assert.equal(pointerOnGgTable({ ...base, modifiers: 0x20000 }), false, 'shift held');
  assert.equal(pointerOnGgTable({ ...base, windows: [lobby, table] }), false, 'the lobby is over the table');
  assert.equal(pointerOnGgTable({ ...base, pointer: { x: 2000, y: 300 }, last: { x: 2000, y: 300 } }), false, 'off the tables');
});

test('the hotkey: pointer one pixel and back, then Ctrl+Option+slot; nothing more if the user moved the pointer', async () => {
  const calls = [];
  const native = (moveTo) => {
    let at = { x: 300, y: 300 };
    return { pointer: () => ({ ...at }), postPointerMove: (p) => { calls.push(['move', p.x, p.y]); at = moveTo?.(p) ?? { ...p }; },
      postKey: (code, down, flags) => calls.push(['key', code, down, flags]) };
  };
  const sleep = async () => {};
  assert.equal(await sendGgLayoutHotkey(native(), 3, { sleep }), true);
  assert.deepEqual(calls, [['move', 299, 300], ['move', 300, 300],
    ['key', 59, true, 0x40000], ['key', 58, true, 0xc0000], ['key', 20, true, 0xc0000],
    ['key', 20, false, 0xc0000], ['key', 58, false, 0x40000], ['key', 59, false, 0]]);
  calls.length = 0;
  assert.equal(await sendGgLayoutHotkey(native(() => ({ x: 640, y: 480 })), 2, { sleep }), false);
  assert.deepEqual(calls, [['move', 299, 300]], 'no move back and no keys');
  assert.equal(await sendGgLayoutHotkey(native(), 5, { sleep }), false, 'GG has four slots');
});

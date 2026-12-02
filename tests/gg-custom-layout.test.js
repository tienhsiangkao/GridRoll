// macOS: GG tables cannot be resized by other apps, so GridRoll writes its
// table plan into GG's own Custom Layout file, which GG uses to size tables.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  ggLayoutSlots, ggSlotRects, gridRollTableRects, ggTableHeight, withGridRollLayout,
  writeGridRollLayout, syncGgCustomLayout, ggCustomLayoutFiles, gridRollLayouts, withGridRollLayouts, ggScreenOrder
} from '../src/gg-custom-layout.js';
import { calculatePokerWorkspace, tableBracket } from '../src/poker-workspace.js';
import { ownedPanelLayout } from '../src/owned-panel-layout.js';

const work = { x: 0, y: 39, width: 2056, height: 1290 };
// The file exactly as GG扑克 left it on the user's Mac.
const fresh = () => ({ layouts: [0, 1, 2, 3].map((index) => ({ tableBounds: [], name: '', index })),
  slotOrder: 'saved', coordinates: 'ratio', currentIndex: -1 });
const tmpFile = (content) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-layout-'));
  const file = path.join(dir, '.custom_layout');
  fs.writeFileSync(file, JSON.stringify(content, null, 4));
  return file;
};

test('GG measured table sizes fit the height model', () => {
  assert.equal(ggTableHeight(560), 415);
  assert.equal(ggTableHeight(850), 615);
});

test('four tables on the scaled screen: the largest that keep notes and hand history outside the table area, 2×2', () => {
  // Three on top and one below gave 685 px tables, but only with the tools
  // in the empty cell beside the lone table, inside the table area.
  assert.deepEqual(gridRollTableRects(work, 4), [
    { x: 0, y: 39, width: 575, height: 425 }, { x: 0, y: 464, width: 575, height: 425 },
    { x: 575, y: 39, width: 575, height: 425 }, { x: 575, y: 464, width: 575, height: 425 }]);
});

test('slots are fractions of the work area and GG rounds them back to the same pixels', () => {
  const rects = gridRollTableRects(work, 4);
  const slots = ggLayoutSlots(rects, work);
  assert.deepEqual(Object.keys(slots[0]).sort(), ['fh', 'focus', 'fw', 'fx', 'fy', 'screen']);
  assert.ok(slots.every((s) => s.screen === 0 && s.focus === false));
  assert.ok(slots.every((s) => s.fx >= 0 && s.fy >= 0 && s.fx + s.fw <= 1 + 1e-9 && s.fy + s.fh <= 1 + 1e-9));
  assert.deepEqual(ggSlotRects(slots, work), rects);
});

test('the GridRoll layout goes into the first empty slot, is made current, and leaves the rest alone', () => {
  const rects = gridRollTableRects(work, 4);
  const { stored, index } = withGridRollLayout(fresh(), { rects, work });
  assert.equal(index, 0);
  assert.equal(stored.currentIndex, 0);
  assert.equal(stored.layouts[0].name, 'GridRoll');
  assert.equal(stored.layouts[0].index, 0);
  assert.equal(stored.layouts[0].tableBounds.length, 4);
  assert.deepEqual(stored.layouts.slice(1), fresh().layouts.slice(1));
  assert.equal(stored.coordinates, 'ratio');
  assert.equal(stored.slotOrder, 'saved');
});

test("the user's own layouts are never overwritten; GridRoll reuses its own slot", () => {
  const rects = gridRollTableRects(work, 4);
  const mine = fresh();
  mine.layouts[0] = { tableBounds: [{ screen: 0, fx: 0, fy: 0, fw: 0.5, fh: 0.5, focus: false }], name: 'Mine', index: 0 };
  mine.currentIndex = 0;
  const first = withGridRollLayout(mine, { rects, work });
  assert.equal(first.index, 1);
  assert.deepEqual(first.stored.layouts[0], mine.layouts[0]);
  const again = withGridRollLayout(first.stored, { rects: rects.slice(0, 2), work });
  assert.equal(again.index, 1, 'updates its own slot');
  assert.equal(again.stored.layouts[1].tableBounds.length, 2);
  const full = fresh();
  full.layouts = full.layouts.map((item, index) => ({ ...item, name: `L${index}`, tableBounds: [{ screen: 0, fx: 0, fy: 0, fw: 1, fh: 1, focus: false }] }));
  assert.equal(withGridRollLayout(full, { rects, work }), null);
});

test('writing keeps a backup of the file as GG left it, once', () => {
  const file = tmpFile(fresh());
  const before = fs.readFileSync(file, 'utf8');
  const result = writeGridRollLayout(file, { rects: gridRollTableRects(work, 4), work });
  assert.equal(result.index, 0);
  assert.equal(fs.readFileSync(result.backup, 'utf8'), before);
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).layouts[0].name, 'GridRoll');
  writeGridRollLayout(file, { rects: gridRollTableRects(work, 3), work });
  assert.equal(fs.readFileSync(result.backup, 'utf8'), before, 'the first backup is kept');
  assert.deepEqual(fs.readdirSync(path.dirname(file)).sort(), ['.custom_layout', '.custom_layout.gridroll-backup']);
});

test('sync never touches the file while GG runs, and writes only when something changed', () => {
  const file = tmpFile(fresh());
  const before = fs.readFileSync(file, 'utf8');
  assert.deepEqual(syncGgCustomLayout({ work, files: [file], running: () => true }), []);
  assert.equal(fs.readFileSync(file, 'utf8'), before);
  const written = syncGgCustomLayout({ work, files: [file], running: () => false });
  assert.equal(written.length, 1);
  assert.deepEqual(written[0].indexes, { 'GridRoll 4': 0, 'GridRoll 6': 1 }, 'the scaled screen fits two layouts');
  assert.deepEqual(syncGgCustomLayout({ work, files: [file], running: () => false }), [], 'already current');
  const other = { x: 0, y: 65, width: 3456, height: 2169 };
  assert.equal(syncGgCustomLayout({ work: other, files: [file], running: () => false }).length, 1, 'a new work area rewrites it');
});

test('only GG layout files that exist are used', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-home-'));
  assert.deepEqual(ggCustomLayoutFiles(home), []);
  const folder = path.join(home, 'Library', 'Application Support', 'com.nsuslab.ncf.launcher.live.mbp', 'AA.Storage');
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, '.custom_layout'), JSON.stringify(fresh()));
  assert.deepEqual(ggCustomLayoutFiles(home), [path.join(folder, '.custom_layout')]);
});

test("GG's screen goes into custom layout mode with the layout, once, and other screens stay as they are", async () => {
  const { ggScreenKey } = await import('../src/gg-custom-layout.js');
  const file = tmpFile(fresh());
  const bounds = path.join(path.dirname(file), '.windowBounds');
  const screenBounds = { x: 0, y: 0, width: 2056, height: 1329 };
  const windowBounds = { [ggScreenKey(screenBounds)]: { mode: { value: 'DEFAULT' }, tileTemplates: [], postLoadRestoreActive: false },
    '(x=0, y=0, w=3840, h=2160)': { mode: { value: 'TILE' } }, main: { x: 1, y: 2 } };
  fs.writeFileSync(bounds, JSON.stringify(windowBounds));
  const [first] = syncGgCustomLayout({ work, screenBounds, files: [file], running: () => false });
  assert.equal(first.customMode, true);
  const after = JSON.parse(fs.readFileSync(bounds, 'utf8'));
  assert.deepEqual(after[ggScreenKey(screenBounds)], { ...windowBounds[ggScreenKey(screenBounds)], mode: { value: 'CUSTOM_LAYOUT' } });
  assert.deepEqual(after['(x=0, y=0, w=3840, h=2160)'], { mode: { value: 'TILE' } });
  assert.deepEqual(after.main, { x: 1, y: 2 });
  assert.deepEqual(JSON.parse(fs.readFileSync(`${bounds}.gridroll-backup`, 'utf8')), windowBounds);
  // The user picks Tile in GG afterwards: GridRoll leaves that alone.
  after[ggScreenKey(screenBounds)].mode = { value: 'TILE' };
  fs.writeFileSync(bounds, JSON.stringify(after));
  assert.deepEqual(syncGgCustomLayout({ work, screenBounds, files: [file], running: () => false }), []);
  assert.equal(JSON.parse(fs.readFileSync(bounds, 'utf8'))[ggScreenKey(screenBounds)].mode.value, 'TILE');
});

test('the single GridRoll layout from before becomes the 4-table layout in the same slot, with the mode set', () => {
  const file = tmpFile(fresh());
  writeGridRollLayout(file, { rects: gridRollTableRects(work, 4), work });
  const bounds = path.join(path.dirname(file), '.windowBounds');
  const screenBounds = { x: 0, y: 0, width: 2056, height: 1329 };
  fs.writeFileSync(bounds, JSON.stringify({ '(x=0, y=0, w=2056, h=1329)': { mode: { value: 'DEFAULT' } } }));
  const [result] = syncGgCustomLayout({ work, screenBounds, files: [file], running: () => false });
  assert.equal(result.changed, true);
  assert.equal(result.indexes['GridRoll 4'], 0);
  assert.equal(result.customMode, true);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')).layouts.map((l) => l.name), ['GridRoll 4', 'GridRoll 6', '', '']);
  assert.equal(JSON.parse(fs.readFileSync(bounds, 'utf8'))['(x=0, y=0, w=2056, h=1329)'].mode.value, 'CUSTOM_LAYOUT');
  assert.deepEqual(syncGgCustomLayout({ work, screenBounds, files: [file], running: () => false }), []);
});

test('a screen GG lists only later (a new resolution) gets the mode once, then the user choice stays', () => {
  const file = tmpFile(fresh());
  const bounds = path.join(path.dirname(file), '.windowBounds');
  const small = { x: 0, y: 0, width: 2056, height: 1329 }, native = { x: 0, y: 0, width: 3456, height: 2234 };
  const nativeWork = { x: 0, y: 65, width: 3456, height: 2169 };
  fs.writeFileSync(bounds, JSON.stringify({ '(x=0, y=0, w=2056, h=1329)': { mode: { value: 'DEFAULT' } } }));
  assert.equal(syncGgCustomLayout({ work: nativeWork, screenBounds: native, files: [file], running: () => false })[0].customMode, false, 'GG has not seen this screen yet');
  // GG runs at the new resolution and lists the screen.
  const listed = JSON.parse(fs.readFileSync(bounds, 'utf8'));
  listed['(x=0, y=0, w=3456, h=2234)'] = { mode: { value: 'DEFAULT' } };
  fs.writeFileSync(bounds, JSON.stringify(listed));
  const [later] = syncGgCustomLayout({ work: nativeWork, screenBounds: native, files: [file], running: () => false });
  assert.equal(later.changed, false);
  assert.equal(later.customMode, true);
  const after = JSON.parse(fs.readFileSync(bounds, 'utf8'));
  assert.equal(after['(x=0, y=0, w=3456, h=2234)'].mode.value, 'CUSTOM_LAYOUT');
  assert.equal(after['(x=0, y=0, w=2056, h=1329)'].mode.value, 'DEFAULT', 'other screens untouched');
  after['(x=0, y=0, w=3456, h=2234)'].mode = { value: 'TILE' };
  fs.writeFileSync(bounds, JSON.stringify(after));
  assert.deepEqual(syncGgCustomLayout({ work: nativeWork, screenBounds: native, files: [file], running: () => false }), []);
  assert.equal(JSON.parse(fs.readFileSync(bounds, 'utf8'))['(x=0, y=0, w=3456, h=2234)'].mode.value, 'TILE');
  void small;
});

test('native 3456×2234 screen: four 1275×908 tables in a 2×2 grid, tools in the column on the right', () => {
  const nativeWork = { x: 0, y: 65, width: 3456, height: 2169 };
  assert.deepEqual(gridRollTableRects(nativeWork, 4), [
    { x: 0, y: 65, width: 1275, height: 908 }, { x: 0, y: 973, width: 1275, height: 908 },
    { x: 1275, y: 65, width: 1275, height: 908 }, { x: 1275, y: 973, width: 1275, height: 908 }]);
});

const mbp = { x: 0, y: 65, width: 3456, height: 2169 };
const uhd = { x: 0, y: 25, width: 3840, height: 2135 };
const sizes = (w) => gridRollLayouts(w).map((l) => `${l.name} ${l.rects.length}×${l.rects[0].width}×${l.rects[0].height}`);

test('layouts for 4, 6, 8 and 9 tables; fewer tables use the next one up; 10 or more have none', () => {
  assert.deepEqual([1, 3, 4, 5, 6, 7, 8, 9].map((n) => tableBracket(n).name),
    ['GridRoll 4', 'GridRoll 4', 'GridRoll 4', 'GridRoll 6', 'GridRoll 6', 'GridRoll 8', 'GridRoll 8', 'GridRoll 9']);
  assert.equal(tableBracket(10), null);
  assert.equal(tableBracket(12), null);
});

test('largest tables per layout on the MacBook (native) and a 4K screen, tools always docked', () => {
  // Eight tables are the 3×3 grid with its last cell left empty: the hand
  // history may not dock in that cell, so they are as large as nine.
  assert.deepEqual(sizes(mbp), ['GridRoll 4 4×1275×908', 'GridRoll 6 6×1017×730', 'GridRoll 8 8×850×615', 'GridRoll 9 9×850×615']);
  // 4K: the four-table size matches the Windows 4K layout (1467 wide).
  assert.deepEqual(sizes(uhd), ['GridRoll 4 4×1467×1041', 'GridRoll 6 6×992×713', 'GridRoll 8 8×978×703', 'GridRoll 9 9×978×703']);
  assert.deepEqual(sizes(work), ['GridRoll 4 4×575×425', 'GridRoll 6 6×575×425'], 'scaled MacBook: 8+ tables cannot be 560 wide with the tools docked');
  for (const w of [mbp, uhd]) for (const { rects } of gridRollLayouts(w)) {
    const size = { width: rects[0].width, height: rects[0].height };
    const plan = calculatePokerWorkspace(w, rects.length, { tableMinimum: size, tableFixed: size, automaticPolicy: true });
    assert.ok(plan.slots.notes && plan.slots.replay && plan.slots.challenge, `${rects.length} tables dock all tools`);
    assert.equal(plan.largestTableSize, undefined, 'already the largest');
  }
});

test('nine tables are a 3×3 grid as on Windows, even where a lopsided shape is 14 px wider', () => {
  const perColumn = (rects) => [...new Set(rects.map((r) => r.x))].map((x) => rects.filter((r) => r.x === x).length);
  for (const w of [mbp, uhd]) {
    const byName = Object.fromEntries(gridRollLayouts(w).map((l) => [l.name, perColumn(l.rects)]));
    assert.deepEqual(byName, { 'GridRoll 4': [2, 2], 'GridRoll 6': [2, 2, 2], 'GridRoll 8': [3, 3, 2], 'GridRoll 9': [3, 3, 3] });
  }
});

const hit = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const region = (rects) => {
  const x = Math.min(...rects.map((r) => r.x)), y = Math.min(...rects.map((r) => r.y));
  return { x, y, width: Math.max(...rects.map((r) => r.x + r.width)) - x, height: Math.max(...rects.map((r) => r.y + r.height)) - y };
};

test('GG tools, the clock and the focus panel stay outside the table area of the layout in use, however many tables are open', () => {
  for (const w of [mbp, uhd, work]) for (const { name, rects } of gridRollLayouts(w)) {
    const size = { width: rects[0].width, height: rects[0].height };
    const area = region(rects);
    for (let count = 1; count <= rects.length; count++) {
      const plan = calculatePokerWorkspace(w, count, { tableMinimum: size, tableFixed: size, automaticPolicy: true });
      assert.ok(plan.slots.notes && plan.slots.replay, `${name}, ${count} tables: notes and hand history docked`);
      const panels = ownedPanelLayout(w, { tables: [...plan.tableRects, plan.layoutArea], slots: plan.slots, compact: true });
      for (const [role, r] of Object.entries({ ...plan.slots, clock: panels.clock, focus: panels.focus })) {
        if (r) assert.ok(!hit(r, area), `${name}, ${count} tables: ${role} ${JSON.stringify(r)} is in the table area`);
      }
    }
  }
});

test('one table at the 8-table size: the tools leave the whole 3×3 area free (live: they took the third column)', () => {
  const size = { width: 850, height: 615 };
  const plan = calculatePokerWorkspace(mbp, 1, { tableMinimum: size, tableFixed: size, automaticPolicy: true });
  assert.deepEqual(plan.layoutArea, { x: 0, y: 65, width: 2550, height: 1845 });
  assert.deepEqual(plan.slots.notes, { x: 2558, y: 65, width: 404, height: 582 });
  assert.deepEqual(plan.slots.replay, { x: 2558, y: 655, width: 898, height: 700 });
  assert.equal(plan.largestTableSize, undefined, 'the user picked this layout: no hint');
});

test('within a layout tables and tools keep their places as tables open, as GG fills the slots in order', () => {
  for (const w of [mbp, uhd, work]) for (const { name, rects } of gridRollLayouts(w)) {
    const size = { width: rects[0].width, height: rects[0].height };
    const full = calculatePokerWorkspace(w, rects.length, { tableMinimum: size, tableFixed: size, automaticPolicy: true });
    for (let count = tableBracket(rects.length).first; count <= rects.length; count++) {
      const plan = calculatePokerWorkspace(w, count, { tableMinimum: size, tableFixed: size, automaticPolicy: true });
      assert.deepEqual(plan.tableRects, rects.slice(0, count), `${name}, ${count} tables`);
      assert.deepEqual(plan.slots, full.slots, `${name}, ${count} tables: tools stay`);
      assert.equal(plan.ggLayoutName, name);
      assert.equal(plan.largestTableSize, undefined, `${name}, ${count} tables: no resize hint inside the layout`);
    }
  }
});

test('a table below its layout size gets a hint naming the GG layout to pick; 10+ tables only say drag', () => {
  const plan = calculatePokerWorkspace(mbp, 5, { tableMinimum: { width: 800, height: 581 }, tableFixed: { width: 800, height: 581 }, automaticPolicy: true });
  assert.deepEqual(plan.largestTableSize?.width, 1017);
  assert.match(plan.message, /pick "GridRoll 6" from the layout button/);
  const twelve = calculatePokerWorkspace(mbp, 12, { tableMinimum: { width: 600, height: 443 }, tableFixed: { width: 600, height: 443 }, automaticPolicy: true });
  assert.equal(twelve.ggLayoutName, undefined);
  assert.doesNotMatch(twelve.message, /pick "GridRoll/);
});

test('all layouts are written, the last session layout is current, user layouts and choices stay', () => {
  const layouts = gridRollLayouts(mbp);
  const { stored, indexes } = withGridRollLayouts(fresh(), { layouts, work: mbp, current: 'GridRoll 6' });
  assert.deepEqual(stored.layouts.map((l) => [l.name, l.tableBounds.length]), [['GridRoll 4', 4], ['GridRoll 6', 6], ['GridRoll 8', 8], ['GridRoll 9', 9]]);
  assert.equal(stored.currentIndex, indexes['GridRoll 6']);
  const mine = fresh();
  mine.layouts[2] = { tableBounds: [{ screen: 0, fx: 0, fy: 0, fw: 1, fh: 1, focus: false }], name: 'Mine', index: 2 };
  mine.currentIndex = 2;
  const kept = withGridRollLayouts(mine, { layouts, work: mbp, current: 'GridRoll 4' }).stored;
  assert.deepEqual(kept.layouts.map((l) => l.name), ['GridRoll 4', 'GridRoll 6', 'Mine', 'GridRoll 8']);
  assert.deepEqual(kept.layouts[2], mine.layouts[2]);
  assert.equal(kept.currentIndex, 2, "the user's current layout stays current");
  const scaled = withGridRollLayouts(stored, { layouts: gridRollLayouts(work), work, current: 'GridRoll 8' }).stored;
  assert.deepEqual(scaled.layouts.map((l) => l.name), ['GridRoll 4', 'GridRoll 6', '', '']);
  assert.equal(scaled.currentIndex, 0, 'a layout that does not fit falls back to 4 tables');
});

test('the earlier bracket layouts (GridRoll 1-4 ... 10-12) are replaced in place', () => {
  const old = fresh();
  old.layouts = ['GridRoll 1-4', 'GridRoll 5-6', 'GridRoll 7-9', 'GridRoll 10-12'].map((name, index) => ({ name, index, tableBounds: [{ screen: 0, fx: 0, fy: 0, fw: 0.5, fh: 0.5, focus: false }] }));
  old.currentIndex = 1;
  const { stored } = withGridRollLayouts(old, { layouts: gridRollLayouts(mbp), work: mbp, current: 'GridRoll 6' });
  assert.deepEqual(stored.layouts.map((l) => l.name), ['GridRoll 4', 'GridRoll 6', 'GridRoll 8', 'GridRoll 9']);
  assert.equal(stored.currentIndex, 1);
});

test('slots name the screen by GG order: left to right, then top to bottom', () => {
  const macbook = { x: 0, y: 0, width: 3456, height: 2234 }, monitor = { x: -3840, y: -200, width: 3840, height: 2160 };
  assert.equal(ggScreenOrder([macbook, monitor], macbook), 1);
  assert.equal(ggScreenOrder([macbook, monitor], monitor), 0);
  assert.equal(ggScreenOrder([macbook], macbook), 0);
  const { stored } = withGridRollLayouts(fresh(), { layouts: gridRollLayouts(uhd), work: uhd, screen: 1 });
  assert.ok(stored.layouts.every((l) => l.tableBounds.every((s) => s.screen === 1)));
});

test('sync makes the layout for the most tables last used current; 10+ tables start with the 9-table layout', () => {
  const file = tmpFile(fresh());
  const [result] = syncGgCustomLayout({ work: mbp, files: [file], count: 7, running: () => false });
  assert.equal(result.current, result.indexes['GridRoll 8']);
  const [again] = syncGgCustomLayout({ work: mbp, files: [file], count: 2, running: () => false });
  assert.equal(again.current, again.indexes['GridRoll 4']);
  const [many] = syncGgCustomLayout({ work: mbp, files: [file], count: 12, running: () => false });
  assert.equal(many.current, many.indexes['GridRoll 9']);
});

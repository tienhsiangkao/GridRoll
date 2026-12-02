// macOS: GG tables cannot be resized by other apps, so GridRoll writes its
// table plan into GG's own Custom Layout file, which GG uses to size tables.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  ggLayoutSlots, ggSlotRects, gridRollTableRects, ggTableHeight, withGridRollLayout,
  writeGridRollLayout, syncGgCustomLayout, ggCustomLayoutFiles
} from '../src/gg-custom-layout.js';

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

test('four tables: the largest that keep notes and hand history docked, three on top and one below', () => {
  assert.deepEqual(gridRollTableRects(work, 4), [
    { x: 0, y: 39, width: 685, height: 501 }, { x: 0, y: 540, width: 685, height: 501 },
    { x: 685, y: 39, width: 685, height: 501 }, { x: 1370, y: 39, width: 685, height: 501 }]);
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
  assert.equal(written[0].index, 0);
  assert.deepEqual(syncGgCustomLayout({ work, files: [file], running: () => false }), [], 'already current');
  const other = { ...work, height: 1200 };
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

test('a layout written before modes were set gets the mode once', () => {
  const file = tmpFile(fresh());
  writeGridRollLayout(file, { rects: gridRollTableRects(work, 4), work });
  const bounds = path.join(path.dirname(file), '.windowBounds');
  const screenBounds = { x: 0, y: 0, width: 2056, height: 1329 };
  fs.writeFileSync(bounds, JSON.stringify({ '(x=0, y=0, w=2056, h=1329)': { mode: { value: 'DEFAULT' } } }));
  const [result] = syncGgCustomLayout({ work, screenBounds, files: [file], running: () => false });
  assert.equal(result.changed, false);
  assert.equal(result.customMode, true);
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

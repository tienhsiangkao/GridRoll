// macOS: GG's tables (an Adobe AIR app) can be moved by other apps but not
// resized. GG's own Custom Layout feature does size them exactly: it keeps up
// to four layouts in AA.Storage/.custom_layout, and while one is active
// (currentIndex) every table GG opens fills the next slot at the slot's size.
//
// Format, from GG's CustomLayoutItem/CustomLayoutSlot code: each slot is
// { screen, fx, fy, fw, fh, focus }, where fx..fh are fractions of that
// screen's visible bounds (the work area) and GG rounds back to pixels.
// GridRoll writes its plan into an empty slot (or the one it wrote before),
// never into a layout the user made, and only while GG is not running: GG
// rewrites the whole file from memory when it saves a layout.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { calculatePokerWorkspace } from './poker-workspace.js';

export const GRIDROLL_LAYOUT_NAME = 'GridRoll';
const BRAND_FOLDERS = ['com.nsuslab.ncf.launcher.live.mbp', 'com.nsuslab.ncf.launcher.live.ggpcom'];

/** GG custom layout files that exist on this Mac (GG扑克, GGPoker). */
export function ggCustomLayoutFiles(home = os.homedir()) {
  return BRAND_FOLDERS.map((folder) => path.join(home, 'Library', 'Application Support', folder, 'AA.Storage', '.custom_layout'))
    .filter((file) => fs.existsSync(file));
}

/** GG slot entries for table rectangles inside `work` (the screen's visible bounds). */
export function ggLayoutSlots(rects, work, screen = 0) {
  if (!work || !(work.width > 0) || !(work.height > 0)) throw new Error('A work area is needed');
  return rects.map((r) => ({
    screen,
    fx: (r.x - work.x) / work.width, fy: (r.y - work.y) / work.height,
    fw: r.width / work.width, fh: r.height / work.height,
    focus: false
  }));
}

/** Pixel rectangles GG makes from slot entries (its rounding), for checks. */
export function ggSlotRects(slots, work) {
  return slots.map((s) => {
    const left = Math.round(work.x + s.fx * work.width), right = Math.round(work.x + (s.fx + s.fw) * work.width);
    const top = Math.round(work.y + s.fy * work.height), bottom = Math.round(work.y + (s.fy + s.fh) * work.height);
    return { x: left, y: top, width: right - left, height: bottom - top };
  });
}

// GG table windows (title bar included) measured on macOS: 560×415 at the
// minimum and 850×615 at full size, so height ≈ 0.6897 × width + 28.8.
export const ggTableHeight = (width) => Math.round(width * 200 / 290 + 28.8);

/**
 * Table rectangles for `count` tables, as large as GridRoll's planner allows
 * while GG's notes and hand history windows still dock beside them.
 */
const rectsCache = new Map();
export function gridRollTableRects(work, count = 4) {
  const key = JSON.stringify([work.x, work.y, work.width, work.height, count]);
  if (rectsCache.has(key)) return rectsCache.get(key)?.map((r) => ({ ...r })) ?? null;
  const fits = (width) => {
    const size = { width, height: ggTableHeight(width) };
    const plan = calculatePokerWorkspace(work, count, { tableMinimum: size, tableFixed: size, automaticPolicy: true });
    return plan.mode === 'full' && plan.slots?.notes && plan.slots?.replay && plan.tableRects?.length === count ? plan.tableRects : null;
  };
  // Coarse steps down to the first fit, then one pixel at a time back up.
  let best = null, width = Math.min(work.width, 1400);
  for (; width >= 560; width -= 16) if ((best = fits(width))) break;
  for (let wider = width + 1; best && wider < width + 16 && wider <= work.width; wider++) {
    const rects = fits(wider);
    if (!rects) break;
    best = rects;
  }
  rectsCache.set(key, best);
  if (rectsCache.size > 16) rectsCache.delete(rectsCache.keys().next().value);
  return best?.map((r) => ({ ...r })) ?? null;
}

const emptyItem = (item) => !item?.name && !(item?.tableBounds?.length);

/**
 * A copy of GG's stored layouts with the GridRoll layout in place, or null
 * when every slot holds a layout of the user's own.
 */
export function withGridRollLayout(stored, { rects, work, name = GRIDROLL_LAYOUT_NAME, activate = true }) {
  const next = JSON.parse(JSON.stringify(stored || {}));
  if (!Array.isArray(next.layouts) || !next.layouts.length) next.layouts = [0, 1, 2, 3].map((index) => ({ tableBounds: [], name: '', index }));
  let index = next.layouts.findIndex((item) => item?.name === name);
  if (index < 0) index = next.layouts.findIndex(emptyItem);
  if (index < 0) return null;
  next.layouts[index] = { tableBounds: ggLayoutSlots(rects, work), name, index: next.layouts[index]?.index ?? index };
  next.coordinates = 'ratio';
  next.slotOrder = next.slotOrder || 'saved';
  if (activate) next.currentIndex = index;
  return { stored: next, index };
}

/**
 * Write the GridRoll layout into GG's file, keeping a one-time backup of the
 * file as GG left it. Returns { index, backup } or null when no slot is free.
 */
export function writeGridRollLayout(file, options) {
  const text = fs.readFileSync(file, 'utf8');
  const result = withGridRollLayout(JSON.parse(text), options);
  if (!result) return null;
  const backup = `${file}.gridroll-backup`;
  if (!fs.existsSync(backup)) fs.writeFileSync(backup, text);
  const temporary = `${file}.gridroll-${process.pid}`;
  fs.writeFileSync(temporary, JSON.stringify(result.stored, null, 4));
  fs.renameSync(temporary, file);
  return { index: result.index, backup };
}

/** GG's key for a screen in AA.Storage/.windowBounds. */
export const ggScreenKey = (b) => `(x=${b.x}, y=${b.y}, w=${b.width}, h=${b.height})`;

/**
 * GG uses the current Custom Layout only while the screen's position mode is
 * CUSTOM_LAYOUT (GG's WindowPosition: on load it activates the layout, and
 * each new table then goes into the next empty slot). Sets that mode for one
 * screen in a .windowBounds file; false when the screen is not in the file.
 */
export function setGgCustomLayoutMode(file, screenBounds) {
  const text = fs.readFileSync(file, 'utf8');
  const stored = JSON.parse(text);
  const entry = stored[ggScreenKey(screenBounds)];
  if (!entry || typeof entry !== 'object') return false;
  if (entry.mode?.value === 'CUSTOM_LAYOUT') return true;
  entry.mode = { value: 'CUSTOM_LAYOUT' };
  const backup = `${file}.gridroll-backup`;
  if (!fs.existsSync(backup)) fs.writeFileSync(backup, text);
  const temporary = `${file}.gridroll-${process.pid}`;
  fs.writeFileSync(temporary, JSON.stringify(stored, null, 4));
  fs.renameSync(temporary, file);
  return true;
}

/** True while any GG client (GGnet) runs; GG then owns the layout file. */
export function ggRunning() {
  try { execFileSync('/usr/bin/pgrep', ['-x', 'GGnet'], { stdio: 'ignore' }); return true; }
  catch (error) { return error?.status === 1 ? false : true; }
}

/**
 * Keep the GridRoll layout in each GG layout file current for this work
 * area. Does nothing while GG runs. Returns what it wrote, for the log.
 */
export function syncGgCustomLayout({ work, screenBounds = null, count = 4, files = ggCustomLayoutFiles(), running = ggRunning } = {}) {
  if (!files.length || running()) return [];
  const rects = gridRollTableRects(work, count);
  if (!rects) return [];
  const written = [];
  for (const file of files) {
    try {
      const stored = JSON.parse(fs.readFileSync(file, 'utf8'));
      const next = withGridRollLayout(stored, { rects, work });
      if (!next) continue;
      const bounds = path.join(path.dirname(file), '.windowBounds');
      const changed = JSON.stringify(next.stored) !== JSON.stringify(stored);
      // GridRoll sets GG's Custom Layout mode when it (re)writes the layout,
      // and once for each screen (resolution) GG lists, remembered next to
      // GG's file. If the user later picks Tile or Cascade in GG for a screen
      // GridRoll already set, that choice stays until the layout changes.
      const marker = `${bounds}.gridroll-screens`;
      let done = [];
      try { done = JSON.parse(fs.readFileSync(marker, 'utf8')); } catch {}
      if (!Array.isArray(done)) done = [];
      const key = screenBounds ? ggScreenKey(screenBounds) : null;
      let listed = false;
      try { listed = !!key && !!JSON.parse(fs.readFileSync(bounds, 'utf8'))[key]; } catch {}
      const needsMode = listed && (changed || !done.includes(key));
      if (!changed && !needsMode) continue;
      if (running()) break;
      const result = changed ? writeGridRollLayout(file, { rects, work }) : { index: next.index, backup: `${file}.gridroll-backup` };
      if (!result) continue;
      const customMode = needsMode ? setGgCustomLayoutMode(bounds, screenBounds) : false;
      if (customMode && !done.includes(key)) fs.writeFileSync(marker, JSON.stringify([...done, key]));
      written.push({ file, ...result, rects, customMode, changed });
    } catch (error) { written.push({ file, error: String(error?.message || error) }); }
  }
  return written;
}

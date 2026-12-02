// macOS: GG's tables (an Adobe AIR app) can be moved by other apps but not
// resized. GG's own Custom Layout feature does size them exactly: it keeps up
// to four layouts in AA.Storage/.custom_layout, and while one is active
// (currentIndex) every table GG opens fills the next slot at the slot's size.
//
// Format, from GG's CustomLayoutItem/CustomLayoutSlot code: each slot is
// { screen, fx, fy, fw, fh, focus }, where fx..fh are fractions of that
// screen's visible bounds (the work area) and GG rounds back to pixels.
// GridRoll keeps one layout per table count the user plays (4, 6, 8 and 9;
// GG keeps at most four) in empty slots or slots it wrote before, never in
// a layout the user made, and only while GG is not running: GG rewrites the
// whole file from memory when it saves a layout. GG switches layouts only
// from its own windows (the layout button or GG hotkeys), so crossing a
// layout takes one pick there; within a layout GG fills slots by itself.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { calculatePokerWorkspace, tableBracket, ggTableHeight, GG_LAYOUT_COUNTS, REGULAR_GRID_MARGIN } from './poker-workspace.js';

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

export { ggTableHeight };

/**
 * Table rectangles for `count` tables, as large as GridRoll's planner allows
 * while GG's notes and hand history windows still dock beside them.
 */
const rectsCache = new Map();
export function gridRollTableRects(work, count = 4) {
  const key = JSON.stringify([work.x, work.y, work.width, work.height, count]);
  if (rectsCache.has(key)) return rectsCache.get(key)?.map((r) => ({ ...r })) ?? null;
  const plan = (width) => {
    const size = { width, height: ggTableHeight(width) };
    const p = calculatePokerWorkspace(work, count, { tableMinimum: size, tableFixed: size, automaticPolicy: true });
    return p.mode === 'full' && p.slots?.notes && p.slots?.replay && p.tableRects?.length === count ? p : null;
  };
  // Start at the widest table for which `count` tables fit at all.
  let top = 560;
  for (let rows = 1; rows <= count; rows++) {
    const byWidth = Math.floor(work.width / Math.ceil(count / rows));
    const byHeight = Math.floor((work.height / rows - 28.8) * 290 / 200);
    top = Math.max(top, Math.min(byWidth, byHeight));
  }
  // Coarse steps down to the first fit, then one pixel at a time back up.
  const largest = (fits) => {
    let found = null, width = top;
    for (; width >= 560; width -= 16) if ((found = fits(width))) break;
    for (let wider = width + 1; found && wider < width + 16 && wider <= work.width; wider++) {
      const next = fits(wider);
      if (!next) break;
      found = next;
    }
    return found;
  };
  // The regular grid (2×2, 2×3, 3×3, as on Windows) unless another shape
  // gives tables at least 5% wider (four tables as three on top and one
  // below on a scaled 14" screen, for example).
  const any = largest(plan);
  const regular = largest((width) => { const p = plan(width); return p?.regularGrid ? p : null; });
  const best = regular && !(any && any.tableRects[0].width >= regular.tableRects[0].width * REGULAR_GRID_MARGIN) ? regular : any;
  const rects = best?.tableRects.map((r) => ({ ...r })) ?? null;
  rectsCache.set(key, rects);
  if (rectsCache.size > 16) rectsCache.delete(rectsCache.keys().next().value);
  return rects?.map((r) => ({ ...r })) ?? null;
}

const emptyItem = (item) => !item?.name && !(item?.tableBounds?.length);
const ours = (name) => name === GRIDROLL_LAYOUT_NAME || /^GridRoll \d+(-\d+)?$/.test(String(name || ''));

/** GridRoll's layouts for a work area: one per table count that fits, smallest first. */
export function gridRollLayouts(work) {
  const layouts = [];
  for (const last of GG_LAYOUT_COUNTS) {
    const rects = gridRollTableRects(work, last);
    if (rects) layouts.push({ name: tableBracket(last).name, rects });
  }
  return layouts;
}

/**
 * A copy of GG's stored layouts with GridRoll's layouts in place. Slots the
 * user made are never touched; GridRoll's own slots that are no longer needed
 * are emptied. `current` names the layout GG starts with, unless the user's
 * own layout is current. Returns { stored, indexes } (indexes by name).
 */
export function withGridRollLayouts(stored, { layouts, work, screen = 0, current = null }) {
  const next = JSON.parse(JSON.stringify(stored || {}));
  if (!Array.isArray(next.layouts) || !next.layouts.length) next.layouts = [0, 1, 2, 3].map((index) => ({ tableBounds: [], name: '', index }));
  const items = next.layouts, used = new Set(), indexes = {};
  const wasCurrent = items[next.currentIndex]?.name;
  const take = (test) => { const i = items.findIndex((item, index) => !used.has(index) && test(item)); if (i >= 0) used.add(i); return i; };
  for (const [order, layout] of layouts.entries()) {
    let i = take((item) => item?.name === layout.name);
    if (i < 0 && order === 0) i = take((item) => item?.name === GRIDROLL_LAYOUT_NAME);
    if (i < 0) i = take(emptyItem);
    if (i < 0) i = take((item) => ours(item?.name) && !layouts.some((l) => l.name === item.name));
    if (i < 0) continue;
    items[i] = { tableBounds: ggLayoutSlots(layout.rects, work, screen), name: layout.name, index: items[i]?.index ?? i };
    indexes[layout.name] = i;
  }
  items.forEach((item, i) => { if (!used.has(i) && ours(item?.name)) items[i] = { tableBounds: [], name: '', index: item.index ?? i }; });
  next.coordinates = 'ratio';
  next.slotOrder = next.slotOrder || 'saved';
  const userCurrent = next.currentIndex >= 0 && wasCurrent && !ours(wasCurrent);
  if (!userCurrent) {
    const pick = indexes[current] ?? indexes[layouts[0]?.name];
    next.currentIndex = pick ?? (next.currentIndex >= 0 && !items[next.currentIndex]?.name ? -1 : next.currentIndex);
  }
  return { stored: next, indexes };
}

/** One-layout form, kept for callers that write a single plan. */
export function withGridRollLayout(stored, { rects, work, name = GRIDROLL_LAYOUT_NAME, activate = true }) {
  const result = withGridRollLayouts(stored, { layouts: [{ name, rects }], work, current: activate ? name : null });
  const index = result.indexes[name];
  if (index === undefined) return null;
  if (!activate) result.stored.currentIndex = stored?.currentIndex ?? -1;
  return { stored: result.stored, index };
}

const writeJson = (file, value) => {
  const temporary = `${file}.gridroll-${process.pid}`;
  fs.writeFileSync(temporary, JSON.stringify(value, null, 4));
  fs.renameSync(temporary, file);
};
const backupOnce = (file, text) => { const backup = `${file}.gridroll-backup`; if (!fs.existsSync(backup)) fs.writeFileSync(backup, text); return backup; };

/**
 * Write the GridRoll layout into GG's file, keeping a one-time backup of the
 * file as GG left it. Returns { index, backup } or null when no slot is free.
 */
export function writeGridRollLayout(file, options) {
  const text = fs.readFileSync(file, 'utf8');
  const result = withGridRollLayout(JSON.parse(text), options);
  if (!result) return null;
  const backup = backupOnce(file, text);
  writeJson(file, result.stored);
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
  backupOnce(file, text);
  writeJson(file, stored);
  return true;
}

/** True while any GG client (GGnet) runs; GG then owns the layout file. */
export function ggRunning() {
  try { execFileSync('/usr/bin/pgrep', ['-x', 'GGnet'], { stdio: 'ignore' }); return true; }
  catch (error) { return error?.status === 1 ? false : true; }
}

/** GG's order of a screen: left to right, then top to bottom (compareScreenOrder). */
export function ggScreenOrder(displays, target) {
  const sorted = [...displays].sort((a, b) => a.x - b.x || a.y - b.y);
  const index = sorted.findIndex((d) => d.x === target.x && d.y === target.y && d.width === target.width && d.height === target.height);
  return Math.max(0, index);
}

/**
 * Keep GridRoll's layouts in each GG layout file current for this work area
 * and make the layout for `count` tables the one GG starts with. Does nothing
 * while GG runs. Returns what it wrote, for the log.
 */
export function syncGgCustomLayout({ work, screenBounds = null, screen = 0, count = 4, files = ggCustomLayoutFiles(), running = ggRunning } = {}) {
  if (!files.length || running()) return [];
  const layouts = gridRollLayouts(work);
  if (!layouts.length) return [];
  const current = tableBracket(Math.max(1, Math.min(GG_LAYOUT_COUNTS.at(-1), count)))?.name;
  const written = [];
  for (const file of files) {
    try {
      const text = fs.readFileSync(file, 'utf8');
      const stored = JSON.parse(text);
      const next = withGridRollLayouts(stored, { layouts, work, screen, current });
      if (!Object.keys(next.indexes).length) continue;
      const bounds = path.join(path.dirname(file), '.windowBounds');
      const changed = JSON.stringify(next.stored) !== JSON.stringify(stored);
      // GridRoll sets GG's Custom Layout mode when it (re)writes the layouts,
      // and once for each screen (resolution) GG lists, remembered next to
      // GG's file. If the user later picks Tile or Cascade in GG for a screen
      // GridRoll already set, that choice stays until the layouts change.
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
      let backup = `${file}.gridroll-backup`;
      if (changed) { backup = backupOnce(file, text); writeJson(file, next.stored); }
      const customMode = needsMode ? setGgCustomLayoutMode(bounds, screenBounds) : false;
      if (customMode && !done.includes(key)) fs.writeFileSync(marker, JSON.stringify([...done, key]));
      written.push({ file, indexes: next.indexes, current: next.stored.currentIndex, backup, customMode, changed,
        layouts: layouts.map((l) => `${l.name}: ${l.rects[0].width}×${l.rects[0].height}`) });
    } catch (error) { written.push({ file, error: String(error?.message || error) }); }
  }
  return written;
}

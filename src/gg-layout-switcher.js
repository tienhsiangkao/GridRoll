// macOS: switch GG to the GridRoll layout for the number of open tables.
//
// GG only changes layouts from its own windows: the layout button on a table
// or its layout hotkeys ("My Custom Table 1-4" in GG's hotkey settings,
// Ctrl+Option+1-4 here, one per layout slot). GG ignores keys sent while it
// is in the background, and even in front it acts on a hotkey only for the
// table the pointer has just moved over. So GridRoll waits until GG is in
// front with the pointer at rest, moves the pointer over a GG table (one
// pixel and back when it is already on one, otherwise onto the nearest table
// and back afterwards) and sends the slot's hotkey.
import { tableBracket } from './poker-workspace.js';

const near = (a, b) => Math.abs(a.width - b.width) <= 2 && Math.abs(a.height - b.height) <= 2;

/** GridRoll layouts in GG's file, by slot: [{name, index, width, height}] (pixel sizes on `work`). */
export function storedGridRollLayouts(stored, work) {
  const out = [];
  for (const [i, item] of (stored?.layouts || []).entries()) {
    const name = String(item?.name || ''), first = item?.tableBounds?.[0];
    if (!/^GridRoll \d+$/.test(name) || !first || !(first.fw > 0) || !(first.fh > 0)) continue;
    const index = Number.isInteger(item.index) ? item.index : i;
    out.push({ name, index, width: Math.round(first.fw * work.width), height: Math.round(first.fh * work.height) });
  }
  return out;
}

/**
 * Only the stored layouts that GridRoll would still make for this screen
 * (`expected`: [{name, rects}]). GG's file is rewritten only while GG is
 * closed, so after a display or resolution change its layouts are for the
 * old screen; switching to them would not give the sizes GridRoll plans for.
 */
export function currentLayouts(layouts, expected) {
  return layouts.filter((l) => {
    const r = expected.find((e) => e.name === l.name)?.rects?.[0];
    return !!r && near(l, r);
  });
}

/**
 * The planner's hint to pick a GridRoll layout in GG, for when GG's layouts
 * are still the previous screen's: picking one would not give the planned
 * size, so the hint becomes reopening GG (GridRoll rewrites them meanwhile).
 */
export function staleLayoutMessage(message) {
  return String(message || '').replace(/pick "GridRoll \d+" from the layout button at the top right of a GG table( so GG sizes them all)?/g,
    "quit and reopen GG so it loads GridRoll's layouts for this screen (GG still has the previous screen's)");
}

/** The layout for `count` open tables, if GG has it: GridRoll 6 for 5 or 6 tables. */
export function wantedLayout(count, layouts) {
  const name = tableBracket(count)?.name;
  return name ? layouts.find((l) => l.name === name) || null : null;
}

/**
 * Decides when to send a layout hotkey. update() runs on every table scan;
 * it returns the layout to switch to now, or null. A switch waits until the
 * table count has been stable for a moment (1.5 s after a table opens, 1 s
 * after one closes), then until
 * ready() says GG is in front with the pointer at rest, and is retried
 * a few times if GG did not resize the tables.
 */
export class GgLayoutSwitcher {
  #target = null;
  constructor({ now = () => performance.now(), upDelayMs = 1500, downDelayMs = 1000, retryMs = 8000, maxAttempts = 3 } = {}) {
    Object.assign(this, { now, upDelayMs, downDelayMs, retryMs, maxAttempts });
  }
  get pending() { return this.#target ? { ...this.#target } : null; }
  /**
   * A switch is coming (tries left): GG is about to place every table itself,
   * so GridRoll should not move tables into the old layout meanwhile.
   */
  get switching() { return !!this.#target && this.#target.attempts < this.maxAttempts; }
  /** Forget the pending switch (switching turned off). */
  clear() { this.#target = null; }
  /** The hotkey was not sent (the user moved the pointer): no attempt used, try at the next rest. */
  skipped() { if (this.#target) { this.#target.attempts = Math.max(0, this.#target.attempts - 1); this.#target.last = -Infinity; } }
  update({ sizes = [], layouts = [], ready = () => false } = {}) {
    const want = sizes.length ? wantedLayout(sizes.length, layouts) : null;
    // Nothing to do: no layout for this count, or every table already has
    // its size (8 and 9 tables share one size, so no switch between them).
    if (!want || sizes.every((s) => near(s, want))) { this.#target = null; return null; }
    const key = `${want.name}:${sizes.length}`, now = this.now();
    if (this.#target?.key !== key) this.#target = { key, name: want.name, since: now, attempts: 0, last: -Infinity };
    const t = this.#target;
    const down = want.width > Math.max(...sizes.map((s) => s.width)) + 2;
    if (now - t.since < (down ? this.downDelayMs : this.upDelayMs)) return null;
    if (t.attempts >= this.maxAttempts || now - t.last < this.retryMs) return null;
    let go = false;
    try { go = ready() === true; } catch {}
    if (!go) return null;
    t.attempts++; t.last = now;
    return { name: want.name, index: want.index, slot: want.index + 1 };
  }
}

const inside = (p, b) => p.x >= b.x && p.x < b.x + b.width && p.y >= b.y && p.y < b.y + b.height;
/** Topmost ordinary window at `p` that is not one of `ownPid`'s (front-to-back `windows`). */
const topAt = (p, windows, ownPid) => windows.find((w) => w.onscreen && w.layer === 0 && w.pid !== ownPid && w.bounds && inside(p, w.bounds));

/**
 * Where to send GG's layout hotkey, or null to wait. GG must be the frontmost
 * app, with the pointer at rest (where it was at the previous check, `last`)
 * and no mouse button or modifier key held. If the pointer is on a GG table
 * the hotkey goes there; otherwise (after closing a table it usually rests
 * where that table was) it goes to the middle of the open table nearest the
 * pointer that no other window covers, and the pointer returns afterwards.
 * Windows of `ownPid` (GridRoll's overlays) are looked through.
 * Returns { x, y, onTable }.
 */
export function ggHotkeyPoint({ pointer, last, frontPid, ggPid, windows, tableIds, ownPid, buttons = false, modifiers = 0 }) {
  if (!pointer || !last || pointer.x !== last.x || pointer.y !== last.y) return null;
  if (buttons || modifiers || frontPid !== ggPid) return null;
  const isTable = (w) => !!w && w.pid === ggPid && tableIds.has(w.id);
  if (isTable(topAt(pointer, windows, ownPid))) return { x: pointer.x, y: pointer.y, onTable: true };
  const middles = windows.filter((w) => isTable(w) && w.onscreen && w.layer === 0 && w.bounds)
    .map((w) => ({ id: w.id, x: Math.round(w.bounds.x + w.bounds.width / 2), y: Math.round(w.bounds.y + w.bounds.height / 2) }))
    .filter((m) => topAt(m, windows, ownPid)?.id === m.id)
    .sort((a, b) => Math.hypot(a.x - pointer.x, a.y - pointer.y) - Math.hypot(b.x - pointer.x, b.y - pointer.y));
  return middles.length ? { x: middles[0].x, y: middles[0].y, onTable: false } : null;
}

const same = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y;

/**
 * Sends GG's hotkey for layout slot 1-4 at `point` (from ggHotkeyPoint). GG
 * picks its target table from pointer moves, so the pointer moves over the
 * table first: one pixel and back when it is already there, otherwise onto
 * the table, then Ctrl+Option+digit, then back where it was. Gives up, and
 * leaves the pointer alone, as soon as the user moves it.
 */
export async function sendGgLayoutHotkey(native, slot, point = null, { sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const digit = { 1: 18, 2: 19, 3: 20, 4: 21 }[slot];
  if (!digit) return false;
  const home = native.pointer();
  if (!home) return false;
  const target = point && !point.onTable ? { x: point.x, y: point.y } : home;
  const nudge = { x: target.x > 0 ? target.x - 1 : target.x + 1, y: target.y };
  const moveTo = async (p, wait = 60) => { native.postPointerMove(p); await sleep(wait); return same(native.pointer(), p); };
  if (!await moveTo(nudge) || !await moveTo(target)) return false;
  const CONTROL = 0x40000, OPTION = 0x80000;
  for (const [code, down, flags] of [[59, true, CONTROL], [58, true, CONTROL | OPTION], [digit, true, CONTROL | OPTION],
    [digit, false, CONTROL | OPTION], [58, false, CONTROL], [59, false, 0]]) {
    native.postKey(code, down, flags);
    await sleep(30);
  }
  if (!same(target, home) && same(native.pointer(), target)) native.postPointerMove(home);
  return true;
}

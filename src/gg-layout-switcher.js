// macOS: switch GG to the GridRoll layout for the number of open tables.
//
// GG only changes layouts from its own windows: the layout button on a table
// or its layout hotkeys ("My Custom Table 1-4" in GG's hotkey settings,
// Ctrl+Option+1-4 here, one per layout slot). GG ignores keys sent while it
// is in the background, and even in front it acts on a hotkey only for the
// table the pointer has just moved over. So GridRoll waits until GG is in
// front with the pointer resting on a GG table, nudges the pointer one pixel
// and back (it ends where it was) and sends the slot's hotkey.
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

/** The layout for `count` open tables, if GG has it: GridRoll 6 for 5 or 6 tables. */
export function wantedLayout(count, layouts) {
  const name = tableBracket(count)?.name;
  return name ? layouts.find((l) => l.name === name) || null : null;
}

/**
 * Decides when to send a layout hotkey. update() runs on every table scan;
 * it returns the layout to switch to now, or null. A switch waits until the
 * table count has been stable for a moment (longer when tables closed, so a
 * table closing and another opening does not shuffle everything), then until
 * ready() says the pointer is resting on a GG table in front, and is retried
 * a few times if GG did not resize the tables.
 */
export class GgLayoutSwitcher {
  #target = null;
  constructor({ now = () => performance.now(), upDelayMs = 2500, downDelayMs = 10000, retryMs = 8000, maxAttempts = 3 } = {}) {
    Object.assign(this, { now, upDelayMs, downDelayMs, retryMs, maxAttempts });
  }
  get pending() { return this.#target ? { ...this.#target } : null; }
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

/**
 * Whether the pointer rests on a GG table in front: GG is the frontmost app,
 * the topmost ordinary window under the pointer is one of `tableIds`, no
 * mouse button or modifier key is held, and the pointer has not moved since
 * `last` (the previous check). Windows of `ownPid` (GridRoll's overlays) are
 * looked through.
 */
export function pointerOnGgTable({ pointer, last, frontPid, ggPid, windows, tableIds, ownPid, buttons = false, modifiers = 0 }) {
  if (!pointer || !last || pointer.x !== last.x || pointer.y !== last.y) return false;
  if (buttons || modifiers || frontPid !== ggPid) return false;
  const under = windows.find((w) => w.onscreen && w.layer === 0 && w.pid !== ownPid && w.bounds &&
    pointer.x >= w.bounds.x && pointer.x < w.bounds.x + w.bounds.width &&
    pointer.y >= w.bounds.y && pointer.y < w.bounds.y + w.bounds.height);
  return !!under && under.pid === ggPid && tableIds.has(under.id);
}

/**
 * Sends GG's hotkey for layout slot 1-4: the pointer moves one pixel and back
 * (GG picks its target table from pointer moves), then Ctrl+Option+digit.
 * Gives up, without moving the pointer back, if the user moved it meanwhile.
 */
export async function sendGgLayoutHotkey(native, slot, { sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const digit = { 1: 18, 2: 19, 3: 20, 4: 21 }[slot];
  if (!digit) return false;
  const at = native.pointer();
  if (!at) return false;
  const nudge = { x: at.x > 0 ? at.x - 1 : at.x + 1, y: at.y };
  native.postPointerMove(nudge);
  await sleep(60);
  const moved = native.pointer();
  if (!moved || moved.x !== nudge.x || moved.y !== nudge.y) return false;
  native.postPointerMove(at);
  await sleep(60);
  const CONTROL = 0x40000, OPTION = 0x80000;
  for (const [code, down, flags] of [[59, true, CONTROL], [58, true, CONTROL | OPTION], [digit, true, CONTROL | OPTION],
    [digit, false, CONTROL | OPTION], [58, false, CONTROL], [59, false, 0]]) {
    native.postKey(code, down, flags);
    await sleep(30);
  }
  return true;
}

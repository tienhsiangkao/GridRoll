// macOS stand-in for node-window-manager's `windowManager`, exposing the same
// Window surface main.js uses on Windows (id, processId, path, getTitle,
// getBounds, setBounds, isVisible, isMinimized, isWindow, getMonitor, ...).
//
// Coordinates are macOS points with a top-left origin, which is also what
// Electron uses for BrowserWindow bounds on macOS, so every monitor reports a
// scale factor of 1 and no physical-pixel conversion happens here.
import path from 'node:path';

const SNAPSHOT_MS = 100, AX_MS = 1000, STATE_MS = 250, MINIMIZE_SETTLE_MS = 2000;

// `titleFromAccessibility(path)` limits Accessibility title reads to the apps
// that need them (poker clients). Every AX read is a round trip to that app,
// and the scan asks for the title of every window on screen.
export function createMacWindowManager(native, { screen = null, now = () => performance.now(), titleFromAccessibility = () => true } = {}) {
  let snapshot = { at: -Infinity, list: [], byId: new Map() };
  const paths = new Map(), axCache = new Map(), lastTitles = new Map(), states = new Map();

  function refresh(maxAge = SNAPSHOT_MS) {
    if (now() - snapshot.at <= maxAge) return snapshot;
    const list = native.windowList();
    snapshot = { at: now(), list, byId: new Map(list.map((info) => [info.id, info])) };
    return snapshot;
  }
  function info(id) {
    const cached = refresh().byId.get(id);
    return cached || null;
  }
  function processPath(pid) {
    if (!paths.has(pid)) {
      let value = '';
      try { value = native.processPath(pid) || ''; } catch {}
      paths.set(pid, value);
      if (paths.size > 512) paths.delete(paths.keys().next().value);
    }
    return paths.get(pid);
  }
  function axWindows(pid, fresh = false) {
    const cached = axCache.get(pid);
    // An empty answer is often a timeout (the first Accessibility call to an
    // app that just started), so it is only trusted briefly.
    if (!fresh && cached && now() - cached.at <= (cached.windows.size ? AX_MS : STATE_MS)) return cached.windows;
    if (cached) for (const ref of cached.windows.values()) native.release(ref);
    let entries = [];
    try { if (native.isTrusted()) entries = native.axWindows(pid); } catch {}
    const windows = new Map();
    for (const { id, ref } of entries) { if (windows.has(id)) native.release(ref); else windows.set(id, ref); }
    axCache.set(pid, { at: now(), windows });
    return windows;
  }
  const axRef = (win) => axWindows(win.processId).get(win.id) || null;
  // For actions (minimize, restore, move): a missing reference is asked for
  // again rather than taken from the cache.
  function actionRef(win) {
    let ref = axRef(win);
    for (let attempt = 0; !ref && attempt < 2; attempt++) ref = axWindows(win.processId, true).get(win.id) || null;
    return ref;
  }
  function cachedState(id, name, read, maxAge = STATE_MS) {
    const k = `${id}:${name}`, hit = states.get(k);
    if (hit && now() - hit.at <= maxAge) return hit.value;
    const value = read();
    states.set(k, { at: now(), value });
    if (states.size > 2048) states.delete(states.keys().next().value);
    return value;
  }
  // After a move or minimize: re-read geometry and state, but not the title,
  // which a move does not change.
  function forget(id) { for (const k of [...states.keys()]) if (k.startsWith(`${id}:`) && k !== `${id}:title`) states.delete(k); snapshot.at = -Infinity; }

  function displays() {
    try { return screen?.getAllDisplays?.() || []; } catch { return []; }
  }
  function primaryId() {
    try { return screen?.getPrimaryDisplay?.()?.id; } catch { return undefined; }
  }
  function monitorOf(display) {
    const primary = display.id === primaryId();
    return {
      id: display.id,
      isPrimary: () => primary,
      isValid: () => true,
      getBounds: () => ({ ...display.bounds }),
      getWorkArea: () => ({ ...display.workArea }),
      getScaleFactor: () => 1
    };
  }
  function monitorFor(bounds) {
    const all = displays();
    if (!all.length) return { id: 0, isPrimary: () => true, isValid: () => true, getBounds: () => ({ ...bounds }), getWorkArea: () => ({ ...bounds }), getScaleFactor: () => 1 };
    let match = null;
    try { match = screen.getDisplayMatching?.(bounds); } catch {}
    return monitorOf(match || all[0]);
  }

  class MacWindow {
    constructor(id, pid) { this.id = id; this.processId = pid; }
    get path() { return processPath(this.processId); }
    getProcessName() { return path.posix.basename(this.path); }
    getClassName() { return ''; }
    getTitle() {
      const current = info(this.id);
      if (current?.name) return current.name;
      let wanted = false;
      try { wanted = titleFromAccessibility(this.path) === true; } catch {}
      if (!wanted) return '';
      // A read can time out while the app is busy (GG redrawing right after
      // a move); main.js treats an empty title as a closed window, so keep
      // the last title seen until a read succeeds again.
      return cachedState(this.id, 'title', () => {
        const ref = axRef(this);
        let title = null;
        try { title = ref ? native.title(ref) : null; } catch {}
        if (title) { lastTitles.set(this.id, title); if (lastTitles.size > 512) lastTitles.delete(lastTitles.keys().next().value); }
        return title || lastTitles.get(this.id) || '';
      }, AX_MS);
    }
    getBounds() {
      const current = info(this.id) || (refresh(0).byId.get(this.id)) || null;
      if (!current) return { x: 0, y: 0, width: 0, height: 0 };
      return { ...current.bounds };
    }
    isWindow() {
      const current = info(this.id) || native.windowInfo(this.id);
      return !!current && current.pid === this.processId;
    }
    isVisible() {
      const current = info(this.id);
      return !!current && current.onscreen && current.alpha > 0;
    }
    isMinimized() {
      const current = info(this.id);
      // The window server keeps reporting a window on screen for most of a
      // second while the minimize animation runs; Accessibility already knows.
      const animating = this.minimizedAt != null && now() - this.minimizedAt < MINIMIZE_SETTLE_MS;
      if (!current || (current.onscreen && !animating)) return false;
      return cachedState(this.id, 'minimized', () => {
        const ref = axRef(this);
        try { return ref ? native.minimized(ref) === true : false; } catch { return false; }
      });
    }
    /** False when the app refuses programmatic resizing (GGPoker on macOS). */
    isResizable() {
      return cachedState(this.id, 'resizable', () => {
        const ref = axRef(this);
        try { return ref ? native.settable(ref, 'AXSize') : false; } catch { return false; }
      }, AX_MS);
    }
    setBounds(rect) {
      const ref = actionRef(this);
      if (!ref) return false;
      const current = this.getBounds();
      const moved = (a, b) => Math.abs(a - b) > 0.5;
      let ok = true;
      if (['width', 'height'].some((k) => Number.isFinite(rect[k]) && moved(rect[k], current[k])) && this.isResizable()) {
        ok = native.setSize(ref, { width: rect.width, height: rect.height }) === 0 && ok;
      }
      if (moved(rect.x, current.x) || moved(rect.y, current.y) || !ok) {
        ok = native.setPosition(ref, { x: rect.x, y: rect.y }) === 0 && ok;
      }
      forget(this.id);
      return ok;
    }
    bringToTop() { const ref = axRef(this); if (ref) native.raise(ref); }
    minimize() {
      const ref = actionRef(this), ok = !!ref && native.setMinimized(ref, true) === 0;
      this.minimizedAt = ok ? now() : null; forget(this.id); return ok;
    }
    restore() { const ref = actionRef(this); const ok = !!ref && native.setMinimized(ref, false) === 0; this.minimizedAt = null; forget(this.id); return ok; }
    getMonitor() { return monitorFor(this.getBounds()); }
  }

  const windows = new Map();
  function windowFor(entry) {
    const k = `${entry.pid}:${entry.id}`;
    if (!windows.has(k)) {
      windows.set(k, new MacWindow(entry.id, entry.pid));
      if (windows.size > 4096) windows.delete(windows.keys().next().value);
    }
    return windows.get(k);
  }

  return {
    /** Normal (layer 0) windows with a real size, front to back like EnumWindows. */
    getWindows() {
      return refresh(0).list
        .filter((entry) => entry.layer === 0 && entry.bounds.width > 1 && entry.bounds.height > 1)
        .map(windowFor);
    },
    getActiveWindow() {
      let id = null;
      try { id = native.focusedWindowId(); } catch {}
      const entry = id ? info(id) : null;
      return entry ? windowFor(entry) : null;
    },
    getMonitors() { return displays().map(monitorOf); },
    requestAccessibility: () => native.isTrusted()
  };
}

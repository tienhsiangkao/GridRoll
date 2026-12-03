// macOS counterpart of windows-workspace-adapter.js, on top of
// macos-window-manager.js. Bounds are points (scale 1), so no conversion.
//
// GGPoker on macOS refuses programmatic resizing (AXSize is read-only), so a
// non-resizable window reports its current size as both minimum and maximum.
// The planners then size cells and utility slots around the real window and
// placement only moves it.
const DEFAULT_TABLE_MINIMUM = { width: 560, height: 415 };

export function createMacWorkspaceAdapter(native) {
  const sizeOf = (win) => { const b = win.getBounds(); return { width: b.width, height: b.height }; };
  // Whether the app still lists the window to Accessibility: closed GG
  // tables drop out, minimized ones stay. null when unknown (an empty
  // answer is often a timeout).
  const listed = (id, pid) => {
    let windows = [];
    try { if (!native.isTrusted()) return null; windows = native.axWindows(pid); } catch { return null; }
    try { return windows.length ? windows.some((w) => w.id === id) : null; }
    finally { for (const w of windows) try { native.release(w.ref); } catch {} }
  };
  return {
    isAlive: (identity) => {
      let info;
      try { info = native.windowInfo(identity.id); } catch { return true; }
      if (!info || info.pid !== identity.pid) return false;
      return info.onscreen || listed(identity.id, identity.pid) !== false;
    },
    isDragging: () => native.mouseButtonDown(),
    minimized: (win) => win.isMinimized(),
    layoutState: (win) => {
      if (!win.isWindow()) return {};
      const minimized = win.isMinimized();
      // Off-screen without being minimized means another Space or a hidden
      // app: the macOS equivalent of a DWM-cloaked window. A closed GG table
      // is off screen too: GG hides it instead of destroying it.
      const offscreen = !minimized && !win.isVisible();
      if (offscreen && listed(win.id, win.processId) === false) return { nativeVisible: false, minimized: false, cloaked: false };
      return { nativeVisible: true, minimized, cloaked: offscreen };
    },
    bounds: (win) => win.getBounds(),
    visible: (win) => win.isVisible() && !win.isMinimized(),
    inspect: (win) => {
      const resizable = win.isResizable();
      if (resizable) return { className: '', resizable, min: { ...DEFAULT_TABLE_MINIMUM }, max: {} };
      const size = sizeOf(win);
      return { className: '', resizable, min: { ...size }, max: { ...size } };
    },
    place: (win, rect, info) => {
      const resizable = info?.resizable ?? win.isResizable();
      const current = win.getBounds();
      const target = resizable ? rect : { x: rect.x, y: rect.y, width: current.width, height: current.height };
      // A fixed-size window larger than its slot would overlap neighbours.
      if (!resizable && (current.width > rect.width + 2 || current.height > rect.height + 2)) return false;
      win.setBounds(target);
      const actual = win.getBounds();
      return Object.keys(target).every((k) => Math.abs(actual[k] - target[k]) <= 2);
    }
  };
}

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
  return {
    isAlive: (identity) => {
      try { const info = native.windowInfo(identity.id); return !!info && info.pid === identity.pid; } catch { return true; }
    },
    isDragging: () => native.mouseButtonDown(),
    minimized: (win) => win.isMinimized(),
    layoutState: (win) => {
      if (!win.isWindow()) return {};
      const minimized = win.isMinimized();
      // Off-screen without being minimized means another Space or a hidden
      // app: the macOS equivalent of a DWM-cloaked window.
      return { nativeVisible: true, minimized, cloaked: !minimized && !win.isVisible() };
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

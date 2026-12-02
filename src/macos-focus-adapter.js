// macOS counterpart of windows-focus-adapter.js: Playing mode minimizes other
// apps' windows and restores exactly those afterwards.
//
// Windows tags each minimized HWND with a window property so a restart can
// still recognise it. macOS has no per-window property store, so the tag lives
// in memory plus the on-disk journal (pid + path + window id), which is enough
// to restore windows after a GridRoll restart while the windows still exist.
const SYSTEM_PROCESSES = new Set(['Dock', 'WindowManager', 'Window Server', 'SystemUIServer', 'Control Center', 'Notification Center', 'loginwindow']);

export function createMacFocusAdapter(windowManager) {
  const tags = new Map();
  return {
    list: () => windowManager.getWindows(),
    inspect: (win) => {
      if (!win.isWindow()) return null;
      const processName = win.getProcessName?.() || '';
      const minimized = win.isMinimized();
      return {
        id: win.id, pid: win.processId, path: String(win.path || '').toLowerCase(), owner: 0,
        visible: win.isVisible() || minimized, minimized, placement: 'minimized',
        protectOwner: false,
        // Titles of non-poker apps are not read on macOS (see
        // macos-window-manager.js), so eligibility is by owning app.
        eligible: !!win.path && /\.app\/Contents\/MacOS\//.test(win.path) && !SYSTEM_PROCESSES.has(processName) && win.isVisible()
      };
    },
    tag: (win, cookie) => { tags.set(win.id, cookie); return true; },
    // After a restart the in-memory tag is gone; the journal entry already
    // matched pid + path + id, which identifies the same live window.
    hasTag: (win, cookie) => !tags.has(win.id) || tags.get(win.id) === cookie,
    untag: (win) => { tags.delete(win.id); },
    // Accessibility accepting the minimize is the success signal; the window
    // server only reports it off screen once the animation ends.
    minimize: (win) => win.minimize(),
    restore: (win, saved) => saved === 'minimized' && win.restore()
  };
}

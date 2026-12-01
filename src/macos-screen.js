// Electron's screen module on macOS already works in points (DIP), which is
// also what the macOS window manager reports. Present every display with a
// scale factor of 1 and make the physical/DIP conversions identities, so the
// shared layout code (written for Windows physical pixels) sees one unit.
// screenToDipRect/dipToScreenRect are Windows/Linux-only in Electron.
const copyRect = (rect) => ({ x: rect.x, y: rect.y, width: rect.width, height: rect.height });
const pointDisplay = (display) => display && ({ ...display, bounds: { ...display.bounds }, workArea: { ...display.workArea }, scaleFactor: 1 });

export function createMacScreen(screen) {
  const overrides = {
    getAllDisplays: () => screen.getAllDisplays().map(pointDisplay),
    getPrimaryDisplay: () => pointDisplay(screen.getPrimaryDisplay()),
    getDisplayMatching: (rect) => pointDisplay(screen.getDisplayMatching(rect)),
    getDisplayNearestPoint: (point) => pointDisplay(screen.getDisplayNearestPoint(point)),
    screenToDipRect: (_window, rect) => copyRect(rect),
    dipToScreenRect: (_window, rect) => copyRect(rect)
  };
  return new Proxy(screen, {
    get(target, property) {
      if (Object.hasOwn(overrides, property)) return overrides[property];
      const value = Reflect.get(target, property);
      return typeof value === 'function' ? value.bind(target) : value;
    }
  });
}

// macOS counterpart of the koffi user32/dwmapi bindings used on Windows.
// Window list and bounds come from the window server (CoreGraphics); titles,
// minimized state and moves go through the Accessibility API, which needs the
// app to be allowed under System Settings > Privacy & Security > Accessibility.
// Everything returned from here is plain JS data; CF objects never escape
// except AX element refs, which callers release with release().
import koffi from 'koffi';

const FRAMEWORKS = '/System/Library/Frameworks';
const UTF8 = 0x08000100;
const kCFNumberSInt64Type = 4, kCFNumberDoubleType = 13;
const kCGWindowListOptionAll = 0, kCGWindowListOptionOnScreenOnly = 1, kCGWindowListOptionIncludingWindow = 8, kCGWindowListExcludeDesktopElements = 16;

/**
 * Only the on-screen query returns windows in true front-to-back order; the
 * "all windows" query does not (live: Finder windows were listed above GG
 * tables that were in front of them, so every table counted as covered and
 * every overlay was hidden). Occlusion needs the real order, and detection
 * still needs off-screen windows (minimized, other Spaces), so those follow.
 */
export function mergeWindowLists(onscreen, all) {
  const seen = new Set(onscreen.map((info) => info.id));
  return [...onscreen, ...all.filter((info) => !seen.has(info.id))];
}
const kAXValueCGPointType = 1, kAXValueCGSizeType = 2;
const kAXErrorSuccess = 0;

let cached = null;
export function createMacNative() {
  if (process.platform !== 'darwin') throw new Error('macOS native window APIs are only available on macOS');
  // koffi type names are global, so bind once per process.
  if (!cached) cached = bind();
  return cached;
}

function bind() {
  const CF = koffi.load(`${FRAMEWORKS}/CoreFoundation.framework/CoreFoundation`);
  const CG = koffi.load(`${FRAMEWORKS}/CoreGraphics.framework/CoreGraphics`);
  const AX = koffi.load(`${FRAMEWORKS}/ApplicationServices.framework/ApplicationServices`);
  const proc = koffi.load('/usr/lib/libproc.dylib');
  const objc = (() => {
    const lib = koffi.load('/usr/lib/libobjc.A.dylib');
    koffi.load(`${FRAMEWORKS}/AppKit.framework/AppKit`);
    const getClass = lib.func('void *objc_getClass(const char *name)');
    const sel = lib.func('void *sel_registerName(const char *name)');
    const send = lib.func('objc_msgSend', 'void *', ['void *', 'void *']);
    const sendInt = lib.func('objc_msgSend', 'int', ['void *', 'void *']);
    let shared = null;
    return { sel, send, sendInt, workspace: () => (shared ||= send(getClass('NSWorkspace'), sel('sharedWorkspace'))) };
  })();
  const CGPoint = koffi.struct('GridRollCGPoint', { x: 'double', y: 'double' });
  const CGSize = koffi.struct('GridRollCGSize', { width: 'double', height: 'double' });
  const CGRect = koffi.struct('GridRollCGRect', { x: 'double', y: 'double', width: 'double', height: 'double' });

  const CFRelease = CF.func('void CFRelease(void *ref)');
  const CFRetain = CF.func('void *CFRetain(void *ref)');
  const CFGetTypeID = CF.func('unsigned long CFGetTypeID(void *ref)');
  const stringType = CF.func('unsigned long CFStringGetTypeID()')();
  const numberType = CF.func('unsigned long CFNumberGetTypeID()')();
  const booleanType = CF.func('unsigned long CFBooleanGetTypeID()')();
  const arrayType = CF.func('unsigned long CFArrayGetTypeID()')();
  const CFArrayGetCount = CF.func('long CFArrayGetCount(void *array)');
  const CFArrayGetValueAtIndex = CF.func('void *CFArrayGetValueAtIndex(void *array, long index)');
  const CFDictionaryGetValue = CF.func('void *CFDictionaryGetValue(void *dict, void *key)');
  const CFStringCreateWithCString = CF.func('void *CFStringCreateWithCString(void *alloc, const char *text, uint32_t encoding)');
  const CFStringGetLength = CF.func('long CFStringGetLength(void *text)');
  const CFStringGetMaximumSizeForEncoding = CF.func('long CFStringGetMaximumSizeForEncoding(long length, uint32_t encoding)');
  const CFStringGetCString = CF.func('bool CFStringGetCString(void *text, void *buffer, long size, uint32_t encoding)');
  const CFNumberGetInt = CF.func('CFNumberGetValue', 'bool', ['void *', 'int', koffi.out(koffi.pointer('int64_t'))]);
  const CFNumberGetDouble = CF.func('CFNumberGetValue', 'bool', ['void *', 'int', koffi.out(koffi.pointer('double'))]);
  const CFBooleanGetValue = CF.func('bool CFBooleanGetValue(void *value)');
  const kCFBooleanTrue = koffi.decode(CF.symbol('kCFBooleanTrue', 'void *'), 'void *');
  const kCFBooleanFalse = koffi.decode(CF.symbol('kCFBooleanFalse', 'void *'), 'void *');

  const CGWindowListCopyWindowInfo = CG.func('void *CGWindowListCopyWindowInfo(uint32_t option, uint32_t relativeToWindow)');
  const CGRectMakeWithDictionaryRepresentation = CG.func('bool CGRectMakeWithDictionaryRepresentation(void *dict, _Out_ GridRollCGRect *rect)');
  const CGEventSourceButtonState = CG.func('bool CGEventSourceButtonState(int stateID, int button)');
  const CGPreflightScreenCaptureAccess = CG.func('bool CGPreflightScreenCaptureAccess()');
  const CGEventSourceCreate = CG.func('void *CGEventSourceCreate(int stateID)');
  const CGEventSourceFlagsState = CG.func('uint64_t CGEventSourceFlagsState(int stateID)');
  const CGEventCreate = CG.func('void *CGEventCreate(void *source)');
  const CGEventGetLocation = CG.func('GridRollCGPoint CGEventGetLocation(void *event)');
  const CGEventCreateMouseEvent = CG.func('void *CGEventCreateMouseEvent(void *source, int type, GridRollCGPoint at, int button)');
  const CGEventCreateKeyboardEvent = CG.func('void *CGEventCreateKeyboardEvent(void *source, uint16_t key, bool down)');
  const CGEventSetFlags = CG.func('void CGEventSetFlags(void *event, uint64_t flags)');
  const CGEventPost = CG.func('void CGEventPost(int tap, void *event)');
  const kCGEventSourceStateHIDSystemState = 1, kCGHIDEventTap = 0, kCGEventMouseMoved = 5;
  let eventSource = null;
  const source = () => (eventSource ||= CGEventSourceCreate(kCGEventSourceStateHIDSystemState));
  const post = (event) => { if (!event) return false; try { CGEventPost(kCGHIDEventTap, event); return true; } finally { CFRelease(event); } };

  const AXIsProcessTrusted = AX.func('bool AXIsProcessTrusted()');
  const AXUIElementCreateApplication = AX.func('void *AXUIElementCreateApplication(int pid)');
  const AXUIElementCreateSystemWide = AX.func('void *AXUIElementCreateSystemWide()');
  const AXUIElementCopyAttributeValue = AX.func('int AXUIElementCopyAttributeValue(void *element, void *attribute, _Out_ void **value)');
  const AXUIElementSetAttributeValue = AX.func('int AXUIElementSetAttributeValue(void *element, void *attribute, void *value)');
  const AXUIElementIsAttributeSettable = AX.func('int AXUIElementIsAttributeSettable(void *element, void *attribute, _Out_ bool *settable)');
  const AXUIElementPerformAction = AX.func('int AXUIElementPerformAction(void *element, void *action)');
  const AXUIElementSetMessagingTimeout = AX.func('int AXUIElementSetMessagingTimeout(void *element, float seconds)');
  const AXUIElementGetWindow = AX.func('int _AXUIElementGetWindow(void *element, _Out_ uint32_t *windowId)');
  const AXValueCreatePoint = AX.func('AXValueCreate', 'void *', ['int', koffi.pointer(CGPoint)]);
  const AXValueCreateSize = AX.func('AXValueCreate', 'void *', ['int', koffi.pointer(CGSize)]);
  const AXValueGetPoint = AX.func('AXValueGetValue', 'bool', ['void *', 'int', koffi.out(koffi.pointer(CGPoint))]);
  const AXValueGetSize = AX.func('AXValueGetValue', 'bool', ['void *', 'int', koffi.out(koffi.pointer(CGSize))]);
  const proc_pidpath = proc.func('int proc_pidpath(int pid, void *buffer, uint32_t size)');

  // CFString keys are created once and kept for the process lifetime.
  const keys = new Map();
  const key = (text) => {
    if (!keys.has(text)) keys.set(text, CFStringCreateWithCString(null, text, UTF8));
    return keys.get(text);
  };
  const isType = (ref, type) => !!ref && CFGetTypeID(ref) === type;
  const toString = (ref) => {
    if (!isType(ref, stringType)) return null;
    const size = CFStringGetMaximumSizeForEncoding(CFStringGetLength(ref), UTF8) + 1;
    const buffer = Buffer.alloc(size);
    if (!CFStringGetCString(ref, buffer, size, UTF8)) return null;
    const end = buffer.indexOf(0);
    return buffer.toString('utf8', 0, end < 0 ? size : end);
  };
  const toInt = (ref) => { if (!isType(ref, numberType)) return null; const out = [0]; return CFNumberGetInt(ref, kCFNumberSInt64Type, out) ? Number(out[0]) : null; };
  const toDouble = (ref) => { if (!isType(ref, numberType)) return null; const out = [0]; return CFNumberGetDouble(ref, kCFNumberDoubleType, out) ? out[0] : null; };
  const toBool = (ref) => (isType(ref, booleanType) ? CFBooleanGetValue(ref) : isType(ref, numberType) ? toInt(ref) !== 0 : null);

  function readInfo(dict) {
    const get = (name) => CFDictionaryGetValue(dict, key(name));
    const rect = {};
    const boundsRef = get('kCGWindowBounds');
    if (!boundsRef || !CGRectMakeWithDictionaryRepresentation(boundsRef, rect)) return null;
    return {
      id: toInt(get('kCGWindowNumber')),
      pid: toInt(get('kCGWindowOwnerPID')),
      layer: toInt(get('kCGWindowLayer')) ?? 0,
      onscreen: toBool(get('kCGWindowIsOnscreen')) === true,
      alpha: toDouble(get('kCGWindowAlpha')) ?? 1,
      // kCGWindowName is only filled in when Screen Recording is allowed.
      name: toString(get('kCGWindowName')),
      owner: toString(get('kCGWindowOwnerName')) || '',
      bounds: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
    };
  }
  function copyList(option, relativeTo) {
    const list = CGWindowListCopyWindowInfo(option, relativeTo);
    if (!list) return [];
    try {
      const result = [];
      for (let i = 0, n = CFArrayGetCount(list); i < n; i++) {
        const info = readInfo(CFArrayGetValueAtIndex(list, i));
        if (info && Number.isSafeInteger(info.id) && Number.isSafeInteger(info.pid)) result.push(info);
      }
      return result;
    } finally { CFRelease(list); }
  }
  function copyAttribute(element, name) {
    const out = [null];
    const status = AXUIElementCopyAttributeValue(element, key(name), out);
    return status === kAXErrorSuccess ? out[0] : null;
  }
  function withAttribute(element, name, read) {
    const value = copyAttribute(element, name);
    if (!value) return null;
    try { return read(value); } finally { CFRelease(value); }
  }
  const appElements = new Map();
  function appElement(pid) {
    if (!appElements.has(pid)) {
      const element = AXUIElementCreateApplication(pid);
      // A hung client must not stall GridRoll's scan loop.
      AXUIElementSetMessagingTimeout(element, 0.25);
      appElements.set(pid, element);
      if (appElements.size > 128) { const [oldPid, old] = appElements.entries().next().value; appElements.delete(oldPid); CFRelease(old); }
    }
    return appElements.get(pid);
  }
  const windowIdOf = (element) => { const out = [0]; return AXUIElementGetWindow(element, out) === kAXErrorSuccess ? out[0] : null; };

  return {
    platform: 'darwin',
    isTrusted: () => AXIsProcessTrusted(),
    canReadWindowNames: () => CGPreflightScreenCaptureAccess(),
    /** Every layer/state: on-screen windows front to back, then off-screen ones; callers filter. */
    windowList: () => mergeWindowLists(
      copyList(kCGWindowListOptionOnScreenOnly | kCGWindowListExcludeDesktopElements, 0),
      copyList(kCGWindowListOptionAll | kCGWindowListExcludeDesktopElements, 0)),
    // The single-window query skips off-screen windows (minimized, other
    // Space); fall back to the full list so they still count as alive.
    windowInfo: (id) => copyList(kCGWindowListOptionIncludingWindow, id).find((info) => info.id === id) ||
      copyList(kCGWindowListOptionAll | kCGWindowListExcludeDesktopElements, 0).find((info) => info.id === id) || null,
    processPath(pid) {
      const buffer = Buffer.alloc(4096);
      const length = proc_pidpath(pid, buffer, buffer.length);
      return length > 0 ? buffer.toString('utf8', 0, length) : '';
    },
    /** AX windows of one app: [{id, ref}]. Caller owns the refs (release()). */
    axWindows(pid) {
      const array = copyAttribute(appElement(pid), 'AXWindows');
      if (!array) return [];
      try {
        if (!isType(array, arrayType)) return [];
        const result = [];
        for (let i = 0, n = CFArrayGetCount(array); i < n; i++) {
          const element = CFArrayGetValueAtIndex(array, i);
          const id = windowIdOf(element);
          if (id) result.push({ id, ref: CFRetain(element) });
        }
        return result;
      } finally { CFRelease(array); }
    },
    title: (ref) => withAttribute(ref, 'AXTitle', toString),
    minimized: (ref) => withAttribute(ref, 'AXMinimized', toBool),
    position: (ref) => withAttribute(ref, 'AXPosition', (v) => { const p = {}; return AXValueGetPoint(v, kAXValueCGPointType, p) ? { x: p.x, y: p.y } : null; }),
    size: (ref) => withAttribute(ref, 'AXSize', (v) => { const s = {}; return AXValueGetSize(v, kAXValueCGSizeType, s) ? { width: s.width, height: s.height } : null; }),
    settable(ref, name) { const out = [false]; return AXUIElementIsAttributeSettable(ref, key(name), out) === kAXErrorSuccess && out[0] === true; },
    setPosition(ref, point) {
      const value = AXValueCreatePoint(kAXValueCGPointType, { x: point.x, y: point.y });
      try { return AXUIElementSetAttributeValue(ref, key('AXPosition'), value); } finally { CFRelease(value); }
    },
    setSize(ref, size) {
      const value = AXValueCreateSize(kAXValueCGSizeType, { width: size.width, height: size.height });
      try { return AXUIElementSetAttributeValue(ref, key('AXSize'), value); } finally { CFRelease(value); }
    },
    setMinimized: (ref, minimized) => AXUIElementSetAttributeValue(ref, key('AXMinimized'), minimized ? kCFBooleanTrue : kCFBooleanFalse),
    raise: (ref) => AXUIElementPerformAction(ref, key('AXRaise')),
    /** CGWindowID of the focused window of the frontmost app, or null. */
    focusedWindowId() {
      const system = AXUIElementCreateSystemWide();
      try {
        AXUIElementSetMessagingTimeout(system, 0.25);
        const app = copyAttribute(system, 'AXFocusedApplication');
        if (!app) return null;
        try {
          const win = copyAttribute(app, 'AXFocusedWindow');
          if (!win) return null;
          try { return windowIdOf(win); } finally { CFRelease(win); }
        } finally { CFRelease(app); }
      } finally { CFRelease(system); }
    },
    /** Pid of the frontmost app (NSWorkspace; Accessibility answers nothing for some apps), or null. */
    frontmostPid() {
      const app = objc.send(objc.workspace(), objc.sel('frontmostApplication'));
      return app ? objc.sendInt(app, objc.sel('processIdentifier')) : null;
    },
    /** Pointer position in global points (top-left origin, as window bounds). */
    pointer() {
      const event = CGEventCreate(null);
      if (!event) return null;
      try { const p = CGEventGetLocation(event); return { x: Math.round(p.x), y: Math.round(p.y) }; } finally { CFRelease(event); }
    },
    /** Modifier keys held right now (CGEventFlags; 0 when none). */
    modifierFlags: () => Number(BigInt(CGEventSourceFlagsState(kCGEventSourceStateHIDSystemState)) & 0x1f0000n),
    /** Moves the pointer as a real mouse move (GG layout hotkeys need one). */
    postPointerMove: (at) => post(CGEventCreateMouseEvent(source(), kCGEventMouseMoved, { x: at.x, y: at.y }, 0)),
    /** One key down or up with the given modifier flags, as typed. */
    postKey(code, down, flags = 0) {
      const event = CGEventCreateKeyboardEvent(source(), code, down);
      if (event) CGEventSetFlags(event, flags);
      return post(event);
    },
    /** Left or right mouse button currently held (same role as GetAsyncKeyState on Windows). */
    mouseButtonDown: () => CGEventSourceButtonState(0, 0) || CGEventSourceButtonState(0, 1),
    release: (ref) => { if (ref) CFRelease(ref); }
  };

}

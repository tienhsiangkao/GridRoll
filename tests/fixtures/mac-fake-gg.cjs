// A stand-in for the GG client on macOS, run as its own Electron process by
// tests/macos-live-harness.cjs. Like GG on macOS, its windows have title bars,
// can be moved through Accessibility and cannot be resized by other apps
// (resizable:false), while the "user" (the harness) can still resize them.
// Commands arrive as JSON lines on stdin; replies go out as JSON lines.
const { app, BrowserWindow } = require('electron');
const readline = require('readline');

const windows = new Map();
const reply = (message) => process.stdout.write(`${JSON.stringify(message)}\n`);
const windowId = (bw) => Number(/^window:(\d+):/.exec(bw.getMediaSourceId())?.[1] || 0);

async function open({ key, title, bounds, resizable = false }) {
  const bw = new BrowserWindow({ ...bounds, show: false, resizable, minimizable: true, maximizable: false,
    fullscreenable: false, backgroundColor: '#1d2a22', webPreferences: { sandbox: true } });
  // Keep the title we set: GG titles change while the page title does not.
  bw.on('page-title-updated', (event) => event.preventDefault());
  await bw.loadURL(`data:text/html,<body style="margin:0;background:%231d2a22;color:%23ccc;font:14px sans-serif">${encodeURIComponent(key)}</body>`);
  bw.setTitle(title);
  bw.showInactive();
  windows.set(key, bw);
  return { id: windowId(bw), pid: process.pid, bounds: bw.getBounds() };
}

const ops = {
  open,
  setTitle: ({ key, title }) => { windows.get(key).setTitle(title); },
  // The user's own resize: works even though other apps cannot resize.
  setBounds: ({ key, bounds }) => { windows.get(key).setBounds(bounds); return windows.get(key).getBounds(); },
  bounds: ({ key }) => windows.get(key).getBounds(),
  state: ({ key }) => ({ minimized: windows.get(key).isMinimized(), visible: windows.get(key).isVisible() }),
  all: () => Object.fromEntries([...windows].map(([key, bw]) => [key, bw.getBounds()])),
  hide: ({ key }) => { windows.get(key).hide(); },
  show: ({ key }) => { windows.get(key).showInactive(); },
  minimize: ({ key }) => { windows.get(key).minimize(); },
  restore: ({ key }) => { windows.get(key).restore(); windows.get(key).showInactive(); },
  raise: ({ key }) => { windows.get(key).moveTop(); },
  close: ({ key }) => { windows.get(key).destroy(); windows.delete(key); },
  quit: () => { setTimeout(() => app.exit(0), 50); }
};

app.dock?.hide();
app.whenReady().then(() => {
  readline.createInterface({ input: process.stdin }).on('line', async (line) => {
    let request;
    try { request = JSON.parse(line); } catch { return; }
    try { reply({ seq: request.seq, ok: true, result: await ops[request.op](request) }); }
    catch (error) { reply({ seq: request.seq, ok: false, error: String(error?.stack || error) }); }
  });
  reply({ ready: true, pid: process.pid });
});
app.on('window-all-closed', () => {});
process.stdin.on('end', () => app.exit(0));

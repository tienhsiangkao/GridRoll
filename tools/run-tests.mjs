// `npm test` on any OS.
// - Unit tests (node --test) and the Electron UI harnesses run everywhere.
// - The main-process harnesses drive real Win32 windows through
//   node-window-manager and user32/dwmapi (koffi), so they only run on Windows.
import { spawnSync } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npm = isWindows ? 'npm.cmd' : 'npm';

// Windows can only start npm.cmd through a shell; node itself is spawned
// directly so a path with spaces (C:\Program Files\nodejs) needs no quoting.
function run(command, args, { shell = false } = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', shell });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const runScript = (script) => run(npm, ['run', script], { shell: isWindows });

const uiHarnesses = ['test:renderer', 'test:settings', 'test:clock'];
const windowsHarnesses = ['test:startup', 'test:attachment', 'test:automatic', 'test:workspace'];

run(process.execPath, ['--test']);
for (const script of uiHarnesses) runScript(script);

if (!isWindows) {
  console.log(`\nSkipped ${windowsHarnesses.join(', ')}: these start the real main process against live Win32 windows and need Windows.`);
  if (process.platform === 'darwin') console.log('On macOS, `npm run test:mac-live` runs the real main process against live fake GG windows (it puts windows on screen, so it is not part of npm test).');
  process.exit(0);
}
for (const script of windowsHarnesses) runScript(script);

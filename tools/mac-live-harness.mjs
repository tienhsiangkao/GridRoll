// `npm run test:mac-live` (macOS): runs tests/macos-live-harness.cjs in its
// attachment and automatic modes. The harness drives real windows through
// Accessibility, so it is started with `open` as the development Electron app,
// which macOS then treats as the responsible app (allow it once under System
// Settings > Privacy & Security > Accessibility). Started from a terminal it
// would inherit the terminal's permission instead.
//
// Fake GG windows appear on screen for a few minutes; leave the mouse alone
// while it runs. Real GG tables and other apps are never read or moved.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.platform !== 'darwin') { console.log('test:mac-live runs on macOS only.'); process.exit(0); }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const electronApp = path.join(root, 'node_modules', 'electron', 'dist', 'Electron.app');
const harness = path.join(root, 'tests', 'macos-live-harness.cjs');
const modes = process.argv.slice(2).length ? process.argv.slice(2) : ['attachment', 'automatic'];
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'gridroll-mac-live-run-'));
let failed = false;
for (const mode of modes) {
  const log = path.join(out, `${mode}.log`), result = path.join(out, `${mode}.json`);
  console.log(`\n== macOS live harness: ${mode} ==`);
  const run = spawnSync('open', ['-n', '-W', '--stdout', log, '--stderr', log, '-a', electronApp, '--args', harness,
    `--mode=${mode}`, `--app=${root}`, `--result=${result}`], { stdio: 'inherit', timeout: 420000 });
  const text = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '';
  let outcome = null;
  try { outcome = JSON.parse(fs.readFileSync(result, 'utf8')); } catch {}
  for (const line of (outcome?.passes || [])) console.log(`  PASS ${line}`);
  if (!outcome?.ok) {
    failed = true;
    console.log(`  FAIL ${outcome?.error || `no result (open exited ${run.status}${run.error ? `, ${run.error.message}` : ''})`}`);
    console.log(`  log: ${log}\n${text.split('\n').slice(-40).join('\n')}`);
  }
}
console.log(failed ? '\nmacOS live harness FAILED' : '\nmacOS live harness passed');
process.exit(failed ? 1 : 0);

// Cross-platform `npm start`: launch Electron on this project with
// ELECTRON_RUN_AS_NODE cleared (some shells/IDEs export it, which would make
// Electron behave like plain Node and never open a window).
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const electronBinary = createRequire(import.meta.url)('electron');
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electronBinary, ['.', ...process.argv.slice(2)], { stdio: 'inherit', env });
child.on('exit', (code, signal) => process.exit(signal ? 1 : code ?? 1));

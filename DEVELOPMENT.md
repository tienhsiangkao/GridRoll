# Developing GridRoll

GridRoll is an Electron app (main process in `main.js`, entry `bootstrap.js`).
It **runs** only on Windows, but you can **develop** it on Windows or macOS.

## Setup

Requirements:
- Node.js 22 LTS (or newer) and npm
- Git
- macOS only: Xcode Command Line Tools (`xcode-select --install`), needed to
  build the `node-window-manager` native module during `npm ci`

```sh
git clone https://github.com/tienhsiangkao/GridRoll.git GridRoll
cd GridRoll
npm ci
npm test
```

On macOS, clone into a path **without spaces** (e.g. `~/code/GridRoll`, not
anything under `~/Library/Application Support/`). node-gyp's `make` build of
`node-window-manager` splits include paths at spaces and `npm ci` fails with
`clang++: error: no such file or directory: 'Support/...node-addon-api'`.

## Scripts

| Script | What it does | macOS |
| --- | --- | --- |
| `npm test` | Unit tests, UI harnesses, then (Windows only) main-process harnesses | Runs the first two |
| `npm run test:unit` | `node --test`: pure logic (layout planner, RNG state, classifiers, ...) | Yes |
| `npm run test:renderer` / `test:settings` / `test:clock` | Electron UI harnesses for the overlay, settings and clock pages | Yes |
| `npm run test:startup` / `test:attachment` / `test:automatic` / `test:workspace` | Start the real main process against live Win32 windows | No |
| `npm start` | Launch the app | Prints "runs on Windows only" and exits |
| `npm run dist` | Build `release-<version>/GridRoll-<version>.exe` | Build on Windows |

## Platform notes

The Windows-only parts:

| Area | Files |
| --- | --- |
| Win32 calls through `koffi` (user32, dwmapi) | `src/windows-workspace-adapter.js`, `src/windows-focus-adapter.js`, `src/windows-display-state.js`, `src/windows-live-placement.js` |
| Window enumeration and moves | `node-window-manager`, used throughout `main.js` |
| Poker client detection by `.exe` name | `src/window-classifier.js`, `src/poker-workspace.js` |
| Start with Windows (`HKCU\...\Run`) | `main.js` (`setAutoStart`) |
| Physical-pixel / DPI handling | `src/native-window-bounds.js`, `src/table-layout-manager.js` |

`main.js` loads the workspace adapter at startup, so on other platforms
`bootstrap.js` exits with a message instead of launching. The isolated
simulation (`npm start -- --simulate --simulation-dir=<absolute path>`) replaces
the window adapters with fakes and also runs on macOS (see below). A macOS
port would need macOS adapters for those files, plus detection of the macOS
poker clients.

Everything else (layout planner, table ordering, RNG state, stake parsing,
session clock, overlay sizing) is plain JavaScript and is covered by
`npm run test:unit` on any platform.

## Making a release

1. Update `CHANGELOG.md`: move the items under a new `## [X.Y.Z] - YYYY-MM-DD` heading.
2. Bump the version without creating a tag yet:
   `npm version X.Y.Z --no-git-tag-version`
3. Commit: `git commit -am "Release vX.Y.Z"`
4. Tag and push: `git tag -a vX.Y.Z -m "GridRoll X.Y.Z" && git push origin main vX.Y.Z`
5. On Windows: `npm ci && npm test && npm run dist`, then create a GitHub
   Release for `vX.Y.Z` (github.com → Releases → Draft a new release, or
   `gh release create vX.Y.Z release-X.Y.Z/GridRoll-X.Y.Z.exe --notes-from-tag`)
   and attach `release-X.Y.Z/GridRoll-X.Y.Z.exe`.

Use a patch version (`1.3.1`) for fixes, a minor version (`1.4.0`) for new
features, and a major version (`2.0.0`) for changes that break settings or
behaviour.

## First run on a new Mac

Verified on 2026-12-02 on macOS 27 (Apple silicon) with Node 26.14 and npm 11.21:

1. `npm ci` builds `node-window-manager` and installs the macOS `koffi` binary,
   provided the checkout path has no spaces (see Setup). npm 11 prints
   "install scripts not yet covered by allowScripts"; that is only a warning
   and the install scripts still run.
2. `npm run test:unit` passes (315 tests). Tests that build absolute paths now
   do so for the host OS instead of hard-coding `C:/...`; the junction test
   already uses a directory symlink on macOS.
3. `npm run test:renderer`, `test:settings` and `test:clock` pass. Chromium logs
   `task_policy_set ... invalid argument` on macOS; that is harmless.
4. `npm test` ends with the "Skipped test:startup, ..." note.
5. Simulation mode runs on macOS and reports `"status": "passed"` for every
   stage. A couple of `ERR_FAILED (-2)` page-load lines at the very end are
   windows being torn down at exit, not failures.

### If Electron won't start after `npm ci`

With Node 26, Electron's postinstall can stop after extracting the first file:
`node_modules/electron/dist/` contains only `LICENSES.chromium.html`, there is
no `node_modules/electron/path.txt`, and `npx electron --version` fails. The
download itself is fine (it is checksum-verified and cached in
`~/Library/Caches/electron/`). Node 22 LTS may avoid this (not checked on a
Mac yet); otherwise extract the cached zip yourself:

```sh
cd node_modules/electron
rm -rf dist
ditto -x -k ~/Library/Caches/electron/*/electron-v$(node -p "require('./package.json').version")-darwin-arm64.zip dist
printf 'Electron.app/Contents/MacOS/Electron' > path.txt
cd ../.. && npx electron --version
```

`ditto` keeps the symlinks inside `Electron.app`'s frameworks, which plain
`unzip` can break.

## Repository conventions

- Line endings are LF everywhere (`.gitattributes`).
- Build output (`release-*/`, `dist/`) and `node_modules/` are not committed.
- Settings live in `%APPDATA%\poker-rng-overlays\`. The folder name is kept for
  compatibility; don't rename it without a migration.

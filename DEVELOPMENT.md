# Developing GridRoll

GridRoll is an Electron app (main process in `main.js`, entry `bootstrap.js`).
It runs and can be developed on Windows and macOS (Apple silicon).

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
| `npm run test:mac-live` | Start the real main process against live fake GG windows (macOS counterpart of the four above; see below) | macOS only |
| `npm start` | Launch the app | Yes (allow Electron under Accessibility first, see below) |
| `npm run dist` | Build `release-<version>/GridRoll-<version>.exe` | Build on Windows |
| `npm run dist:mac` | Build `release-<version>/GridRoll-<version>-arm64.dmg` | Build on the Mac |
| `npm run mac:signing-setup` | Create the local signing certificate `dist:mac` uses (once per Mac) | macOS only |

## Platform notes

The native window layer is split by `process.platform` in `main.js`. Both sides
present the same window interface (node-window-manager's `Window`: `id`,
`processId`, `path`, `getTitle`, `getBounds`, `setBounds`, `isVisible`, ...) and
the same adapter shapes, so everything above them is shared.

| Area | Windows | macOS |
| --- | --- | --- |
| Native calls through `koffi` | user32, dwmapi: `src/windows-workspace-adapter.js`, `src/windows-focus-adapter.js`, `src/windows-display-state.js`, `src/windows-live-placement.js` | CoreGraphics, Accessibility, libproc: `src/macos-native.js` |
| Window list, titles, moves | `node-window-manager` | `src/macos-window-manager.js` (window server list + Accessibility titles and moves) |
| Layout adapter | `src/windows-workspace-adapter.js` | `src/macos-workspace-adapter.js` |
| Playing mode (minimise other windows) | `src/windows-focus-adapter.js` | `src/macos-focus-adapter.js` |
| Poker client detection | `.exe` names in `src/window-classifier.js`, `src/poker-workspace.js` | bundle executables (`*.app/Contents/MacOS/GGnet`, CoinPoker's Unity game) in the same files |
| Start at login | `HKCU\...\Run` in `main.js` (`setAutoStart`) | login item (`app.setLoginItemSettings`), packaged app only |
| Units | Physical pixels, per-monitor DPI (`src/native-window-bounds.js`) | Points everywhere; `src/macos-screen.js` reports scale 1 so the shared code sees one unit |
| Own overlay windows | `getNativeWindowHandle()` (HWND) | `getMediaSourceId()` (window server id) |

macOS specifics:

- **Accessibility permission** is required for titles, moves and minimized
  state. Without it, tables are still listed but cannot be read or moved. In
  development the permission belongs to `node_modules/electron/dist/Electron.app`;
  for the packaged app, to `GridRoll.app`. macOS only applies a newly granted
  permission after the app restarts.
- **Signing keeps that permission.** `npm run dist:mac` signs with the local
  self-signed certificate "GridRoll Local Signing"; create it once per Mac with
  `npm run mac:signing-setup` (it asks for the login password once to trust it
  for code signing). macOS then identifies GridRoll by app ID + certificate, so
  Accessibility stays allowed across rebuilds and reinstalls. An ad-hoc build
  is identified only by its hash, so every rebuild would need the permission
  again. Without the certificate, `dist:mac` stops with an error about the
  missing identity; run the setup script first.
- **Fixed-size tables.** GGPoker on macOS marks a table's size as read-only to
  other apps (`AXSize` not settable). The adapter reports such a window's
  current size as both minimum and maximum, the planners size cells around it,
  and `TableLayoutManager` (`fixedSize`) moves the table to its slot without
  resizing it or "repairing" its size afterwards.
- **Titles** are read over Accessibility only for poker-client processes; each
  read is a round trip to that app and the scan sees every window on screen.
- **Other Spaces / hidden apps** count as cloaked, like a window on another
  Windows virtual desktop.

`bootstrap.js` exits with a message on any platform other than Windows and
macOS. The isolated simulation (`npm start -- --simulate
--simulation-dir=<absolute path>`) replaces the window adapters with fakes and
runs on both.

Everything else (layout planner, table ordering, RNG state, stake parsing,
session clock, overlay sizing) is plain JavaScript and is covered by
`npm run test:unit` on any platform. The macOS window layer is tested through a
fake native module (`tests/macos-*.test.js`), so those tests run on Windows too.

### macOS live harness (`npm run test:mac-live`)

`tools/mac-live-harness.mjs` runs `tests/macos-live-harness.cjs` twice, as the
macOS counterpart of the Windows main-process harnesses. Each run starts the
real `main.js` with its own settings folder and opens fake GG clients
(`tests/fixtures/mac-fake-gg.cjs`, separate Electron processes whose windows,
like GG's on macOS, cannot be resized by other apps). GridRoll only sees those
windows: real GG tables and other apps are never read or moved.

- `attachment`: overlays appear on a visible table, follow it, hide and come
  back with it, hide under a covering window (the plaque and frame too), the
  plaque's text and colour follow the stake, the hand history window gets no
  overlays, and closing a table removes every overlay.
- `automatic` (the Mac default settings: Automatic, gap 0, Lock layout, shared
  clock, Session focus): four tables go to equal, disjoint slots sorted by
  stake from the top-left and are never resized; tool windows dock only in
  free space and never cover a table; Lock layout snaps windows back; a title
  change moves nothing; tables of different sizes are reported; six tables
  reflow and returning to four gives the same slots; Playing minimizes the
  unrelated window, never a table, and Pause restores it.

It needs Accessibility for the development `Electron.app` (the runner starts it
with `open`, so macOS asks for Electron rather than the terminal). Fake windows
appear on screen for about a minute: leave the mouse alone while it runs. It is
not part of `npm test` because it takes over the screen.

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
6. On the Mac (first time only: `npm run mac:signing-setup`):
   `npm ci && npm test && npm run dist:mac`, then attach
   `release-X.Y.Z/GridRoll-X.Y.Z-arm64.dmg` to the same Release
   (`gh release upload vX.Y.Z release-X.Y.Z/GridRoll-X.Y.Z-arm64.dmg`).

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

### If `npm run dist:mac` fails with "require is not defined in ES module scope"

electron-builder runs helper scripts from `~/Library/Caches/electron-builder/`.
A `package.json` with `"type": "module"` in a parent folder of that cache (for
example `~/package.json`) makes Node load them as ES modules and they crash.
The repo ships `assets/icons/app.icns` so the icon step never needs them; if
another step hits this, move that `package.json` out of the way for the build.

## Repository conventions

- Line endings are LF everywhere (`.gitattributes`).
- Build output (`release-*/`, `dist/`) and `node_modules/` are not committed.
- Settings live in `%APPDATA%\poker-rng-overlays\` on Windows (the folder name
  is kept for compatibility; don't rename it without a migration) and in
  `~/Library/Application Support/GridRoll/` on macOS. On the Mac the prototype
  (Poker RNG) still uses `poker-rng-overlays`, so GridRoll copies its
  `settings.json` in once on first start and never writes to that folder
  (`src/user-data.js`).

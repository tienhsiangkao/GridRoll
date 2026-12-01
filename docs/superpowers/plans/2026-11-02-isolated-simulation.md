# Isolated Packaged Startup Simulation Plan

**Goal:** Exercise the real packaged startup and local overlay renderers without loading native window adapters, querying or changing any real table, registering startup/hotkeys/tray, or using production settings.

**Approved scope:** User said “let's go” to an isolated startup test with separate settings and simulated windows. No live GG test is authorized.

**Architecture:** Add `bootstrap.js` as the package entrypoint. Normal execution imports the existing `main.js`. An explicit, validated `--simulate --simulation-dir=<fresh absolute directory>` route installs a capability-limited runtime before importing that same main. Native factories become lazy normal-mode imports. Simulation uses real hidden/offscreen BrowserWindows with logical visibility and synthetic geometry; no simulated window may be shown on the desktop. Hardware acceleration is disabled. The real IPC/preloads/renderers are exercised, but virtual visibility and z-order are not a live-window test.

## Tasks

1. Test first: CLI validation, settings-path separation, and pure in-memory backend behavior; reject malformed simulation arguments before entering production startup.
2. Implement the guarded runtime and main injection; block native packages and child commands, skip registry/tray/global hotkeys/notifications, block network requests in the test session. Seed fresh settings only under the requested simulation directory.
3. Test startup, six equal table placements, own renderer layout/RNG values, hidden→restored slots, and utility geometry through a built-in runner. Persist a bounded JSON report and auto-exit only the simulation process.
4. Run the complete Node suite, obtain a fresh read-only safety review before execution, build a candidate, verify packaged source/native manifests without executing it, then launch only that candidate with the explicit simulation flags. Inspect the report and unchanged installed EXE/settings hashes. No screenshots or GG operations.

## Review focus

Simulation must never fall through to native mode; no eager Koffi imports; independent profile/lock/cache paths; hidden-only owned windows; startup registry/hotkey/focus/command calls unreachable; assertions use real renderer state and report actual failures; timeout exits only the simulation app.

## Limits

The simulation does not verify actual GG recognition, native positioning, native transparency/z-order, display-driver stability, or the cause of the historical disappearances. A successful run is an isolated startup/renderer/logic result, not authorization for live GG testing.

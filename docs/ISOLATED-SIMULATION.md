# Isolated packaged startup simulation

The package entrypoint is `bootstrap.js`. Without simulation flags it imports the normal `main.js`. An explicit simulation route supplies the same main process with a synthetic window/display/focus backend and real local offscreen renderers.

```
PokerRNG-1.2.0-SixShelf-Candidate.exe --simulate --simulation-dir=<fresh absolute directory> --simulation-timeout-ms=45000
```

This command is for the authorized isolated test, not a live GG test. Use an unused directory outside the production profile. Existing directories, malformed reserved flags, filesystem aliases into the production profile and ambiguous options are rejected before normal startup. Profile creation is exclusive. Result publication uses exclusive creation so a failed duplicate launch cannot overwrite a prior report.

## Boundary

- No `node-window-manager`, Koffi or extract-file-icon package may load; a blocked attempt fails the run.
- JavaScript child commands are disabled. Registry startup changes/queries, tray creation, global shortcut registration, notifications and focus mode are bypassed.
- Test user data, settings, cache/session data and the single-instance lock use the separate profile.
- Hardware acceleration is disabled. Owned windows use offscreen rendering, construction-time focus/topmost flags are off, and show/focus/raise methods cannot display them. An actual show event or visible owned window fails the report.
- The Electron test session blocks HTTP/HTTPS/WebSocket requests before importing normal main code. No screenshots are taken.
- A readiness-dependent continuation is detached from the ESM entry, allowing Electron to finish startup. A bounded watchdog reports failure and exits only the simulation app.

## Checks

The runner verifies six distinct planned table rectangles, the actual fake utility placements, frame-renderer acknowledgements, positive/unclipped centered clock rows and RNG digits inside their cards. RNG values must match authoritative commits accepted by the real main process from each expected local renderer; static HTML is insufficient.

Stages cover initial automatic startup, the real shared-clock Start/Pause IPC path, two hidden tables without survivor moves, all hidden and restored (including a table externally repositioned in the fake backend), virtual 125% reflow without repeated writes, and a seventh fake table that cannot displace the six owners. Clock controls must be enabled, have a no-drag CSS region and be the DOM hit target. The automated click does not validate physical Windows mouse routing or real desktop minimization.

## Interpretation

`report.json` records each completed stage, boundary counters and explicit limitations. A passed report verifies packaged application startup, real local preload/IPC/renderer behavior and logic with synthetic window metadata. It does **not** verify real GG recognition, native window moves, actual display DPI, transparency/z-order, driver stability or the cause of the historical table closures.

Building or running this isolated route does not replace the installed EXE or settings. A separately authorized verified deployment can replace them afterward. Original simulation evidence is stored in the chat's `work/six-shelf-simulation/` folder; the six-stage normal-controls run is in `work/normal-startup-fix/simulation-1/report.json`.

## Initial recorded execution

The final complete Node suite passed 208/208 tests. The first packaged simulation passed startup/rendering and both hide/restore stages, then found a stale destroyed-window reference in simulation-only commit bookkeeping. That failure report was preserved. A regression test reproduced the condition and the recorder was changed to use stored webContents IDs with an isDestroyed check.

The rebuilt portable candidate then passed all five isolated stages and exited with code 0. The report recorded zero native-package attempts/loads, zero child commands, zero actual visible test windows, and zero show events. The executed file hash matches the packaged candidate. Post-run verification confirmed the original installed EXE and production settings hashes were unchanged. No live GG test was performed. Final evidence is in `work/six-shelf-simulation/final-verification.json` and `runs/run-2/report.json`.

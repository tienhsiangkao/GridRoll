# Playing Focus Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Provide one shared-clock Playing/Paused control for truthful active time and reversible distraction minimization.
**Architecture:** SessionComfort owns explicit intent and elapsed time. A separate FocusWindows controller records/restores eligible windows through a Windows adapter and persistent recovery journal. Main wires authenticated clock/settings/tray actions, lifecycle cleanup and native metadata; no game input or capture.
**Tech Stack:** Existing Electron/JavaScript, node-window-manager and Koffi Win32 APIs; no new dependencies.
**Spec:** docs/superpowers/plans/2026-10-31-playing-focus-design.md (approved conversation behavior).

## Global Constraints
- Existing original EXE path and version1.2.0; normal-user launch; build scratch in chat work/.
- No screenshots, gameplay actions, account access, PokerCraft polling or financial meter in this change.
- Default paused; explicit Start/Resume/Pause; automatic stake layout and shared clock stay enabled.
- Minimize once on explicit Start/Resume; restore tracked still-minimized windows only on Pause/quit/recovery.
- Existing user profiles, appearance and minimized/unrelated window state must remain respected.

## Review Focus
- User restores a minimized window during play: leave its new state untouched on Pause.
- Destroyed/reused HWND or different PID: never restore the replacement.
- Journal write or native operation failure: do not strand an unrecorded minimized window.
- Quit/restart during playing: restore safely; start paused and do not minimize anything during deployment.
- Clock button, status text and break cue fit together at current sizes; duplicate Start does not re-minimize windows.

### Task 1: explicit session state
Files: src/session-comfort.js, main.js timer display, tests/comfort-settings.test.js.
- [ ] Add failing tests for default paused, exact start/pause boundaries, visible-but-paused time, resume and reset.
- [ ] Add setPlaying(playing,now), retain active visibility state, count only playing+visible; expose playing/paused status.
- [ ] Run unit tests; retain break/snooze behavior with explicit Playing.

### Task 2: reversible focus windows
Files: src/focus-windows.js, src/windows-focus-adapter.js, tests/focus-windows.test.js.
- [ ] Write failing tests with a fake adapter/journal for eligible/protected windows, duplicate start, manual restore, handle reuse, native/write failures, restart recovery.
- [ ] Implement FocusWindows.enter()/restore() and Win32 adapter snapshot/tag/minimize/restore; protect own/poker/owner chains and system/dialog/tool surfaces.
- [ ] Run targeted tests and native controlled-window integration checks.

### Task 3: controls and lifecycle
Files: clock.html, main.js, settings.html/js, tests/clock-harness.cjs, tests/main-startup-harness.cjs.
- [ ] Add failing control and real-main assertions; wire Start/Resume/Pause on shared clock and tray/settings, report visible status.
- [ ] Wire focus capture only on Playing transition, restore on Pause/quit and startup recovery; default paused. Handle no remaining table windows by pausing/restoring.
- [ ] Run full suite, request fresh review, fix important findings, build and verify packaged lifecycle.
- [ ] Replace original EXE, update instructions, restart paused and verify live overlays plus no desktop minimization.

Execution inline in the established project as explicitly requested across the conversation. No unsolicited git commit or cleanup. Implementation ledger appended here as tasks complete.

Tasks 1–2 complete: explicit Playing intent excludes paused sitting-out time; focus controller/native adapter preserve normal and maximized state, skip pre-minimized/protected windows and owner chains, and restore only matching tagged HWNDs. Recovery entries are persisted before minimizing. Fresh review found modal-owner protection and interrupted-recovery enumeration gaps; both fixed with failing-then-passing tests, plus per-window tag read failure retry. Follow-up review found no important remaining issues.

Task 3 complete: shared clock control, Settings/tray action, one common active timer, paused launch, auto-pause/restore after last table closes, and before-quit recovery. All 107 unit tests and renderer/settings/clock/startup/attachment/automatic Electron suites pass. Controlled real-main fixture checks visible-but-paused zero, Playing time increments, normal/maximized focus minimization, no poker table minimization, duplicate Start stability, manual reopening, pre-minimized protection, restoration, paused time and last-table close restoration.

Final runtime investigation found that unrelated Calibre windows covered all tables and the previous diagnostic file could remain stale before any new frame was needed. Added a fresh startup diagnostic and fixed tray Start to allow covered visible tables: a covering app is precisely what focus mode must minimize. The covered-table tray test was observed failing before the fix and passing afterward; reran full 107-test suite and all Electron checks. Rebuilt; packaged automatic/Playing test passed, and sixteen packaged implementation files match source bytes. Earlier packaged attachment lifecycle also passed; installed native Koffi binary verified.

Deployed final EXE in original release folder, SHA256 4696CF97E053A7EBBA040A48C2911E998B1E1B70F98F72C64A7AE90B700B51FE. Normal-user launch succeeded, main PID41488. Fresh runtime diagnostic: running true, Playing false, Paused true, seconds0, focusWindows0, no focus error. Latest native metadata also verifies six visible RNGs, six stake labels, six visible painted borders, one visible shared clock and zero per-table clocks, with level25 tables left and level10 tables right. No Play action has been triggered against the user's actual desktop; unrelated windows were left under user control. Updated existing release instructions for Playing/Paused, restoration/recovery, and the separate P&L data-source limitations.

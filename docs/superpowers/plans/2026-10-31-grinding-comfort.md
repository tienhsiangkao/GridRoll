# Grinding comfort

Approved scope: live appearance controls with saved four/six-table presets and reset; stake-sorted layout with higher stakes filling the left column first; optional shared clock with an active-table session counter; quiet break cue. Exclude RNG hold.

Constraints: preserve timer-only/no-capture design, current centered clocks and stake palette, frame default 4x, no table moves when saving or starting, normal-permission executable at the existing release path. Existing Pomodoro stays unchanged. Shared-clock position is user draggable and remembered within display work areas. Session counter pauses without visible tables; breaks use active session time and offer ten-minute snooze and a completed-break reset.

1. Add pure normalized appearance/preset and session/break helpers; prove clamps, presets, proportional spacing, pause/snooze/reset and high-stakes-left slot ordering with failing then passing tests.
2. Wire live controls and preview, persisted appearance, stake sorting, shared clock lifecycle, clock status and break actions. Test UI interactions and real main-process lifecycle against controlled windows only.
3. Run full checks and review changes; repair concrete issues. Build offline using installed Electron, validate packaged app and native dependencies.
4. Replace the original executable, refresh its instructions, restart normally, and verify fresh paint acknowledgments and runtime state without touching table positions.

Progress: tasks 1–2 complete. All 94 unit tests and renderer/settings/clock/startup/attachment Electron suites pass. Fresh reviewer found incomplete-grid occupancy; fixed with failing-then-passing 3x3 and 3x2 regressions and reviewed again with no important findings. Real-main tests verify live opacity and RNG geometry, one shared clock replacing four, persisted movement, session pause, restoring per-table clocks, no table movement from preferences, and all four frame paint acknowledgments under delayed renderer loads.

Ruling: keep per-table clock as the default and expose shared mode explicitly in Settings, preserving the user's current arrangement. Appearance four/six presets are manually saved independent looks; recalling them never arranges tables. Quiet break defaults to 60 minutes of visible-table time. Existing Pomodoro is separate.

Ruling: hidden table attachments may expire and be recreated by the existing scanner; tests reacquire the recreated overlay after a long pause. The session pause assertion remains against the real persistent shared clock.

Task 3: complete. Source tests, fresh review and packaged real-main lifecycle passed. Twelve packaged implementation files match source bytes; the native Koffi binary is present. Electron-builder strips build settings from packaged package.json, so privilege configuration was checked in source and actual normal-user launch verified instead.

Task 4: complete. Replaced the existing release-1.2.0/PokerRNG-1.2.0-Timer.exe; source/copy SHA256 A599239597EB13CFA59F0B73952689CD516F9983C77B1B8BE883FD15817ACE82. Restarted normally, new main PID36540. Fresh diagnostics show all six current frames visible and painted (alpha217), and all six table bounds identical to the pre-restart snapshot. Native metadata reports six visible RNGs, clocks, badges and frames. Updated the existing release instructions. No table moves, screenshots, cleanup or unsolicited commit.

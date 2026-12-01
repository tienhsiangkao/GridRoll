# Stable Poker Workspace Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Arrange GG tables and verified supporting windows into a stable main-display workspace without table gaps or distortion.

**Architecture:** A pure physical-coordinate planner chooses full or compact workspace geometry using target display scale and native minimums. A utility manager places recognized native windows once per opening/layout change, preserving later manual movement. Table layout consumes the reserved table area; the shared clock consumes a stable panel slot.

**Tech Stack:** Existing Electron, node-window-manager, Koffi, Node test runner.

**Spec:** docs/superpowers/specs/2026-11-01-poker-workspace-design.md

## Global Constraints
No screenshots, gameplay detection/input, account access, financial extraction or forced GUI scaling. Existing original EXE/version and normal-user launch. Table stakes sort descending left-first. Utility open/close never changes table geometry. Manual clock behavior remains when workspace is disabled. Use controlled native windows for integration tests; no unsolicited commits or worktree relocation in the established user project.

## Review Focus
Mixed DPI native constraints; nickname-only non-note windows; utility recreation and handle reuse; absent utilities and manual movement; insufficient 1080p area for nine tables.

### Task 1: geometry, recognition and zero-gap migration
Files: src/poker-workspace.js, src/automatic-defaults.js, settings.json, tests/poker-workspace.test.js, tests/automatic-defaults.test.js.
- [ ] Write failing tests for 4/6/9 at 4K, zero seams, scale 1/1.5/2, 1080p full-table fallback and impossible nine-table fit, strict note signatures and wrong processes, migration preserving opt-outs/custom profiles.
- [ ] Run RED; implement calculatePokerWorkspace(work,count,{scaleFactor,tableMinimum}), classifyPokerUtility(win,metadata), and the one-time version-four defaults.
- [ ] Run targeted GREEN.

### Task 2: native limits and stable placement
Files: src/windows-workspace-adapter.js, src/workspace-manager.js, tests/workspace-manager.test.js, src/table-layout-manager.js, tests/table-layout-manager.test.js.
- [ ] Write failing tests for once-only placement, manual movement, reopened handles, unknown windows, DPI conversion and reserved table bounds.
- [ ] Implement a bounded/cached GetMinMaxInfo/GetDpiForWindow metadata adapter and utility placements. Normalize native physical coordinates. No click, focus stealing, maximize/minimize, screenshots, or global DPI changes.
- [ ] Extend TableLayoutManager with a layout-work-area callback; null means leave impossible layouts alone. Include changed work areas in automatic reflow detection.
- [ ] Run targeted GREEN.

### Task 3: real main integration and clock/settings
Files: main.js, clock.html, src/session-comfort.js, settings.html/js, tests/main-startup-harness.cjs, tests/clock-harness.cjs.
- [ ] Add failing real-main assertions for workspace utilities and stable tables across their open/close, gap-zero adjacency and clock/break slot stability.
- [ ] Wire scan-time planning, strict native utility recognition, stable clock positioning and a Settings toggle/status. Reserve break height so the clock never jumps when due. Preserve manual placement after an intentional drag during the run.
- [ ] Run full npm test. Obtain a fresh review per executing-plans; fix important findings with RED/GREEN.
- [ ] Build in chat work directory, verify packaged automatic/workspace tests and source bytes, replace original EXE, launch paused and verify actual window geometry and all overlays. Update release instructions.

## Execution ledger
Ruling: continue inline in the established project and original release folder, as repeatedly authorized by the user; do not create a new user-visible checkout or release folder. Latest user request accepts the stable right-side design with explicit zero-gap, notes, scaling and table-count refinements; implement without another approval round.

Task 1 complete: RED/GREEN for proportional 4/6/9 packing, zero default gaps, mixed scales/negative origins, same-physical-screen 200% scaling, 1080p compact/unavailable modes and strict process/class/native notes signatures. Active automatic profile upgrades once to gap/margin zero; custom profiles and subsequent opt-outs remain intact.

Task 2 complete: native metadata adapter checks bounded cached GetMinMaxInfo/GetDpiForWindow, scales limits, refuses invalid target sizes and verifies native geometry after placement. Utility manager places recognized windows once per identity/slot, preserves later manual moves, reassigns reopened windows and ignores unknown/invisible windows. Table manager consumes reserved bounds, keeps impossible layouts unchanged, and plans with its effective applied profile.

Task 3 complete: main scan integration, one stable clock slot with reserved break/error height, legible workspace clock text, Settings toggle/status and fresh workspace diagnostics. Real-main compact and full fixtures verify no table movement on utility open/close, manual movement retention, zero gaps, six/nine native table slots, small-screen unavailable mode, focus restoration and paused launch. Fresh reviewer found three important issues (unapplied profile changes moving tables, valid nickname substrings excluding verified notes, and manual clock loss on mode change); all fixed after observing failing regressions. Bounded follow-up found no further important defects.

All 120 unit tests and every Electron suite passed. Added deterministic first-table attachment waits to the native fixture after a race in equal-stake arrival order; temporary unavailable-mode tables have distinct initial positions so the existing duplicate-window detector does not merge the fixture itself. Packaged full-workspace test passed; 19 packaged source files match byte-for-byte and normal-user build remains configured.

Deployed original EXE with SHA256 E0659054925CA427CD42EBF8D8E289B24A4E6F2ADA35E22510E5877BECA47927. Normal-user restart succeeded, main PID2832. Actual primary display workspace is full mode: table positions (0,0), (0,1047), (1467,0), (1467,1047), each 1467x1047 with zero seams. Four RNGs and four painted visible borders; shared clock is 324x192 at (3445,0). Actual GG notes/profile is 404x582 at (3405,200), challenge is 424x600 at (2942,0). Replayer was closed by the user; its slot is (2942,790), 898x1322 and native recreation is handled automatically. Playing remains false, seconds zero, no focus error or tracked minimized windows. No screenshots/game input were used.

## Subsequent magnetic-utilities refinement
Ruling: latest user request supersedes manual utility overrides. Existing and new native utilities now snap to their assigned regions after 250ms of settled bounds with mouse buttons released. The shared clock uses a 300ms settled move handler and also docks when workspace is reenabled after free placement. Free placement remains available by disabling workspace. No table-area or table-position changes are caused by utility drift.

Border default is 2x, exactly half the prior 4x stroke. A separate one-time thinBorderDefaultsVersion migration halves existing and four/six preset thicknesses, preserving other appearance/settings values. Repeated launches do not halve again. RED/GREEN tests cover both scaling of edge strokes and one-time settings conversion.

Live testing exposed a second real HH format with fixed652/min528 alongside fixed898/min700. The manager now fits each native window to its supported dimensions within the assigned region instead of rejecting narrow formats. A literal x3065,y790,w652,h1322 regression was observed RED then GREEN. Review also identified that compact mode could omit a fit-capable narrow history at150% scaling; a bounded review region now permits native fitting while continuing to reject oversized variants. Its 1920x1040/150% regression was observed RED then GREEN. A workspace-enable clock regression found in review was likewise fixed RED/GREEN.

Final validation: 124 unit tests and all Electron suites passed; packaged full-workspace test passed; 19 packaged sources match byte-for-byte. Original EXE replaced with SHA256 3DC2727E7C986AEEC5682620DEBD4F2A297C5CB193EA98AE247E43DAB8FDE93D. Fresh main PID26776. Actual runtime test moved the already-open replayer, challenge, notes/profile and clock and verified all four snapped back to their fitted regions. All four table positions remained unchanged. Frame thickness persisted as2. Evidence is in the chat work/magnetic-live-verification.json file. No screenshots or gameplay input were used.

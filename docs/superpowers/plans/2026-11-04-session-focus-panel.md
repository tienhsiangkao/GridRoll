# Session focus panel

> Implement inline using planning/TDD/verification and one fresh final review. Work in the original dirty checkout, no commits/worktree moves, backups outside release.

**Goal:** A small persistent notebook of five user-written practice prompts, visible while multitabling, using spare room without moving/shrinking/covering tables or existing tools.

**Design:** Five plain-text lines (max160 characters each), one manually highlighted focus, enabled by default. Blank initial notes; placeholder describes the format only, no generated poker strategy. Inline Edit/Done; save changes locally, show errors and retain drafts on failure. Hide/show through the panel and tray/Settings. No progress/session history, external services, gameplay reading or automatic advice.

Model normalization and atomic persistence are separate from placement. A pure free-rectangle search uses primary work area, reserved table/tool rectangles AND actual visible table/utility bounds. Prefer below the shared clock, then another free utility region. Preferred324x400 DIP, compact280x340; respect DPI. If neither fits, hide the panel and keep notes accessible in Settings. The search never changes the table plan or native utility placement.

A focusable owned Electron window uses showInactive, local isolated preload, dedicated sender-checked notes-only IPC, textContent rendering and CSP. Default visibility follows eligible visible/uncovered poker tables, overlay hide setting, workspace availability and saved enablement. It does not float when tables are absent/minimized/covered. Own handle is excluded from table occlusion/focus-minimization. Only the app's own panel bounds are written. Explicit bounded live-test mode suppresses the new feature so its existing recorded placement contract remains unchanged.

## Review focus
- Notes persist exactly within bounds, reject unexpected values, render as text, and never claim saved on failure.
- Rapid edits, highlight changes and hide/close do not lose the latest completed save or overwrite dirty text with an echo.
- Placement includes actual drifted tables/tools and fails closed for unknown actual geometry; count/DPI changes cannot cause table reflow.
- Owned-window lifecycle, sender authorization and startup absence/covered tables remain correct.
- Keyboard/mouse controls accept native clicks, no focus steal on autoshow, no unsafe renderer permissions or new GG operations.

- [x] RED/GREEN model/persistence and free-space tests across1–12 counts/DPI/origins, blockers, no-fit and unchanged base plans.
- [x] Build owned panel controller, preload, read/edit renderer and guarded main integration; add Settings editor and tray visibility control.
- [x] Hidden actual renderer/IPC tests: five editable lines, save/highlight/hide, failure behavior, fit and injection safety; packaged simulation verifies panel plus zero table writes on notes changes.
- [x] Full Node suite and fresh final review; material fixes RED/GREEN.
- [x] Build/inspect original portable candidate, packaged hidden checks, install original EXE; restart only safely paused-at-zero RNG and verify panel docking/settings preservation. No GG restart, screenshots, native gameplay or live resizing experiments.

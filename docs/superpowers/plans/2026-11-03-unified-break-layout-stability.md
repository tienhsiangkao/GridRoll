# Unified break controls and layout stability implementation plan

> **For agentic workers:** Use superpowers:executing-plans inline; one fresh final review. Track progress in the external task ledger. No commits, worktree moves, or cleanup of existing work.

**Goal:** One break cycle across clock, Settings, and tray, with verified six-table stability and bounded metadata diagnostics.
**Architecture:** SessionComfort remains authoritative. A pure tray builder maps its status to existing actions. A bounded journal observes scan metadata without changing placement decisions. Long synthetic tests exercise the real planners/managers; isolated packaged simulations exercise real renderers and IPC.
**Tech stack:** Existing Electron/JavaScript, Node test runner, electron-builder.
**Spec:** docs/superpowers/specs/2026-11-03-unified-break-layout-stability-design.md

## Global constraints
- Preserve accepted geometry, preferences, native guards, and manual play/break control.
- No live GG manipulation, screenshots, result collection, new dependencies, or session history.
- Keep one installed EXE in the original release folder; backups/evidence outside release.

## Review focus
- Tray resume after a completed or early-ended break must start a fresh work interval without clearing total time.
- Hidden/minimized/cloaked/omitted tables must not shrink the shelf or move survivors.
- Replacement identities must not inherit a foreign process's authority.
- Repeated scans and unchanged fractional DPI must not cause repeated writes.
- Diagnostics must remain bounded, omit titles/content, and never throw into the scanner or imply missing means closed.

### Task 1: Unified controls
- [x] Add failing behavioral tests of tray callbacks against SessionComfort and actual main wiring; run RED.
- [x] Create src/session-tray-menu.js, wire main.js to the existing play/break/reset paths, remove legacy independent timer and auto-transitions.
- [x] Verify custom reminder, due/snooze, early/manual resume, pause/reset, and no auto resume; run GREEN.
- [x] Update docs/SESSION-BREAK-CYCLE.md.

### Task 2: Stability observation and verification
- [x] Add failing journal tests for bounded/detached/sanitized/change-only/missing observations.
- [x] Create src/layout-stability.js and connect scanner observations to frame-status diagnostics without influencing native writes.
- [x] Add two-hour synthetic stability tests using real six-shelf planner, scanner preparation, table and utility managers; cover all review focus conditions.
- [x] Add isolated actual-app stages for minimized/cloaked tables, utility drift/visibility, and metadata reporting.
- [x] Run full Node suite and hidden clock UI checks; fresh final review, fix material findings with RED/GREEN.

### Task 3: Package and install
- [x] Build portable candidate outside release; verify packaged/source bytes and normal-user manifests.
- [x] Run packaged hidden simulation and clock UI checks, confirm production settings unchanged.
- [x] Replace only the original Poker RNG EXE after confirming its session is paused; verify installed bytes and packaged isolated startup. RNG was already stopped, so preserve that state. Leave GG untouched.

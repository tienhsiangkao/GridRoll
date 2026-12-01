# Offline Layout Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline. No live-client work.

**Goal:** Produce an offline-tested equal-table layout optimizer with disjoint utility slots.

**Architecture:** Pure workspace planner searches grid/dock candidates and returns exact table rectangles. The existing table manager consumes those rectangles through an optional callback, so execution cannot silently choose a different grid. Existing non-workspace layouts retain their behavior.

**Tech Stack:** Existing JavaScript, Node test runner, Electron packaging only.

**Spec:** docs/superpowers/specs/2026-11-01-offline-layout-design.md

## Global Constraints

Offline only. No Electron launch or live window enumeration/input. Installed executable and user settings untouched. Same-size tables, 7:5 proportions, target DPI and measured minimums. Utilities never overlap planned tables or each other. Explicit profile constraints are preserved. No unsolicited commits or worktree changes in the established project.

## Review Focus

Invalid dimensions/counts; odd remainder pixels; partially specified profiles; target DPI making a layout impossible; stale assigned bounds after an unavailable layout.

### Task 1: Pure optimized geometry

Files: src/poker-workspace.js, src/table-layout.js, tests/poker-workspace.test.js, tests/table-layout.test.js.

- [x] Observe failing tests for 4/6/9/12 equal rectangles, useful six/twelve grids, disjoint utilities, odd dimensions, explicit profiles, invalid and impossible inputs.
- [x] Implement uniform proportional sizing and search side/bottom utility docks, returning tableRects/grid/dock. Unavailable means null table area/rectangles and no slots.
- [x] Run targeted Node tests and inspect each failure.

### Task 2: Execute the selected geometry

Files: src/table-layout-manager.js, main.js, tests/table-layout-manager.test.js, tests/workspace-manager.test.js, tests/workspace-offline.test.js.

- [x] Observe failing tests proving selected rectangles are actually assigned in stake order, repeated scans/open-close/utility drags do not move tables, and impossible layouts cannot restore stale positions.
- [x] Add getLayoutTargets callback (undefined preserves legacy calculation; null refuses arrangement), validate selected rectangles, and include them in automatic-change detection. Wire the main workspace callback.
- [x] Exercise real planner/managers with in-memory windows for 4/6/9/12. Adapt existing native harness expectations without running it.

### Task 3: Reviewable offline delivery

Files: tools/workspace-preview.mjs, docs/WORKSPACE-OFFLINE.md, package.json.

- [x] Generate a self-contained static preview for 4/6/9/12 with synthetic labels only, using the real planner. No automatic browser launch.
- [x] Run all Node tests, syntax-check changed entrypoints, obtain a fresh code review and fix important findings with RED/GREEN.
- [x] Package a candidate in chat scratch storage, verify packaged source bytes without launching it, record checksum of unchanged installed executable, and document native/visual tests not run.

## Execution ledger

Decision: user's instruction to continue developing authorizes the already selected equal-size/all-tools approach. Their newer no-live-client instruction supersedes earlier permissions for live verification and installation. Tracker cropping is deferred; the full native tracker remains reserved.

Pre-flight: planner tableRects must be passed to TableLayoutManager, rather than recomputed with its old square grid. Exact target signature must be stable across utility-only changes. Native harness expectations must consume the new planner output, but cannot be run under the offline boundary.

Task 1 complete: observed RED for missing selected geometry, overlapping compact fallback and unequal remainder pixels, then GREEN. Added and fixed a separate RED regression for large logical gaps/margins at 200% scaling. Planner now returns exact targets and searches right/bottom dock candidates. Invalid input and insufficient capacity return no placements. Four/six/nine/twelve literal sizes at 3840x2112 are 1467x1047, 985x704, 978x698 and 739x528 respectively.

Task 2 complete: observed RED for the manager recomputing its old six-table grid, ignoring changed exact targets and falling back after an explicitly refused target plan. GREEN after callback integration, validation and stale-lock prevention. Four additional in-memory integration scenarios exercise actual planners/managers, stake order, native utility size constraints, open/close stability and completed-drag return. Native harness updated for exact targets, twelve tables, and strict unavailable fallback; it is deliberately not executed.

Final review: fresh offline_layout_review agent found three important defects. Fixed all in one pass, each with observed RED then GREEN: exact workspace placements and locking now repair one-pixel seam/size errors; missing selected monitors suppress all stale-lock repair on repeated scans; native utility fitting rejects undersized physical slots and consistently reserves ceil(minimum*scale), with fixed-size fractional maxima using the same pixel rounding. Full Node suite: 141/141 pass. No minor findings were deferred. Reviewer declined live native sizing, graphics stability, visual readability, installation behavior and connected number-only tracker functionality; these are explicitly unverified/deferred under the user's offline boundary, not implied by the passing tests.

Task 3 complete: static HTML/SVG/JSON preview generated in chat work/offline-layout-preview, with fabricated content and explicit concept-only financial card. Candidate built successfully in chat work/offline-layout-candidate; 19 packaged implementation files match current source bytes. Normal-user configuration preserved. Candidate SHA256 A5219B2998C69EB7335F0DCD49D00CEF987DC35AA3B60BFF03E0F81E803CEC9E. Original installed executable remains byte-identical, SHA256 3DC2727E7C986AEEC5682620DEBD4F2A297C5CB193EA98AE247E43DAB8FDE93D. No candidate executable, Electron/native harness, browser or GG was launched. User settings were not read or changed during this development turn. No screenshots, native window operations, financial extraction or account connection were used. No commits or workspace relocation were performed.

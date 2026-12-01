# Unified automatic table layouts

> Execute inline with planning, TDD, verification, and one fresh final code review. Preserve the original dirty checkout and installed filename; no commits or worktree moves.

**Goal:** One production automatic planner and topology lifecycle for any fitted count, independent of the prior table count. User explicitly requests 4,5,6,8,9,12 and arbitrary transitions.

**Design:** Reuse the geometry candidate enumerator, native adapter, and existing placement managers. Add an automatic policy to the enumerator: retain candidates within 5% of the largest valid per-table area, prefer fewer empty grid cells, then fewer rows, then larger area and compact bottom/right utility docks. Center the table grid within its available band; center and bottom-anchor a bottom utility shelf. This produces five/six as a coherent 3×2 family instead of choosing a 2×3 layout for a 0.6% area gain. No six-specific branch in the production automatic policy. Exact minima, aspect ratio, no overlap, main-display-only and equal sizing remain hard requirements.

Replace the production six-only reservation session with AutomaticPokerWorkspace: track verified window+PID identities, confirmed minima, stake/order, and three-second stable topology proposals for both additions and removals at all counts. Positively native-hidden or destroyed windows may leave the count; minimized, cloaked, unknown, unmatched-live or absent-but-alive windows retain owners and block topology changes. Whole-desktop hiding preserves state. Startup may initialize immediately once visible GG identities/states/minima are known. All visible mixed-client windows block GG topology changes. New pending windows are not moved before admission. Cache plans so ordinary scans do not recompute the optimizer or write geometry. Utility visibility is never a planner input. Explicit fixed profiles retain their configured shape; unsupported physical fits preserve positions and report unavailable.

**Constraints:** No screenshots/OCR/gameplay/account actions/client restart/native bypass/new dependencies/session history. Use synthetic windows for count-transition tests, actual hidden local renderers for packaged tests. Ordinary existing layout placement remains the only native write path. Preserve settings and the original release filename; backups outside release. Restart only paused-at-zero RNG for installation, otherwise preserve active session.

## Review focus
- Path independence of geometry for all count transitions, not just six→four.
- Unknown/minimized/cloaked/omitted owners never authorize reflow; handle reuse cannot transfer authority.
- Native minimum caches persist through topology changes and failed inspections; impossible fits do not write.
- Stable scans, fractional DPI and utility opening/hiding cause no repeated moves.
- Explicit profiles/mixed clients and bounded isolated live-test mode retain their existing boundaries.

## Tasks
- [x] RED/GREEN geometry tests: 1–12 at multiple DPI/work areas, five/six/7–8 grids, compactness, no overlap, minima, utility visibility independence.
- [x] RED/GREEN AutomaticPokerWorkspace integration tests with real table/utility managers: arbitrary sequences including 4→6→5→8→9→12→4 and reverse, additions/removals, hidden caches, protected states, errors, foreign clients, display changes, constraints, idle scans.
- [x] Route main automatic mode to the new workspace and broaden isolated renderer simulation across counts; keep legacy six-only helpers for compatibility tests but exclude them from production automatic routing.
- [x] Full suite, offline count-layout preview, fresh final review and TDD fixes.
- [x] Build/inspect candidate, packaged hidden UI/simulation, replace original EXE, safely restart only RNG and verify the current layout and unchanged settings.

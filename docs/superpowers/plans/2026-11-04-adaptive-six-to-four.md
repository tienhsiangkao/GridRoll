# Settled six-to-four layout changes

**Goal:** Fix the user's observed four visible tables stuck in a six-slot plan. GG retains their two closed windows as hidden native windows. Adapt the automatic layout after a stable reduced count while protecting minimized/cloaked windows and uncertain enumeration.

**Design:** Keep the accepted six-slot reservations for transient state changes. In the automatic profile only, permit leaving the six-slot session when all visible GG tables are current owners, one to five remain, and each absent owner is confirmed destroyed or positively reported native-hidden, not minimized and not cloaked. Require three continuous seconds with the same visible identities and no scan gap over five seconds. Empty desktops, omitted live handles, read errors, minimized/cloaked owners, replacement/overflow windows and explicit custom profiles do not qualify. On settling, reset reservations and use the existing count-based planner once. Returning to six uses the existing six-table planner. No intent/close-event inference is claimed from metadata alone.

**Scope:** No gameplay operations, client restarts, screenshots, manual GG moves, new dependencies, result tracking, or changes to table geometry algorithms. Work in the original checkout as requested; preserve prior changes/settings and keep evidence outside release.

- [x] Write RED tests reproducing hidden-but-alive and destroyed six-to-four count changes, plus protected states and scan timing.
- [x] Add a pure settling gate to SixShelfWorkspace and read-only visibility state to existing adapters; wire preparePokerLayoutScan to existing generic planner on settlement.
- [x] Verify actual managers resize exactly once, utilities follow the selected plan, and stable scans stop writing. Update old long soak to model temporary hiding shorter than the settlement interval.
- [x] Extend packaged isolated simulation: six-to-four hidden-alive transition and four-to-six return, overlays/geometry verified without native libraries.
- [x] Full Node suite, fresh read-only final review; reproduce/fix material findings RED/GREEN.
- [x] Build/inspect candidate, packaged hidden simulation and clock UI. Replace original EXE only, preserve settings. Restart only RNG if its session is safely paused; otherwise leave the running session untouched and report next-launch update.

**Review focus:** Unknown visibility cannot authorize reflow; live omitted/minimized/cloaked windows retain reservations; stable timers must reject discontinuous scans; hidden foreign/overflow identities cannot affect owners; automatic mode still respects native minimums and repeated-write prevention. Metadata cannot perfectly distinguish deliberate close from a prolonged native hide; this is a settled layout-count policy, never a GG close action.

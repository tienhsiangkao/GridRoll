# Centered six-table shelf candidate — November 2, 2026

The accepted arrangement is integrated and deployed to the original `release-1.2.0/PokerRNG-1.2.0-Timer.exe`. A bounded live test passed for six tables and the complete utility shelf. Normal startup was then verified with all six tables and all native utilities at their approved rectangles. This user's automatic workspace/startup flags are enabled; other preferences and saved custom profiles are preserved.

## Behavior

At the recorded 3840×2112 usable area and 100% scale, six 982×702 tables form a centered 3×2 block. Clock, notes, challenge tracker and the shared 898×700 replay region occupy one centered bottom shelf. Native utility sizes remain intact.

An active six-table session reserves slots by window ID and process ID. Hidden, minimized, cloaked or temporarily omitted owners do not cause survivor expansion. Missing owners are released only when read-only native metadata confirms destruction or process replacement; an explicit rearrange resets the session. A returning table is compared to its reserved target even after all six were absent. Another GG or non-GG table cannot evict those reservations; use explicit rearrange to select a different table count.

Native eligibility uses the existing IsIconic/DWM-aware adapter at the scanner and all table-write boundaries. Overlay similarity no longer transfers active six-slot ownership. Original restore bounds survive transient enumeration omissions and are tied to identity. Actual and requested rectangles are compared before native writes; a pure conversion helper models both node-window-manager flooring operations to avoid fractional-DPI retry loops.

Native minima are cached per reserved owner, retained during omission and removed on confirmed release. Unassigned windows cannot inflate the six owners' minima. Unsupported capacity returns no placements rather than shrinking native tools or switching the approved grid.

Initial high stakes fill the left column first. Active six-slot sessions preserve positions through later title/stake changes; continuous automatic stake reordering is deliberately deferred. Other table-count planners remain available after an explicit reset.

## Verification

- Baseline: 154 Node tests passed.
- Initial integration: 199 Node tests passed; includes the imported reviewed model, per-case feasibility oracle, malformed options, scanner preparation with native adapters simulated, zero-visible return, confirmed destruction/reopening, extra/non-GG windows, reused PIDs, restoration, unavailable displays, and both DPI flooring operations including 175%.
- Current complete Node suite: 235 tests passed. The packaged isolated simulation passes seven stages, including normal Start/Pause, the 50+10 break cycle through renderer/preload/main IPC, and automatic startup placement, using a synthetic native/focus backend. It takes no screenshots and loads no native window modules.
- A separate two-minute known-identity live test passed for the six tables, Notes, Challenge and replayer; the user confirmed appearance. Normal production startup subsequently recognized all six tables, placed the shelf and painted all six frames. A later real mouse failure exposed the shared clock's non-focusable window flag: Windows discarded clicks. The shared clock now permits activation on user click while still appearing with showInactive. A hidden native constructor regression reproduced discarded response4 before the fix and accepted response1 afterward. The installed clock passed the same native check and the user confirmed Start Play works.
- A fresh reviewer found scanner wiring gaps after the initial 187-test run. Those material findings were reproduced and fixed; regression tests and the complete suite verified the fix pass. No second review was commissioned.
- Packaged bytes, startup dependency graph, actual PE execution-level manifests, candidate checksum, and unchanged installed EXE/settings hashes are recorded in the task's `work/six-shelf-integration/verification.json` after packaging.

## Remaining limits

This does not identify or fix the original cause of GG tables disappearing. Current geometry and short startup/live behavior are verified; long-term stability is not established. ID plus PID cannot distinguish logical seat/session reuse within the same GG process. Recorded fixed utility minima must be rechecked for a different native format. The approved shelf refuses insufficient displays, including the recorded 4K work area at 150%/200% scaling; it does not promise every layout at every DPI.

The installed release was replaced in place after package verification; its old EXE and profile backups are outside the release directory. Current mouse-fix installation/checksum/user-confirmation evidence is in `work/clock-native-click-fix/final-verification.json`, startup evidence in `work/normal-startup-fix/`, and bounded test evidence in `work/six-shelf-live-test/live-run-3/report.json`. Normal startup uses no simulation/live-test flags and remains running until the user exits it.

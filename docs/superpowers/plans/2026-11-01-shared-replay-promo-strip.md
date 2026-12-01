# Shared short replay region and promotion-covering stake strip

**Goal:** One compact replay region shared by all replay windows; a wide/thin opaque stake strip replacing the unwanted Daily Leaderboard/Bad Beat promo band; a balanced six-table composition.

**Design:** Latest user clarification supersedes separate visible replay regions. Main uses replayCount1, with explicit sharedRoles=['replay']; other utility roles retain unique stable slots. Do not alter replay z-order or focus. On a sufficiently large display, auto six-table layout prefers3columns x2rows with one native898x700 replay beneath the playing block and clock/notes/challenge in a right flank. This costs under1% table area relative to the previous2x3 model maximum at3840x2112 while avoiding a tall replay. Native size checks and custom grids retain fallback behavior. Replay open/close never changes table geometry.

Stake strip covers the top-left promo band from approximately0.6% table width and3.5% table height (minimum28px below the titlebar). Width28.5% table width, with doubled prior font and a compact1.12em/min28px height. Opaque dark background and existing stake-color outline hide the promo without screenshots or recognition. These relative bounds come from the user's earlier supplied images; no live capture. Shared clock/RNG retain their sizes.

**Constraints:** Source/original executable locations unchanged. No GG restart, screenshots, clipping, financial extraction, gameplay input or experimental helper. Native metadata only for verification; restart only Poker RNG after tests/build/review. User's prior live-test and update authorization persists.

**Review focus:** shared-role capacity and z-order stability; close/reopen and dragging; thin strip font/seat/titlebar bounds; native replay minimums and target DPI; preferred six-table layout must respect custom profiles.

- [x] Observe RED/GREEN for promo-strip geometry, shared replay stacking and preferred six-table native packing.
- [x] Wire main and adjust offline integration/native-harness expectations and static preview.
- [x] Full offline suite, fresh review, packaged source verification.
- [x] Update original app and verify actual short stacked replay bounds, six tables and all overlays, with GG identity unchanged.


## Execution ledger

Latest user requests supersede separate replayers and oversized plaques. Replayers intentionally share one rectangle and preserve normal z-order; other roles retain unique slots. The preferred six-table3x2 composition uses982x702 equal tables, a shared898x700 replay at1024,1412, and the right flank in order clock/notes/challenge. This gives up less than1% of each table's area versus the previous2x3 maximum in exchange for the requested balanced short-review arrangement. Custom profiles and insufficient displays retain validated fallback behavior. Single-replay default slots also use minimum supported height for other counts.

Observed RED/GREEN for wide/thin strip sizing, shared replay capacity, preferred six-table geometry and negative-origin/target-DPI constraints. Full Node suite154/154 passes. Fresh shared_replay_strip_review found no actionable findings;39 focused tests passed. The reviewer declined live/native/rendered coverage and z-order, so actual verification was performed under existing user authorization.

The first live check passed replay stacking, unchanged replay order, tables, tools and painted frames, but detected the actual stake window height64 instead of45. Native metadata showed requested minimum45 and actual maximum/host64; a single normal resize of one OWN stake window remained64, confirming a host-size clamp. No GG window was involved in that probe. Added a RED/GREEN regression distinguishing panelHeight from host height. The final app uses a minimum64 transparent host and an opaque inner panel of the desired45px height, with explicit transparent html/body backgrounds to prevent canvas-background propagation. Own-renderer diagnostics now report the panel rectangle, font and background colors without screenshots or any GG content access. This also avoids repeated attempts to resize an unsupported host below64.

Final build verified20 packaged implementation files and normal-user configuration. Installed original EXE SHA256 C496D3201C6605C034ECEF476E49FC8179EB8DBCE47E480880DC414550A7CAA5. Fresh main PID11836. Live own-renderer metrics confirm six280x45 panels,40px font, opaque rgb(17,24,32) panel and transparent html/body inside64px hosts. Both actual GG replay windows are898x700 at1024,1412 with their original relative order preserved. Six982x702 table rectangles, right-side tools/clock, higher-stakes-left ordering, all visible painted frames, paused session and pairwise non-overlap (except intentional replay stacking) passed. GG process12584 and all saved table identities remained unchanged. No screenshot, GG restart, gameplay input, window clipping, financial extraction, authentication or experimental selection overlay occurred. Evidence: chat work/shared-replay-verification.json. Actual promo artwork coverage is based on previously supplied image proportions; no live GG image was captured.

# Offline workspace candidate

This refinement has not been installed or run against GG. Following the graphics incident, development and verification are restricted to Node tests with in-memory windows. The installed release and user settings are unchanged.

The planner compares equal-size 7:5 table grids with right/bottom utility docks. It reserves the full challenge window (424x600), notes (404x582), replay (898x700 minimum), and session clock (324x192) in logical pixels. It uses the target monitor scale and measured table minimum. Explicit profile rows/columns/gaps/margins are respected. Tools opening or closing do not affect the plan. Impossible layouts return no placements, rather than overlapping tools and tables.

At 3840x2112 usable pixels, 100% scaling:

| Tables | Grid (columns x rows) | Each table |
| --- | --- | --- |
| 4 | 2 x 2 | 1467 x 1047 |
| 6 | 2 x 3 | 985 x 704 |
| 9 | 3 x 3 | 978 x 698 |
| 12 | 3 x 4 | 739 x 528 |

The six-table change fills the available height and makes each table slightly larger. Native utility sizes and equal-size tables still leave unused area; this is not a claim of full pixel utilization. Twelve fits geometrically at this scale, but live readability and native behavior have not been verified. At 1080p or higher scaling, all tables plus all tools may not fit; existing positions are preserved and the app reports unavailable capacity.

The optional exact-target interface ensures TableLayoutManager uses the planner's selected grid, rather than silently recalculating a different one. It validates positive finite contained non-overlapping rectangles. Unavailable plans suppress stale layout locking.

## Offline verification

Run `npm run test:offline` for all Node tests. It does not start Electron or access native windows. `npm test` additionally launches graphical/native harnesses and has deliberately not been run for this candidate. Native harness expectations were updated for future isolated testing, but syntax checks are the only checks performed on those changes.

Generate a fabricated static preview with `node tools/workspace-preview.mjs <output-directory>`. It writes HTML/SVG/JSON without opening a browser. No screenshots, financial data, or GG connection are used. Sample RNG numbers, stake colors and content are illustrative; this is a geometry preview, not a pixel-accurate renderer test.

The number-only win/loss view is a concept only. No tracker region changes, screen capture, OCR, financial extraction, account connection or native scaling bypass is included. A supported, explicitly authorized data source remains unresolved.

The graphics incident root cause remains unresolved. Windows recorded GG and Explorer failures in an AMD driver component, near a selection helper graphics-process failure. Passing these offline tests does not establish graphics stability or GG permission for the application.

## Six-table follow-up

The planner now also compares mixed right/bottom utility groups. The new optional replayMinimum input preserves the conservative 898x700 default; the main app does not pass a smaller format. The previous preview added a conditional 652x528 native replay case with six 1103x788 tables in a 3x2 grid, 25.3% more table area than the default. See SIX-TABLE-PACKING.md for the independent mathematical bound, assumptions and remaining compatibility requirement. This does not automatically select, resize or clip the client's replayer.


## Superseding live six-table update

The authorized live capability check found two full-size898x700 replayers, so the compact-format alternative is not enabled. The current six-table layout reserves two separate full-size replay columns alongside six equal985x704 tables. Notes and challenge sit below replay1; clock sits above replay2. Stable per-window utility ownership prevents same-title replay windows stacking. Stake plaques now have2x font, width and height and sit in the upper promo area. The current static preview shows this actual supported format. See docs/superpowers/plans/2026-11-01-six-live-tools.md for151 passing Node tests, installation and live geometry verification. Earlier sections describe the offline development stage; the updated original EXE has now been installed and started under the user's later live-test authorization. No screenshots or GG restart occurred.


## Current shared-region refinement

The user clarified that all replay windows should stack in one short region. This supersedes the two-column replay update above. Current six-table mode uses a3x2 block of982x702 tables, one shared898x700 replay below, and clock/notes/challenge down the right flank. Replayers keep ordinary z-order and opening/closing them does not move tables. Stake labels are wide/thin opaque strips over the promo band, retaining doubled text. On the current six-table view their painted rectangles are280x45; Windows keeps a64px host with transparent unused space. Own-renderer metrics verify this without screenshots. The original app has been updated and live geometry checked. See docs/superpowers/plans/2026-11-01-shared-replay-promo-strip.md for154 passing offline tests, the host-size regression and live verification limits.

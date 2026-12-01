# Actual six-table tools and larger stake panels

**Goal:** Double stake-label dimensions/font at every table scale and replace the wasteful six-table utility arrangement with non-overlapping positions for both actual 898x700 replayers.

**Design:** At six tables, reserve two replayer slots irrespective of whether they are open. Keep equal proportional tables and high stakes left. Compare generic utility packing with a two-column replay arrangement: one replay above the challenge/notes row; the other below the clock. Maximize table area first, then occupied utility area, subject to native minimums and a 2160 logical maximum replay height. No compact replay assumption. Other table counts retain existing defaults. Stable per-window slot ownership prevents duplicate-role windows stacking or swapping on focus changes. Excess tools are left alone and reported instead of assigned an occupied slot.

**Constraints:** Existing source tree/original release; no unsolicited commits/worktrees. No screenshot, financial extraction, gameplay input, client restart, clipping or helper overlay. Develop with Node tests; build without launching synthetic native harnesses. The user's live-test authorization persists, but verify before changing the running application or arranging windows. Snapshot/rollback existing geometry for live verification. Native measured sizes are already recorded in chat work/six-live-before.json.

**Review focus:** stake label clipping/scaling; two same-title replay windows; opening/closing/reordering with stable ownership; replay maximum height at large displays; no overlap at fractional DPI.

- [x] RED/GREEN doubled stake dimensions and six-table two-replay native packing.
- [x] RED/GREEN distinct stable utility slots and excess-capacity handling.
- [x] Wire six-table reserve in main; update fabricated preview and full offline integration checks.
- [x] Fresh review, build/package verification and controlled live delivery if authorized conditions remain valid.

## Ledger

Decision: user explicitly requested a100% increase to the stake plaque; implement2x font, width and height while retaining scaled anchoring. Six-table layout reserves two full-size replayers, reflecting the live capability check. No extra GG UI will be opened or closed to make the design fit.


Stake labels now double the former rounded font/width/height at every table scale. Their larger box moves into the upper promo band (4.5% height, minimum28px titlebar clearance), retaining clear space above the upper-left seat. Clock and RNG sizes are unchanged. Regression fixtures cover minimum table560x415, six-table978x698 and larger1490x1056, plus scaled proportional anchoring.

Six-table workspace reserves two replay slots independent of tool visibility. At3840x2112/100%, the six tables are985x704 in two columns of three. Replay1 is898x1504 at2036,0; replay2 is898x1912 at2942,200. Clock is above replay2; challenge424x600 and notes404x582 are side by side below replay1. Outer window rectangles occupy95.9% of the work area; this does not measure useful content inside windows. Both replay heights respect their native2160 logical maximum. Generic fallback, negative-origin and fractional-DPI checks pass.

Observed RED then GREEN for missing doubled label sizing, absent second replay reservation, duplicate-role stacking and new-window slot theft. WorkspaceManager reserves existing owners before assigning new tools; same-title replayers retain distinct slots across focus order changes and close/reopen. Excess-capacity tools are left untouched and reported once. Full Node suite151/151 passes. Native synthetic harness expectations updated but deliberately not launched on the live desktop. Fresh six_actual_tools_review found no actionable issues;31 focused tests passed. Reviewer declined rendered appearance, native placement and installation; subsequent live metadata verification addresses placement/installation. Pixel appearance remains uninspected because screenshots are prohibited.

Under the user's explicit live-test authorization, saved original executable/settings and exact six-table/native-utility geometry, verified20 packaged implementation files, stopped only Poker RNG, replaced the original EXE and launched normally with no UAC. Installed SHA2568A1E56914BCBD26795E7F1C9E0237B2FCF8B4B113B9C59AA1A5BF8E46DC21605. Fresh main PID33412; GG process12584 and every saved table identity stayed unchanged. Live check passed table geometry, separate replay slots, six136x66 plaques, notes/challenge/clock positions, descending stakes, pairwise non-overlap, six visible painted frames, paused session and no focus error. A second sample confirmed6 RNGs,6 stakes plaques,6 frames and1 clock visible. Evidence: chat work/six-live-tools-verification.json. No screenshot, clipping, financial extraction, authentication, gameplay input, GG restart or experimental selection overlay was used. Rollback files remain in chat work, not the release folder.

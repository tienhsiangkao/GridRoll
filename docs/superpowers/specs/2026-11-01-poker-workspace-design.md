# Stable single-monitor poker workspace

## Intent
Keep the poker tables and supporting windows on the Windows main display. Preserve spatial stability while grinding: opening, closing or selecting a replayer or notes window must not rearrange or resize the tables. No screenshots, screen recognition, gameplay input or financial-data extraction.

## Approaches
- Growing/shrinking the utility column as tools open: rejected by the user because it would make the table layout jump.
- A stable right-hand utility area with compact content: the user accepts a right column but wants less wasted space. This is the proposed implementation.
- Free-floating tools over the tables: conflicts with keeping tables unobstructed.

## Proposed behavior
- Resolve the main display and its work area at workspace startup. Use display-relative geometry, not the old saved absolute clock coordinates.
- Keep one stable table area and one stable right-hand utility area for the session. Utility visibility never changes their dimensions. Existing automatic table-count and actual-stake changes may still rearrange tables within the table area, keeping higher stakes left and GG table proportions at 7:5.
- On the current 3840x2112 work area, the prototype uses a right-hand area 898 pixels wide and an 8-pixel gap. Four tables are 1463x1045, compared with 1472x1052 without that reservation. Most of the utility area occupies space the proportional four-table grid already leaves unused.
- Fit the tracker and clock beside each other near the top; place the replayer below. Avoid a large empty clock header. Notes can use the remaining upper space beside the tracker once the actual notes window has been identified.
- Keep the clock/session/break controls in the same place, including when a break becomes due. Keep type and controls readable. Opening another utility does not move this panel.
- Move a recognized newly opened GG utility into its assigned slot once, without stealing focus. Do not continuously fight a user dragging or resizing it. Keep manual adjustments for that run. Reopening the same utility uses its slot again.
- Use existing GG windows; do not launch a replayer, open player information, change a challenge, or submit notes automatically. Recognize only verified GG utility windows. Unknown nickname-only windows must not be classified as notes by guesswork.
- The native challenge window is fixed at 424x600. The observed replayer is fixed at 898 pixels wide, with height adjustable from 700 pixels upward. Respect those limits. Other display sizes/scales must be checked against native minimum sizes; do not force an impossible fit or restore the distorted table sizing.
- Preserve the current shared-clock default and explicit Playing/Paused timer behavior. No automatic sit-out detection.

## Number-only tracker
Not part of this implementation commitment. The window exposes no readable profit text and cannot natively shrink. A possible separate experiment is to clip the visible region of the original native window, with explicit user selection and reliable full-window restoration. That would show GG's own live challenge counter, not calculate net session P&L. No screenshot or OCR route is proposed. GG behavior with such clipping has not been tested.

## Validation and delivery
Test that utility open/close events leave table positions and sizes unchanged; stakes and real table-count changes still work within the stable table area; native minimum sizes and mixed display scales are respected; unknown windows are untouched; clock and break controls fit without positional jumps. Use controlled windows for automation tests. Replace the existing original EXE only after checks pass. The current live arrangement is a one-time preview, not yet a new automatic workspace feature.

## Accepted refinements, 2026-11-01
The user requests implementation with the now-open player notes/profile window, four/six/nine-table support, compact use of space, no table gaps, stable utility positions and a scale-aware response on smaller displays. The observed GG notes/profile window is a fixed 404x582 logical-pixel Apollo window. Identify this role by verified GG process/class and fixed native size, never its nickname alone. Set the active automatic profile's table gap and margin to zero in a one-time migration. Preserve old custom profiles and subsequent explicit choices.

Reserve a fixed utility area only when the main display can fit it and the table minimum sizes. Utilities do not change its width when opened or closed. In the full layout the challenge is upper-left, the clock upper-right, notes below the clock, and the replayer below the upper group. Native limits are converted using window DPI and target display scale. On a smaller display keep the full table area and compact utility positions; a large utility may overlap tables when the user opens it, but must never reflow them. If even the tables cannot fit their native minimums, preserve their positions and show a plain status in Settings rather than forcing invalid sizes. No claim that nine nonoverlapping GG tables fit a 1080p screen.

## Superseding refinement: magnetic utilities and thinner frames
The user now explicitly wants existing utilities to return to their assigned regions after being dragged, replacing the earlier manual-position override requirement. Snap back only after bounds settle (250ms for native tools, 300ms for the shared clock) and a drag mouse button is released. Unchanged tools are not repeatedly moved; disabling workspace restores free placement. The tables and workspace geometry remain unchanged by utility movement. Halve the current 4x frame stroke and saved four/six-table presets once, with 2x as the new default; preserve opacity, RNG appearance and subsequent user choices.

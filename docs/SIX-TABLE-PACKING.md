# Six-table packing results

The previous planner restricted tables to a grid with one utility strip. The new planner also enumerates compact utility group arrangements and assigns groups to separate right and bottom regions. Each utility appears exactly once. Equal-size, proportional tables and native minimum sizes remain constraints. A supported smaller replay format must be supplied explicitly; unknown formats retain the conservative 898x700 minimum. Opening or closing a utility does not enter the calculation.

## Result at 3840x2112, 100% scaling

| Replay minimum | Table layout | Each table | Table coverage |
| --- | --- | --- | --- |
| Full 898x700 | 2 columns x 3 rows | 985x704 | 51.3% |
| Previously observed compact 652x528 | 3 columns x 2 rows | 1103x788 | 64.3% |

The compact-format alternative increases each table's area by 25.3%. The poker grid occupies 3309x1576 at the top left; clock, notes and full challenge window occupy the narrow right region; the replayer occupies the bottom region. Every utility remains fully visible and no table is smaller than another. A compact bankroll counter is not required for this result.

Table coverage means six table-window areas divided by usable display area. It is deliberately not inflated by stretching an otherwise empty utility window. Screen area left by native fixed-size tools, integer rounding and table proportions is still unused; this does not claim 100% useful coverage.

## Independent optimization check

A SciPy/HiGHS mixed-integer model places all ten rectangles anywhere on the display; it imposes no rectangular grid or dock restriction. It maximizes common table height h, with table width 1.4h. Each rectangle is inside 3840x2112. For every pair, at least one separation holds: left, right, above, or below. Utility separation is 8 pixels; adjacent poker tables may touch. Symmetry only orders the x coordinates of identical tables. The area upper bound includes all utility minimum areas.

HiGHS returned an optimal solution and matching upper bound of h=704 for the full replay format, and h=788 for the compact format, at zero reported optimality gap. Exact continuous table widths are 985.6 and 1103.2, respectively; the production planner rounds them down to integer pixels. The solver result certifies this numerical model, not GG rendering, client compatibility, visual comfort, or every possible interpretation of screen usefulness.

The reproducible local model is tools/solve-six-packing.py; it requires the already installed NumPy/SciPy only for this optional mathematical check. Supply --output with a report path, and add --compact for the smaller replay format. It independently checks each returned rectangle's containment and pairwise separation before saving the report. It is not a production dependency or a native client test.

Thus a dramatic increase in six-table size requires changing a constraint. The smaller, previously observed replay format is a concrete route; simply rearranging the full-size tools cannot produce the same increase in this model.

## Current delivery boundary

This is offline development. The main application still calls the planner without a smaller replay minimum. Consequently, the larger layout is an explicit offline alternative, not a newly enabled live feature. The current client's available replay format has not been inspected or forced. No screenshots, clipping, account access, native window manipulation or financial extraction are used. The static preview marks the compact-format case as conditional. The installed executable and user settings remain unchanged.

Review noted one low-severity boundary caveat: passing fractional physical screen origins/extents can round a placement outward by up to one pixel. Native Windows work-area bounds are integers; fractional externally supplied geometry is not validated for this preview. Live native compatibility, visual comfort and installed behavior remain unverified.

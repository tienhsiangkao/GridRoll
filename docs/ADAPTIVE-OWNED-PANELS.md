# Adaptive Session Focus and clock

The automatic workspace fits the two app-owned panels into unused primary-display space without modifying the existing table plan or GG utility placements. Both planned slots and actual table/tool bounds are blockers. A manually dragged clock is also reserved while the drag is in progress. Disabled panels reserve no space.

The planner compares side-by-side, stacked and separate-region arrangements. It prefers more readable panel area within caps: Session Focus640×592 and clock520×308 physical pixels. Compact sizes down to280×340 and324×192 remain available. When no safe region exists the affected panel hides; notes remain in Settings. Size selection is deterministic for the current geometry. Physical sizing is converted to Electron coordinates and its content zoom compensates display DPI.

For the current4K100% six-table layout, Focus640×592 sits at39,1512 and clock520×308 at687,1512. The table grid stays1052×752. Five/eight tables can use similarly generous panels; four/nine/twelve retain a compact clock in its upper slot and a larger notebook below GG tools when space permits. Actual drifted or retained windows can reduce the available sizes.

Large notebooks increase their text and control sizes through container styles. Clock content scales together, preserving centered times, session information and clickable controls. Five editable saved prompts, highlight, error/retry, hide/show and click behavior are unchanged. The prior user-approved replayer bottom overflow remains unchanged; neither owned panel extends outside the work area.

Validation:295Node tests, hidden renderer editing/persistence/text/fit checks at compact and large sizes, clock controls/break cases and enlarged viewport. Fresh review's separated-region sizing issue and disabled-clock reservation were reproduced with failing tests and fixed. Packaged and live metadata verification are recorded in the task ledger.

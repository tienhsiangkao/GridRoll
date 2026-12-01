# Offline equal-table workspace refinement

The user wants equal-size, tightly packed poker tables and every supporting tool visible without overlap, on the main display. Counts to exercise are 4, 6, 9 and 12. Higher stakes fill the left column first. Opening or closing a tool must not move tables.

## Chosen approach and constraints

Compare proportional grid arrangements with a right utility dock or bottom utility dock, maximizing each table's area subject to the measured 560x415 logical minimum and 7:5 shape. Use uniform integer dimensions, zero default gaps, explicit profile constraints, and target-display scaling. The user rejected smaller low-stakes tables and tools that require table reflow when opened. Unavailable layouts must leave windows alone rather than produce overlapping slots.

Native utility reservations remain conservative: challenge 424x600, notes 404x582, replay 898x700 minimum, clock 324x192 logical pixels. A wider free right region permits replay beside a stacked utility column; a narrow region uses the existing stacked arrangement. Slots depend on display, applied profile and table count, never which tools are open. Equal-size windows may leave unused pixels because native constraints and aspect ratio take priority.

The requested win/loss-only view remains a mockup. No tracker clipping, financial extraction, screenshots, OCR, account access or connection to GG will be implemented in this refinement. A future display-only financial card needs a separately authorized and verified source.

## Offline boundary after graphics incident

Only edit source and run Node tests with in-memory windows. Do not launch Electron, GG, overlays or native integration harnesses; enumerate or manipulate live windows; alter user settings, drivers or installed executable. A build may be produced in chat scratch storage, without running or installing it. Deliver a static, fabricated preview and explicit verification limits.

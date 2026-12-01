# Tool placement priority

Automatic layouts use the user's priority: player notes, hand replayer, Session Focus, shared clock, bankroll challenge. Table sizes and stake ordering stay unchanged.

On a wide bottom shelf, tools follow that left-to-right sequence. For the4K100% six-table layout the row is notes(461,1512,404,582), replay(873,1512,898,700), focus(1779,1512,640,592), clock(2427,1512,520,308), challenge(2955,1512,424,600). The replayer's approved100-pixel bottom overflow is retained.

On a right dock, notes receive the near-table top position previously assigned to bankroll. The replayer follows below, with the bankroll window in the farther column. The owned panels use safe preferred shelf positions when available, then fall back to the adaptive free-space search if actual windows block those positions.

Manual layouts retain their prior arrangement. Unsupported crowded layouts retain native minimum checks and their existing clock-only fallback. No GG content, files or scrolling are modified.

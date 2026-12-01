# Table layouts

Saved grid profiles retain monitor, rows, columns, gap and margin. Your existing profiles are preserved during upgrades.

## Applying a layout

Enable Table layout, choose a saved profile and target monitor, then click **Arrange tables now** or press **Ctrl+Alt+T**. Saving/renaming/creating/selecting profiles in Settings does not move tables. The tray's profile menu explicitly applies the chosen profile.

## Startup and stopping

- **Arrange on startup** is off by default. Poker RNG leaves existing table positions alone, even if automatic reflow or locking was saved. Turn this on only if the saved grid should be applied at each startup.
- **Restore positions when stopping** is off by default. Disabling the feature or quitting retains current table positions. When on, stopping restores the positions recorded before the first arrangement in that session.
- Existing settings without these two fields migrate to off. Existing profiles and enabled/auto-arrange/lock preferences remain intact.

## While managing tables

After a manual arrangement (or an opted-in startup arrangement):

- **Auto-arrange** reflows when tables open or close. Merely discovering more windows during startup does not trigger reflow before the first arrangement.
- **Keep layout locked** returns managed windows to their assigned slots after manual movement/resizing. With locking off, your manual adjustments stay until the next explicit arrangement or enabled automatic reflow.
- Saving grid edits does not immediately apply them; use Arrange tables now.
- A row or column count of zero chooses automatic sizing. A fixed grid too small for all tables expands its rows.

## Displays

Automatic layout defaults to the Windows main display. The version-three settings upgrade corrects the active automatic profile if an older upgrade copied a secondary monitor ID into it. It saves the semantic `primary` selection rather than a device handle, so restarting or reconnecting displays does not pin the arrangement to the former secondary monitor. Other saved profiles and clock/appearance preferences remain intact.

GG-family tables fit a compact 7:5 grid within the selected work area. They are not stretched to fill arbitrary desktop cell shapes: excess width or height remains outside the windows. This avoids GG's internal dark side/bottom bars on wide displays. Higher stakes still fill the left column first. Four tables on a 3840x2112 work area with an 8-pixel gap use 1472x1052 windows; six-table and smaller-display grids retain the same proportions. Other clients keep their existing grid behavior.

Monitor work areas and window positions are converted consistently across different Windows display scales. A saved but unavailable monitor does not silently move tables to the primary display: choose a connected monitor in Settings and apply again.

This feature arranges window rectangles only. It does not capture screenshots, recognize turns, press poker controls or make gameplay decisions. Real client minimum-window-size limits can prevent an exact grid fit.

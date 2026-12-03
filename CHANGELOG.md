# Changelog

All notable changes to GridRoll are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- macOS: GridRoll writes GG Custom Layouts so GG sizes tables itself:
  GridRoll 4, 6, 8 and 9 (GG keeps four), each with the largest tables that
  keep the notes, hand history and Bankroll Challenge docked on the main
  display (MacBook or 4K, any resolution). Written into free slots while GG
  is closed, with GG's layout mode set once and GG's files backed up first.
  Within a layout tables and tools keep their places as tables open; the
  layout message names the GG layout to pick when the count goes past it.
- macOS: the RNG position is saved only when you drag an RNG number (mouse
  button held). Before, a window move made by macOS itself could be saved as
  the RNG position for every table (it ended up on the table's top edge).
- macOS: GG switches to the layout for the number of open tables by itself:
  GridRoll presses GG's layout hotkey (Ctrl+Option+1-4, set once in GG's
  hotkey settings) when GG is in front with the pointer at rest, after
  moving the pointer over a table (one pixel and back on a table, or onto
  the nearest table and back from elsewhere, such as where a closed table
  was). While a switch is coming GridRoll leaves tables and tools where
  they are, so nothing moves into the old layout first. After a change of
  main display GG keeps the old screen's layouts until it restarts: GridRoll
  then does not switch them and its message says to reopen GG.
- macOS: GG's tools and GridRoll's clock and focus panel stay outside the
  table area of the GG layout in use, including empty grid cells and slots
  still waiting for a table (the 8-table layout is now 3×3 with its last
  cell empty).
- **macOS support (Apple silicon).** GridRoll now runs on macOS with the same
  overlays, stake badges, frames, session tools, layouts and Playing mode as on
  Windows. Tables are found and moved through the Accessibility API, which
  GridRoll asks for on first launch.
- macOS build: `npm run dist:mac` makes `GridRoll-<version>-arm64.dmg`, signed
  with a local "GridRoll Local Signing" certificate (`npm run mac:signing-setup`
  creates it once per Mac) so Accessibility stays allowed across updates.
- macOS client detection: GG clients by their `GGnet` table process (checked
  with GGPoker and GG扑克) and CoinPoker by its Unity game app (not yet tried
  with live CoinPoker tables).
- `npm run test:mac-live`: the macOS counterpart of the Windows main-process
  harnesses. It starts the real app against fake GG windows and checks
  overlays, covering, the Automatic layout, Lock layout, table-count changes
  and Playing mode (see `DEVELOPMENT.md`).
- macOS Automatic workspace: when tables are different sizes (GridRoll cannot
  resize them on macOS), the layout message in Settings says so and gives the
  largest size. Slots use the largest table, so nothing overlaps.

### Changed
- On macOS, GGPoker does not allow other apps to resize its tables, so tables
  keep the size you give them and are moved into the layout. Windows behaviour
  is unchanged: tables are still resized to fit.
- The settings switch reads "Open at login" on macOS (a login item) and
  "Start with Windows" on Windows; the tray menu item follows the same wording.
- macOS keeps settings in `~/Library/Application Support/GridRoll`, separate
  from Poker RNG's `poker-rng-overlays` folder. On first start the prototype's
  `settings.json` is copied in once; the prototype's own file is never
  modified. Windows keeps using `poker-rng-overlays` as before.
- macOS Automatic workspace, tables as large as possible: GridRoll tries each
  arrangement of the tables (the 2×2 grid, three on top and one below, ...)
  and uses the one that docks the most important tools. The layout message
  names the largest table size that still docks GG's notes and hand history
  with room for the clock and focus panel: on a 14" MacBook Pro four tables
  can be 685 px wide (three on top, one below) instead of 575 px (2×2). The
  clock and focus panel shrink, down to 60%, when that is all the room left.
- macOS Automatic workspace: tables keep their own size, packed top-left, and
  the free space goes to GG's notes, hand replay and Bankroll Challenge windows
  (whichever fit, docked in that order), then GridRoll's clock and session
  focus panel. Previously the plan sized cells for resizable tables and left
  no room for any of them. GG's notes window is recognised on macOS by its
  fixed 404×582 size.
- Font stacks that name Segoe UI (Windows-only) now fall back to the macOS
  system font instead of Arial. Windows still uses Segoe UI.

### Fixed
- macOS: closing a GG table now re-plans the layout. GG hides closed tables
  instead of destroying them, and GridRoll waited for them to come back.
- Unit tests that hard-coded `C:/...` paths now build absolute paths for the
  host OS, so `npm test` passes on macOS too. App behaviour is unchanged.
- An "Object has been destroyed" error dialog no longer appears while quitting
  when a stake frame reports in after its window has closed (all platforms).
- macOS: quitting from ⌘Q, the Dock, logout or shutdown no longer gets
  cancelled by GridRoll's overlays, which cannot be closed one by one.
- macOS: overlays are no longer dropped and rebuilt right after tables are
  arranged, when GGPoker is briefly too busy to report a table's title.
- The RNG and clock digits now load the bundled Digital-7 font in packaged
  builds too. The font was only reachable from a source checkout, so packaged
  apps used it only if Digital-7 happened to be installed on the system
  (all platforms).
- macOS: stake plaques and table frames are drawn with square, unclipped
  corners. macOS rounded the corners of GridRoll's frameless overlay windows,
  which cut the plaque's top border and the frame's corners.
- A stake plaque now hides while another window (for example GG's hand
  history window) covers it, like the RNG number and frame already did. It
  used to follow the RNG number and could stay on top of the covering window
  (all platforms).
- macOS: GG tool windows are never docked over a table. When tables at their
  own size leave no room for the hand history window, it stays where you put
  it and the layout message names the table size at which it docks.
- macOS: when more or larger tables take a docked tool's slot, the tool goes
  back to where it was before GridRoll docked it instead of staying over a
  table (unless you have moved it since). Tool windows that macOS briefly
  reports a pixel or two larger after a move still dock; this used to log a
  "No free compatible slot" error and skip a scan.
- macOS: overlays now show on tables that are in front. The window list was
  read in the wrong order, so tables counted as covered (numbers hidden) while
  their stake frames could draw over windows that were actually on top.
- macOS: Playing mode minimizes other apps' windows again and Pause restores
  them. GridRoll treated a window as not minimized while macOS was still
  animating it, and an app's first, slow Accessibility answer was taken as
  "no windows" for a second; both dropped the window from the restore list.

### Documentation
- `DEVELOPMENT.md`: results of the first run on a Mac, plus two macOS setup
  pitfalls (checkout path with spaces, Electron extract on Node 26).

## [1.3.0] - 2026-12-01

### Changed
- Renamed the app from ShotaTakagi to **GridRoll**: window titles, tray,
  settings window and the portable executable (`GridRoll-<version>.exe`).
- Start with Windows now writes a `GridRoll` entry and removes the old
  `ShotaTakagi` and `PokerRNG` entries. Settings are kept.
- Build output goes to `release-<version>/`.

### Fixed
- A table whose title briefly shows no blinds keeps its stake slot instead of
  swapping places with other tables and back.
- With Lock layout on, a table you are dragging is restored after you release
  the mouse, not snapped back mid-drag.

### Removed
- Unused RNG code left over from turn detection (a throttle that never applied,
  unused trigger options, an auto-roll "off" path the timer can't reach). RNG
  behaviour is unchanged.

### Development
- `npm start` and `npm test` work on Windows and macOS. On macOS, the
  main-process harnesses that need real Win32 windows are skipped.
- Line endings are normalised to LF for every checkout (`.gitattributes`).
- The full test suite passes again. Harness checks were brought up to date with
  the count-independent automatic layout planner, the stake-coloured buy-in
  badge and the renamed "Start playing" tray item. Two timing flakes were fixed
  (a fixed sleep in the session clock check, and a race on the number overlay's
  title).
- Added README, DEVELOPMENT guide and this changelog.

## [1.2.0] - 2026-11-18

### Added
- Adaptive automatic layouts for 1–12 tables with docked slots for notes,
  replay and Bankroll Challenge windows.
- Shared session clock with a 50/10 break cycle, session focus panel and a
  "Start playing" focus mode.
- Stake badges and coloured table frames.

### Changed
- Renamed the app from PokerRNG to ShotaTakagi.
- Improved layout recovery after display changes.

## [1.0.0] - 2025-12-04

### Added
- Per-table RNG overlays, a modular overlay manager and a settings window.

[1.3.0]: https://github.com/tienhsiangkao/GridRoll/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/tienhsiangkao/GridRoll/compare/v1.0.0...v1.2.0
[1.0.0]: https://github.com/tienhsiangkao/GridRoll/releases/tag/v1.0.0

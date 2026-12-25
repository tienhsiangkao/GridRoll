# Changelog

All notable changes to GridRoll are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/).

## [1.3.5] - 2026-12-25 (local preview)

- Give four automatic GG tables the available width next to Player Notes when Challenge and Replay are closed. Restore the full dock when needed.

## [1.3.4] - 2026-12-25 (local preview)

- Anchor automatic table grids to the selected work area’s left edge, including after the last WPT table closes. Keep the six-table utility shelf centered.

## [1.3.3] - 2026-12-25 (local preview)

### Fixed
- Restore the local 1.3.0 delayed seam correction and mixed WPT Global cash
  table recognition, RNG overlay and proportional placement. Keep GG tables
  together in mixed automatic grids. Reserve the replay region only when a
  separate replayer is visible. Keep DPI-aware Notes docking for GG layouts.
- Measure a stable native grid on two pre-write scans, rather than trusting
  readback immediately after MoveWindow. This allows delayed client layout
  corrections to be observed without another recovery write masking them.
  Defer recovery while a coherent sample is settling and stop calibration
  after a bounded startup/reflow period. Record the calibration state in the
  local diagnostic file for real-client verification.

## [1.3.2] - 2026-12-25 (local preview)

### Fixed
- Calibrate the automatic table aspect ratio once per display when a freshly
  applied uniform grid consistently reads back a smaller native size. This
  targets the reported 21-physical-pixel seam at 4K/150%, without using
  negative gaps, sacrificing fixed utility reservations, or repeatedly moving
  settled tables. Native GG appearance still needs live validation.

## [1.3.1] - 2026-12-25

### Fixed
- Reserve DPI-scaled physical minimums for native GG Player Notes, Bankroll
  Challenge and replay windows in automatic layouts. Previously these slots
  remained at 100% size and could be rejected at higher Windows scales.
- Prefer a valid Notes/clock shelf when all native tools cannot fit; leave
  unsupported tools undocked instead of overlapping or undersizing tables.
- Do not interrupt a drag when a utility is newly opened or its DPI/layout
  target changes.
- Add automatic-layout regression tests across 100%, 125%, 150%, 175% and
  200%, including Notes docking, dragging, reopening and monitor changes.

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


[1.3.1]: https://github.com/tienhsiangkao/GridRoll/compare/v1.3.0...v1.3.1

# GridRoll

GridRoll is a Windows and macOS desktop companion for multi-tabling online poker. It puts a
small random-number overlay on every table, arranges tables in a tidy grid with
docked slots for the poker client's utility windows, and keeps a session clock
with break reminders.

GridRoll only reads window titles, positions and sizes. It does not read cards,
hand histories or game state, and it never clicks or acts at the table.

> Poker sites have their own rules on third-party software. Check your site's
> policy before using GridRoll.

## Features

- **Per-table RNG.** A 00–99 number on each table, drawn with the operating
  system's secure random source (`crypto.randomInt`). Every draw is independent
  and repeats are allowed. It re-rolls on a timer (1–60 s) or when you click it.
- **Automatic table layout.** Tables go into an equal-size grid on the main
  display (1–12 tables), ordered by stake (highest on the left). Notes, hand
  replay and Bankroll Challenge windows are docked in their own slots. You can
  also use layout profiles, lock the layout or arrange manually.
- **Stake badges and frames.** Blinds are read from the table title and shown as
  a coloured badge and a thin frame around each table.
- **Session tools.** A session clock that counts playing time, a 50/10
  break cycle, a session focus panel, and a "Start playing" mode that minimises
  unrelated windows and restores them when you pause.

Supported clients: the GGPoker family (GGPoker, GGnet, GGPCOM, Natural8) and
CoinPoker, on Windows and macOS.

On macOS, GGPoker does not let other apps resize its tables, so GridRoll moves
tables into the layout at the size you give them (drag a table's corner to
resize it). Tables are packed into the top-left of the screen in whichever
arrangement leaves the most room (four tables, for example, as a 2×2 grid or
as three on top and one below), and the space left over goes to GG's notes,
hand replay and Bankroll Challenge windows, then GridRoll's clock and session
focus panel, which shrink if needed. Tool windows never cover a table: if the
hand history window has no room, it stays where you put it. The layout
message in Settings names the largest table size that keeps the notes and
hand history docked (685×496 for four tables on a 14" MacBook Pro screen).

macOS does not let other apps resize GG tables, but GG sizes them itself from
its Custom Layouts. While GG is closed, GridRoll keeps a layout named
**GridRoll** in GG's first free Custom Layout slot (never one of yours) with
the largest four tables that leave the notes and hand history docked, and
makes it GG's current layout, with GG's layout mode set to it, so tables GG
opens next go straight into its slots. Tables already open move when you pick
"GridRoll" from the layout button (top right of a table). If you later pick
Tile or Cascade there, GridRoll leaves that choice alone. After a resolution
change GridRoll redoes the layout for the new screen the next time GG is
closed (at 3456×2234, for example: four 1275×908 tables in a 2×2 grid with the
notes, hand history and Bankroll Challenge in the column on the right). GG's
hand history window stays 898×700: GG fixes its size on macOS as on Windows. GG's file as it was is kept
next to it as `.custom_layout.gridroll-backup`.
Everything else works as on Windows.

### Hotkeys

On macOS, `Alt` is the Option key (⌥) and `Ctrl` is Control (⌃).

| Keys | Action |
| --- | --- |
| `Alt+H` | Show or hide all overlays |
| `Ctrl+Alt+T` | Re-arrange tables now |
| `Ctrl+Alt+R` | Remove all overlays (they come back on the next scan) |

## Install

### Windows

Download `GridRoll-<version>.exe` from
[Releases](../../releases) and run it. It is a portable app: there is no
installer, and Start with Windows can be turned on in Settings.

Settings are stored in `%APPDATA%\poker-rng-overlays\` (the folder name is kept
from earlier versions so upgrades keep your preferences).

### macOS (Apple silicon)

1. Open `GridRoll-<version>-arm64.dmg` and drag GridRoll to Applications.
2. The app is not notarized, so the first time, right-click GridRoll in
   Applications and choose **Open**, then **Open** again.
3. Allow GridRoll under **System Settings → Privacy & Security →
   Accessibility** (macOS asks on first launch), then quit and reopen
   GridRoll. Accessibility is what lets it read table titles and move tables.
   Builds made on this Mac are signed with its "GridRoll Local Signing"
   certificate, so updating GridRoll keeps the permission.

Open at login can be turned on in Settings. Settings are stored in
`~/Library/Application Support/GridRoll/`. On first start GridRoll copies in
the settings of Poker RNG (the prototype), if present, and leaves Poker RNG's
own settings alone.

## Platform support

| | Windows | macOS |
| --- | --- | --- |
| Run GridRoll | Yes | Yes (Apple silicon) |
| RNG overlays, badges, frames, session tools | Yes | Yes |
| Arrange tables | Yes | Yes |
| Resize tables to fit the layout | Yes | No: GGPoker refuses it; tables keep your size |
| Develop and run unit tests | Yes | Yes |
| Electron UI harnesses | Yes | Yes |
| Main-process harnesses (real windows) | Yes | `npm run test:mac-live` (fake GG windows) |
| Build | `npm run dist` (`.exe`) | `npm run dist:mac` (`.dmg`) |

See [DEVELOPMENT.md](DEVELOPMENT.md) for setup on either platform.

## Versioning

GridRoll follows [Semantic Versioning](https://semver.org/). Each release is a
git tag `vX.Y.Z` with a GitHub Release that carries the Windows and macOS builds; the
changes are listed in [CHANGELOG.md](CHANGELOG.md).

## License

GridRoll is free software, released under the
[GNU General Public License v3.0](LICENSE). You may use, study, share and modify
it; if you distribute a modified version, you must release its source under the
same license.

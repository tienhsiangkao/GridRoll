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
arrangement leaves the most room, and the space outside the tables goes to
GG's notes, hand replay and Bankroll Challenge windows, then GridRoll's clock
and session focus panel, which shrink if needed. Tool windows never cover a
table and never sit inside the table area, not even in an empty grid cell or
in a slot of the GG layout that is still waiting for a table: if the hand
history window has no room, it stays where you put it. The layout message in
Settings names the largest table size that keeps the notes and hand history
docked.

macOS does not let other apps resize GG tables, but GG sizes them itself from
its Custom Layouts. While GG is closed, GridRoll keeps a layout for 4, 6, 8
and 9 tables in GG's free Custom Layout slots (never in one of yours; GG has
four): **GridRoll 4**, **GridRoll 6**, **GridRoll 8** and **GridRoll 9**.
Each has the largest tables that still leave the notes, hand history and
Bankroll Challenge docked, for the current screen and resolution:

| Tables | MacBook Pro 16" native (3456×2234) | 4K (3840×2160) |
|---|---|---|
| 4 | 1275×908, 2×2 | 1467×1041, 2×2 |
| 6 | 1017×730, 2×3 | 992×713, 2×3 |
| 8 | 850×615, 3×3, last cell empty | 978×703, 3×3, last cell empty |
| 9 | 850×615, 3×3 | 978×703, 3×3 |

Layouts are regular grids as on Windows unless another shape gives tables
at least 5% wider. GridRoll tells which layout you picked from your tables'
size, so with fewer tables open the tools still keep clear of that layout's
empty slots. Fewer tables use the next layout up (5 tables: GridRoll
6); 10 or more tables have no layout and open at GG's own size.
GG fills the current layout's slots in order as tables open, so tables and
tools keep their places within a layout. GG starts with the layout for the
most tables you had in your last GG session.

GridRoll switches GG to the layout for the number of open tables (a fifth
table: GridRoll 6; a seventh: GridRoll 8; closing tables goes back to the
bigger layout a second after the last close; GridRoll leaves tables and tools where they are until GG has switched, so nothing moves twice). It uses GG's layout hotkeys, which need to
be set once in GG under Game Settings > Hotkey > Functions: **My Custom
Table 1-4 = Ctrl+Option+1-4** (one per layout slot; the slot names show
which GridRoll layout each is). GG takes these keys only when it is in front
and the pointer has just moved over a table, so GridRoll waits until GG is
in front with your pointer at rest and no button or key held, moves the
pointer over a table and presses the key: one pixel and back when the
pointer is already on a table, otherwise (say, where a closed table was)
onto the middle of the nearest table and straight back. If you move the
pointer meanwhile, GridRoll stops and tries again at the next rest. You can also press the keys yourself, or pick a layout from the
layout button at the top right of a table. GG's layout mode is set to Custom Layout for the
screen once; if you pick Tile or Cascade later, GridRoll leaves that alone.
GG's files as they were are kept next to them (`*.gridroll-backup`). After a
resolution or monitor change GridRoll redoes the layouts for the main
display the next time GG is closed; until then it does not switch GG's
layouts automatically (they are still sized for the old screen) and its
message says to reopen GG. As on Windows, tables, GG's tools, the clock and
the focus panel go on the main display; only the table size waits for GG,
because other apps cannot resize GG's tables on macOS. GG's hand history window stays 898×700:
GG fixes its size on macOS as on Windows.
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

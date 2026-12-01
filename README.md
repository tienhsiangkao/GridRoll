# GridRoll

GridRoll is a Windows desktop companion for multi-tabling online poker. It puts a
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
CoinPoker.

### Hotkeys

| Keys | Action |
| --- | --- |
| `Alt+H` | Show or hide all overlays |
| `Ctrl+Alt+T` | Re-arrange tables now |
| `Ctrl+Alt+R` | Remove all overlays (they come back on the next scan) |

## Install

Download `GridRoll-<version>.exe` from
[Releases](../../releases) and run it. It is a portable app: there is no
installer, and Start with Windows can be turned on in Settings.

Settings are stored in `%APPDATA%\poker-rng-overlays\` (the folder name is kept
from earlier versions so upgrades keep your preferences).

## Platform support

| | Windows | macOS |
| --- | --- | --- |
| Run GridRoll | Yes | No: window management uses Win32 APIs |
| Develop and run unit tests | Yes | Yes |
| Electron UI harnesses | Yes | Yes |
| Main-process harnesses (real windows) | Yes | No |

See [DEVELOPMENT.md](DEVELOPMENT.md) for setup on either platform.

## Versioning

GridRoll follows [Semantic Versioning](https://semver.org/). Each release is a
git tag `vX.Y.Z` with a GitHub Release that carries the Windows build; the
changes are listed in [CHANGELOG.md](CHANGELOG.md).

## License

GridRoll is free software, released under the
[GNU General Public License v3.0](LICENSE). You may use, study, share and modify
it; if you distribute a modified version, you must release its source under the
same license.

# Windows check before merging `macos-port`

The macOS port changed code that the Windows app shares (layout planner,
table arranging, tool docking, window detection). Before `macos-port` is
merged into `main`, check on the Windows PC that the Windows app still works
as before. Nothing in these steps changes `main`.

## 1. Get the branch

In PowerShell, in your GridRoll folder (the clone you build Windows releases
from). If you have uncommitted changes there, commit or stash them first.

```powershell
git fetch origin
git checkout macos-port
git pull origin macos-port
npm ci
```

`git log --oneline -1` should show `macos-port`'s latest commit (the one that
adds this file, or newer).

## 2. Automatic tests

Close GridRoll (and any running copy of Poker RNG) first: the main-process
harnesses start their own GridRoll against real windows.

```powershell
npm test
```

This runs, in order:

1. Unit tests (`node --test`): expect `fail 0` (and `pass` equal to `tests`).
2. UI harnesses: overlay, settings, clock.
3. Windows main-process harnesses: `test:startup`, `test:attachment`,
   `test:automatic`, `test:workspace`. They open test windows on screen for a
   while; leave the mouse and keyboard alone until `npm test` ends.

It stops at the first failure. If anything fails, copy everything from the
first `not ok` or error line to the end of the output and send it to Claude.

## 3. Build and try it with GG

```powershell
npm run dist
```

This makes `release-1.3.0\GridRoll-1.3.0.exe` (portable). Quit the GridRoll
you normally run, start this one, and open GG tables as you usually play.
Everything should behave exactly as the current Windows release:

- [ ] Tables are resized into an equal grid on the main display, highest stake
      on the left, for the number of tables open (try a few counts, e.g. 4, 5, 6).
- [ ] Opening and closing a table re-arranges the grid.
- [ ] Notes, hand history and Bankroll Challenge windows dock in their own
      slots, not over a table.
- [ ] Stake badges, frames and RNG overlays sit on each table.
- [ ] Session clock, break cycle, focus panel and "Start playing" work.
- [ ] With Lock layout on, a dragged table goes back to its slot.
- [ ] With two displays: tables, tools, clock and focus panel stay on the main
      display; after unplugging or re-plugging a display they are arranged
      again on the main display.

The GG layout hotkeys and GG Custom Layout files are macOS only; on Windows
GridRoll resizes tables itself, as before.

## 4. Merge

Only when steps 2 and 3 pass:

```powershell
git checkout main
git pull origin main
git merge --no-ff macos-port
npm test
git push origin main
```

Then build the release from `main` as usual (`npm run dist` on Windows,
`npm run dist:mac` on the Mac).

If something in step 3 differs from the current Windows release, don't merge:
describe what you saw (number of tables, displays, what moved where) to Claude,
and the fix goes on `macos-port` first.

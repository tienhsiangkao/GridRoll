# Session focus

Session focus is a small personal notebook for five practice prompts. Use a concise format such as **Spot → habit → adjustment**. The app starts with blank prompts; it does not read a hand or generate a poker decision.

The panel appears with exposed tables when Poker workspace is enabled and a clear area is available. It prefers the space below the clock, then searches other spare space. It never changes the table/utility plan. Both reserved regions and actual visible table/tool positions, including retained tables and a dragged shared clock, are blockers. If no safe area fits, the panel stays hidden; the editor remains available in Settings.

Click **Edit**, write up to five prompts, and click **Done**. Panel edits save locally as you type. Click a prompt in read mode to highlight one main focus. **×** hides the panel; the tray's **Session focus** checkbox or Settings can show it again. Settings also provides a five-line editor with **Save prompts**, useful before play or without room for the panel. Lines support up to 160 Unicode characters.

Only changed rows are saved, so editing different rows in Settings and the panel does not replace unrelated text. Saved versions prevent older replies from replacing newer state. Hide flushes pending edits and resets its editor. Failed saves retain the draft and provide Retry; a failed Hide is retried as Hide. Notes and the highlight remain in the local settings file after restarting Poker RNG. No cloud upload or session history is added.

The panel hides with absent/minimized/covered tables, hidden overlays, unavailable workspace, disabled panel or paused scanner. Resuming requires a fresh placement scan. Showing it does not focus the window; clicking Edit deliberately activates its editor. The panel uses ordinary owned Electron window operations and has no gameplay/native-client control API.

Automated checks cover persistence and failed writes, two-editor merging/hide/reopen, sender guards, inert text rendering, compact/preferred layouts, owned native mouse activation, count/DPI/free-space boundaries and zero native utility/table writes while editing in the isolated app simulation. Real account/table actions and screen captures are not used.

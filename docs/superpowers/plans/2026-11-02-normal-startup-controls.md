# Normal startup and session controls repair

User requires a working Start Play control and automatic main-display layout when opening the normal app. Root causes: the bounded live test intentionally ignored session controls but rendered an enabled button; the normal production profile retains workspace.enabled=false, autoArrange=false and arrangeOnStartup=false from troubleshooting, and the reviewed shelf build was never installed.

1. Add reproductions for live-disabled versus normal-enabled clock actions and real main session state transitions. Disable and label only bounded-test controls, retaining the native safety guard. Preserve normal Start/Pause actions.
2. Extend the isolated packaged simulation to exercise the actual clock renderer/preload/main IPC Start and Pause path with a synthetic focus adapter; verify clock state and zero real native/child effects. Normal startup already must arrange six synthetic tables without a manual request.
3. Full Node suite and targeted fresh read-only review. Build/verify a normal-user package in this task folder. Run its explicit isolated simulation; do not use GUI harnesses that inspect/move arbitrary windows.
4. Back up production profile and installed EXE outside the release folder. Re-enable this user's already-authorized automatic startup/main-display workspace settings only; preserve unrelated preferences and custom profiles.
5. Replace the single original installed EXE in place only after verification. Launch normal mode once (no test flags), inspect own diagnostics and window metadata without captures or gameplay actions. Do not click Start Play against real unrelated desktop windows; that path is verified in the isolated simulation. GG must not be restarted/closed and no new seats/buy-ins opened.

This repairs normal app delivery/configuration and the misleading test UI; it does not claim to explain historical GG closures. Preserve prior uncommitted changes. No new dependency, screenshot, account read, code injection or client manipulation beyond ordinary layout placement.

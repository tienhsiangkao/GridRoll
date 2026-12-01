# Bounded six-table test

This test requires an explicit `--live-test` launch, a fresh separate profile and a local specification containing six current native window IDs, process IDs and executable paths. It does not open tables, join games, make financial decisions or capture screen pixels. Keep the production RNG closed to avoid a second arranger.

The specification may also pin currently open utilities by native ID, process, path, exact title, class and role. Unrecorded utilities remain untouched. A Notes role requires an explicitly identified Notes window; size alone is insufficient. Multiple replayers share one shelf slot. Extra same-role fixed utilities are rejected.

The main display receives one centered 3×2 batch using the accepted proportional table geometry. Each recorded native window can move at most once. The live path writes the gate-approved physical rectangle directly through ordinary Windows MoveWindow; it does not use NWM's second scale conversion or send min/max query messages. A separate identity, visibility and DWM check precedes the native call. Native handle facades expose read methods and the guarded setter, with no native prototype.

After placement, positioning stops. The runtime observes exact identities and table rectangles for 120 seconds. A hidden/replaced/missing table, changed recorded utility, scanner failure, metadata gap over five seconds, user stop file, renderer failure or deadline stops only the test app. Initial and final checks require six settled RNG renderers with distinct expected table IDs and matching committed values, inside their assigned table rectangles, plus the shared clock in its shelf slot. No automatic native restore occurs on exit.

The test clock shows a disabled `Layout test` button because session focus actions are intentionally blocked in this mode. A normal launch has enabled Start/Pause controls and no two-minute auto-exit.

An external watchdog launched with the candidate verifies its exact process ID, executable and start time before terminating only that test process tree if it remains after the hard deadline. It never matches GG by process name. The internal renderer reads also have individual timeouts and a four-second aggregate deadline.

The candidate writes `observations.jsonl`, `frame-status.json`, and an exclusive `report.json` to its test profile. A `stop.requested` file there requests an immediate test stop on the next scan. The installed release and production settings are checked by hashes before and after.

This short test validates known window identities and the current screen geometry. It does not validate general table discovery, every GG version, long-term stability, or the cause of the earlier disappearing tables. Appearance still needs the user's visual confirmation without screenshots.

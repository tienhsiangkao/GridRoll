# Bounded Six-Table Live Test Plan

**Goal:** Apply the approved layout once to six explicitly recorded GG window identities, then observe metadata for two minutes. Stop only the test app on a missing/hidden/replaced table or boundary failure. No gameplay, financial action, screenshots, clipping, repeated native positioning or automatic restore.

**Scope:** User authorized a live test. No tables are currently visible. A previous RNG instance was stopped by verified executable identity to prevent concurrent arrangement. Prepare everything before asking the user to show six windows, avoiding a long sit-out wait.

**Architecture:** Explicit `--live-test` bootstrap route, fresh profile/session/lock, disabled startup/tray/global shortcuts/notifications/focus actions. A pure placement gate authorizes one batch of identity-specific rectangles. Proxy native window handles so every `setBounds` independently checks identity, eligibility, phase, exact target and once-per-window limit. After the batch, every native write is denied. Existing app scan/render code supplies overlays and read-only observation. Use recorded native minima and read-only class/bounds metadata; do not send additional native min/max query messages in this first bounded run.

## Steps

1. Tests first for CLI fail-closed routing, target/PID admission, one-batch write limits, disappearance abort and preserved observation-only phase.
2. Integrate the guarded runtime and journal, preserving production profiles and disabling rollback on test exit. Known identities avoid heuristic overlay/window deduplication during this bounded test.
3. Complete Node suite and fresh read-only safety review; build/verify the package without executing normal mode.
4. Ask user to show the six chosen GG windows. Record their current metadata, create the immutable test specification, and launch only the explicit bounded mode. No table opening/joining or buy-in actions.
5. Verify initial native geometry/own-renderer reports, ask for visual confirmation without screenshots, observe for two minutes, and stop only the test app. Preserve before/after metadata and production EXE/settings hashes. A passed short run does not resolve the earlier table-closure cause.

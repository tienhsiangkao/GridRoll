# Fifty-plus-ten session cycle

Goal: configure the accepted50 counted playing minutes followed by a user-started10-minute break. The user controls finishing hands and GG sit-out/resume. The app never sends poker actions or resumes playing automatically.

Implement SessionComfort wall-clock break state, safe manual start/resume through existing session/focus transitions, and fixed-region clock cue/countdown. Preserve total counted session time, exclude break time even if GG stays visible, start a fresh50-minute reminder interval on Resume. Keep +10min cue snooze distinct from taking a break. Profile and packaged default interval50; no table layout or native mouse configuration changes.

Test first: default50 threshold, ten wall-clock minutes with hidden/visible tables, no automatic resume, early resume, ordinary Pause without acknowledgement, main Start-break pause/restore path and bounded-test guard. Verify actual clock layout/IPC for due/active/ready states, no controls moving, native click acceptance unchanged. Fresh read-only review before packaging; build, byte/manifests and isolated simulation, back up outside release, replace original EXE and scoped comfort.breakMinutes=50. Restart only RNG when paused. No screenshots or client/gameplay/account action.

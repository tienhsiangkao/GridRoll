# Six-table mixed packing

**Goal:** Maximize useful table area while retaining equal table sizes, native utility minimums, stable slots and offline-only development.

**Design:** Keep the conservative 898x700 replayer default. Permit an explicitly supplied, verified replay minimum for offline planning. Generate Pareto-efficient utility group arrangements, partition four utilities between right and bottom bands, and evaluate the resulting table-grid area. Production must not guess a smaller native format or dynamically reflow when a tool opens. Six-table compact-format preview is conditional, not a claim that the user's current replayer supports it.

**Math evidence:** Independently formulated mixed-integer packing model permits arbitrary positions for six equal 7:5 tables plus four native utilities, with no grid/dock restriction. HiGHS found and bounded the optimal common table height at704 for the full 898x700 replayer, and788 for the previously observed 652x528 format. This evidence applies to the stated model and 3840x2112/100% work area. It does not prove native behavior or readability. Keep the executable and GG untouched.

**Review focus:** overlapping utility bands; fractional display pixels; empty utility groups; malformed replay constraints; accidentally treating a hypothetical smaller replayer as the production default.

- [x] Observe failing compact-format and utility-group packing tests.
- [x] Implement Pareto utility packing and mixed-band candidates; preserve default existing layouts and explicit profiles.
- [x] Run full offline suite and regenerate the static preview with conservative/compact six-table comparison and quantitative coverage.
- [x] Fresh review, focused RED/GREEN fixes if needed, document math/model limits. No GUI/native operations, installation or automatic preview launch.

## Ledger

Decision: source work stays inline in the established project, with no commit or worktree change. User's request to maximize efficiency authorizes exploring alternative packing. Smaller financial views remain a mockup; no clipping or financial extraction. All computations are local CPU-only against fabricated dimensions.

Completed RED/GREEN for absent compact format support, malformed replay minimums, and utility frontier construction. The first compact layout put the clock below the tables; at equal table area, the planner now prefers the clock higher on screen, giving all three small utilities to the right and replay below. Kept the conservative main-app replay minimum unchanged. Added fractional-DPI/negative-origin containment and real manager integration with the compact replay's native minimums. Full suite:146 Node tests pass. No Electron/native harness was launched.

Independent arbitrary-position MILP model returned matching primal/upper bounds h704 full/h788 compact with zero reported gap; a second run of the reproducible tools/solve-six-packing.py independently checked every returned pair and containment. Results are in chat work/six-table-packing-full.json and six-table-packing-compact.json. This model is not part of the runtime or build dependencies.

Final review: fresh six_packing_review found no blocker;20 focused tests passed. Final: minor (deferred): fractional externally supplied physical work-area origins/extents may round a placement outward by up to one pixel. Native Windows work-area bounds are integral; documented this API boundary caveat in SIX-TABLE-PACKING.md. Live client format availability, visual comfort and installation remain outside the offline boundary and are not claimed verified. The compact-format case remains explicitly conditional.

Delivery verified: full146/146 offline suite and syntax checks pass. The updated static six-table comparison is in chat work/offline-layout-preview/six-table-comparison.html. Staged candidate rebuilt without launching it;20 packaged implementation files match current source. Candidate SHA256 B7C40BE00FE01C3ACBB8C2D88618C1B9F6CEAFEC3D6D8604DA40A840B8D4B4F3. Original installed executable is still byte-identical, SHA256 3DC2727E7C986AEEC5682620DEBD4F2A297C5CB193EA98AE247E43DAB8FDE93D. No GG, browser, Electron/native harness, screenshot, account connection, financial extraction or window operation was used. No installation or user-settings change occurred.

# Six-Shelf Application Integration Plan

> Execute inline under superpowers:executing-plans; use test-first changes and a fresh final review.

**Goal:** Integrate the accepted centered six-table shelf and fixed identity slots into the actual scanner, test entirely with simulated windows, and build a candidate portable EXE without running it.

**Architecture:** Pure `six-shelf-layout.js` and `table-slot-session.js` derive from the reviewed prototype. `six-shelf-workspace.js` coordinates geometry, reservations and verified destruction; `main.js` supplies current metadata. `TableLayoutManager` receives identity-specific targets in its final stake order, compares actual geometry, and never resizes invisible windows. Other table-count planners remain available outside an active six-slot session.

**Spec:** Accepted study and prototype in the chat's `work/six-layout-research-2026-11-02/research.md` and `work/six-shelf-candidate/README.md`.

## Constraints

- Keep six 982×702 tables at the recorded 3840×2112/100% geometry, centered, with one bottom utility shelf.
- Hidden or omitted identities retain slots; confirmed native destruction or explicit rearrangement permits release/reset.
- Slot ownership is window ID plus PID. Retained slots cannot be inherited by another PID.
- Suppress writes to hidden/minimized windows. Unchanged scans and DPI quantization must not create repeated writes.
- Recalculate on actual display geometry/scale changes; retain identity-to-slot order.
- Keep higher-stakes-first initial ordering. A seventh window cannot silently evict an existing reservation; explicit rearrange selects another count.
- No screenshots, GG calls during development, GUI/native test harnesses, app launches, account access, installed/settings replacement, or publication.

## Tasks

1. Import reviewed pure modules with tests; finish malformed-options validation and an independent per-case capacity oracle. Add explicit reflow and identity migration contracts.
2. Add a pure six-slot workspace coordinator and simulated native-manager lifecycle regressions. Integrate scanner/target callbacks and read-only native destruction confirmation. Update preferred-six planner/preview expectations.
3. Run the complete Node-only suite, inspect source syntax, obtain fresh review, fix material findings with red→green regressions, and package an unlaunched candidate in the task-owned build directory. Verify packaged bytes, entrypoint dependencies, normal-user manifest, and unchanged installed EXE/settings hashes.

## Review focus

Full visibility-loss sequence; restored table manually resized while hidden; PID/handle reuse; confirmed destruction vs scan omission; explicit reset; unavailable or changed display; fractional DPI quantization; utility and overlay lifecycle; native runtime imports not evaluated in Node-only tests.

## Execution rulings

The existing application checkout contains extensive prior uncommitted work. Preserve it in place and back up each touched existing file to `work/six-shelf-integration/before`; no reset, clean, commit, worktree relocation, or dependency install. The user's instruction to continue authorizes this offline integration and build; repeated execution-method questions are explicitly unwanted. Baseline Node suite: 154/154 passed. Candidate output is separate from the installed release and must not be launched or copied over it.

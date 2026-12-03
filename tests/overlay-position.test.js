import test from "node:test";
import assert from "node:assert/strict";
import { anchorsEqual, normalizedAnchorFromRect } from "../src/overlay-position.js";

test("normalizedAnchorFromRect saves table-relative position", () => {
  assert.deepEqual(
    normalizedAnchorFromRect(
      { x: 300, y: 450, width: 80, height: 60 },
      { x: 100, y: 50, width: 1000, height: 800 }
    ),
    { xPct: 0.2, yPct: 0.5 }
  );
});

test("normalizedAnchorFromRect clamps dragged positions to the table", () => {
  assert.deepEqual(
    normalizedAnchorFromRect(
      { x: -100, y: 2000, width: 80, height: 60 },
      { x: 100, y: 50, width: 1000, height: 800 }
    ),
    { xPct: 0, yPct: 1 }
  );
});

test("anchorsEqual compares anchors with small tolerance", () => {
  assert.equal(
    anchorsEqual({ xPct: 0.20001, yPct: 0.5 }, { xPct: 0.2, yPct: 0.50001 }),
    true
  );
  assert.equal(
    anchorsEqual({ xPct: 0.21, yPct: 0.5 }, { xPct: 0.2, yPct: 0.5 }),
    false
  );
});

test("macOS: only a drag (mouse button held, or just released) is the user moving an RNG overlay", async () => {
  const { overlayMoveIsDrag } = await import("../src/overlay-position.js");
  assert.deepEqual(overlayMoveIsDrag({ buttonDown: false, now: 1000 }), { user: false, lastDragAt: -Infinity },
    "macOS moving the window by itself is not a drag");
  assert.deepEqual(overlayMoveIsDrag({ buttonDown: true, now: 1000 }), { user: true, lastDragAt: 1000 });
  assert.equal(overlayMoveIsDrag({ buttonDown: false, now: 1300, lastDragAt: 1000 }).user, true, "the last move of a drag, just after release");
  assert.equal(overlayMoveIsDrag({ buttonDown: false, now: 2000, lastDragAt: 1000 }).user, false, "a later move by macOS");
});

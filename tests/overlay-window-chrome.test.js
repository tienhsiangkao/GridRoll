// Live macOS findings: stake plaques had clipped top corners and table frames
// had cut corners (frameless Electron windows get rounded corners on macOS by
// default), and a plaque stayed on top of GG's hand history window covering
// its table because only the RNG spot decided whether a table was covered.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { rectCovered } from '../src/window-occlusion.js';

test('every frameless GridRoll window opts out of macOS rounded corners', () => {
  for (const file of ['main.js', 'src/session-focus-panel.js']) {
    const source = fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    const windows = source.split(/new (?:this\.)?BrowserWindow\(/).slice(1).map((s) => s.slice(0, 900));
    const frameless = windows.filter((options) => /frame:\s*false/.test(options));
    assert.ok(frameless.length > 0, file);
    for (const options of frameless) assert.match(options, /roundedCorners:\s*false/, `${file}: ${options.slice(0, 120)}`);
  }
});

test('a plaque is covered when a window above its table overlaps it', () => {
  const hh = { x: 422, y: 191, width: 898, height: 700 };
  // Bottom-right table at 850,654: its RNG spot was clear, its plaque was not.
  assert.equal(rectCovered({ x: 852, y: 682, width: 243, height: 39 }, [hh]), true);
  // Top-left table's plaque sits above the hand history window.
  assert.equal(rectCovered({ x: 2, y: 67, width: 243, height: 39 }, [hh]), false);
  assert.equal(rectCovered({ x: 0, y: 0, width: 10, height: 10 }, undefined), false);
  assert.equal(rectCovered(null, [hh]), false);
});

// Text that a line-high window clips is judged by its line, not by the font's empty margin (A day in the portal vein 9, Mac: "." 3 px "hidden").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inkBox } from '../src/ui/debug/audit/ink-box.ts';

test('the "." of the roll: a 29 px content area in a 23.9 px line is judged at the line, so the 23.9 px window holds it', () => {
  const b = inkBox([894.3, 560.8, 900.5, 589.8], 23.9188, 'inline');
  assert.ok(Math.abs(b[3] - b[1] - 23.9188) < 1e-6);
  assert.ok(b[1] >= 563.8 - 0.5 && b[3] <= 587.7 + 0.5, `${b}`);
});

test('a block or inline-block box, and a line taller than the box, are judged as they are; a real overhang past the line still shows', () => {
  assert.deepEqual(inkBox([0, 0, 10, 30], 20, 'block'), [0, 0, 10, 30]);
  assert.deepEqual(inkBox([0, 0, 10, 30], 20, 'inline-block'), [0, 0, 10, 30]);
  assert.deepEqual(inkBox([0, 0, 10, 20], 30, 'inline'), [0, 0, 10, 20]);
  assert.deepEqual(inkBox([0, 0, 10, 30], NaN, 'inline'), [0, 0, 10, 30]);
  // (a line-high window that is lower than the line by 5 px still clips it)
  const b = inkBox([0, 0, 10, 30], 20, 'inline');
  assert.ok(b[1] < 5.5 && b[3] > 24.5 && b[3] - b[1] === 20 && b[1] + 5 > 5 - 1e-9 ? true : false);
});

test('the audit reads each word by its line box', () => {
  assert.match(readFileSync('src/ui/debug/audit/app.ts', 'utf8'), /inkBox\(\[r1\(b\.left\)/);
});

// The Scope's field is drawn into a square of device pixels; an odd side puts a row of pixels exactly on the field's centre line (xy.y = 0), which drew a hairline across the lumen on the Mac (eyes, 20 Nov).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fieldBox } from '../src/ui/tests/endo/scope-geometry.ts';

test('the field square is always an even number of device pixels', () => {
  const src = readFileSync(new URL('../src/ui/tests/endo/endo-under.ts', import.meta.url), 'utf8');
  assert.match(src, /fieldBox\(pw, d\.size\)/);   // (the box is the shared geometry's: scope-geometry.ts, pinned by tests/scope-rim.test.ts)
  for (const [pw, k] of [[447, 1], [894, 2], [1341, 3], [390, 1], [333, 1.1]] as const) {
    const { side } = fieldBox(pw, pw / k);
    assert.equal(side % 2, 0);
    assert.ok(Math.abs(side - (pw - 8 * k)) <= 1);
  }
});

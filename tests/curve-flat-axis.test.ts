// A second line that hardly moves keeps a scale of real steps (critic round 6, 14 Dec 2026: the Tipping chart's ascites axis printed "0.00" six times). Its ticks are at least one shown digit
// apart, so no two print the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rightScale } from '../src/ui/charts/curve/curve-pure.generated.js';

test('a flat second line has ticks a shown digit apart, none the same as the next', () => {
  for (const vals of [[0, 0, 0, 0], [0, 0.002, 0.001, 0], [1.2, 1.2, 1.2], [0.0004, 0.0001]]) {
    const s = rightScale(vals, 6, 1);
    assert.equal(s.ticks.length, 6);
    for (let i = 1; i < s.ticks.length; i++) assert.ok(s.ticks[i]! - s.ticks[i - 1]! >= 0.1 - 1e-9, `${vals}: ${s.ticks}`);
    assert.ok(s.min <= Math.min(...vals) + 1e-9 && s.max >= Math.max(...vals) - 1e-9, `${vals}: the values lie on the scale ${s.ticks}`);
  }
});

test('a line that moves keeps the scale it had', () => {
  const s = rightScale([0, 3.9], 5, 1);
  assert.deepEqual(s.ticks, [0, 1, 2, 3, 4]);
});

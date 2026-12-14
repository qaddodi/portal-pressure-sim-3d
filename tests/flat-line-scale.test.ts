// A line that stays within a hair of nothing keeps an axis with steps a number can print (critic round 6, 14 Dec 2026: the Tipping chart's ascites axis read "0.00" six times).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pairScales, decOf } from '../src/ui/charts/plot/scales.ts';

test('a line of 0.0001 to 0.0003 L has ticks that print differently', () => {
  for (const v of [[0, 0, 0], [0.0001, 0.0002, 0.0003], [0.0004, 0.0001]]) {
    const [, U] = pairScales([8.6, 14.6], v);
    const shown = U.ticks.map((t) => t.toFixed(decOf(U)));
    assert.equal(new Set(shown).size, shown.length, `${v}: ${shown}`);
  }
});

test('a line that moves keeps the scale it had', () => {
  const [, U] = pairScales([8.6, 14.6], [0, 3.9]);
  assert.ok(U.max >= 3.9 && U.min <= 0, `${U.ticks}`);
});

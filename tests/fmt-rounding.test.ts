// A chart prints a number by the engine's one rounding rule (engine review M8, 3 Dec 2026; core/gap.js): what toFixed prints, a tie decided on the exact double, never "−0".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fmt } from '../src/ui/charts/fmt.ts';
import { tenth } from '../src/engine/hales/core/gap.js';

test('fmt agrees with the engine\'s tenth and with toFixed over a sweep, ties included, and never prints a minus zero', () => {
  for (let i = -20000; i <= 20000; i++) {
    const v = i / 1000 + (i % 7 === 0 ? 0.05 : 0);
    const want = tenth(v).toFixed(1);
    assert.equal(fmt(v), (want === '-0.0' ? '0.0' : want).replace('-', '−'), `${v}`);
  }
  for (const v of [-0.04, -0.0001, -0]) assert.equal(fmt(v), '0.0');
  assert.equal(fmt(16.45), (16.45).toFixed(1));
  assert.equal(fmt(-1.25, 1), '−1.3'.replace('1.3', (1.25).toFixed(1)));
});

test('every printed pressure rounds by that one rule: the trace chart, the lobule line and the time chart print "0.0" and "0 mmHg", never "−0.0" or "−0" (19 Dec review D-3)', async () => {
  const { f1 } = await import('../src/ui/charts/trace/model.ts');
  const { fmtP } = await import('../src/ui/charts/lobule/model.ts');
  for (const v of [-0.04, -0.0001, -0]) assert.equal(f1(v), '0.0');
  assert.equal(f1(-3.46), '−3.5');
  assert.equal(f1(null), '—');
  assert.equal(fmtP(-0.04), '0.0 mmHg');
  assert.equal(fmtP(-0.3, true), '0 mmHg', 'paper prints whole mmHg: −0.3 is 0');
  assert.equal(fmtP(-0.6, true), '−1 mmHg');
  assert.equal(fmtP(-2.26), '−2.3 mmHg');
  assert.equal(fmtP(null), '—');
});

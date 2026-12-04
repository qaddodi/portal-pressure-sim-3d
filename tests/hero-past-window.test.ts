// Bug hunt 4 Dec, S-7: the Chart's header on a window in the past said the PSG of now once a stent was in, whatever the window. It now reads that moment: the settings at the window's edge
// decide the branch (one hidden rule, hiddenOf), and the PSG is the record's at the edge, through the one gap helper.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultParams } from '../src/engine/hales/portal/scenario.js';
import { heroOf, psgAt, paramsAt } from '../src/ui/bigtime/hero.ts';
import { hiddenOf } from '../src/ui/tests/hidden.ts';
import type { Band } from '../src/ui/record/index.ts';

// a stay: an HVPG of 16 and a PSG of 18 (pv 26, IVC 8) until a TIPS goes in at day 3.5, then the PV 14 and the IVC 8 (PSG 6)
const STENT = 3.5;
const value = (key: string, t: number): number => key === 'hvpg' ? 16 : key === 'IVCS' ? 8 : key === 'CONF' ? (t < STENT ? 26 : 14) : NaN;
const rec = {
  band(key: string, a: number, b: number): Band {
    const n = 20, x = new Float64Array(n), m = new Float32Array(n);
    for (let i = 0; i < n; i++) { x[i] = a + ((b - a) * i) / n; m[i] = value(key, x[i]!); }
    return { x, lo: m, hi: m, mean: m, n, bin: (b - a) / n };
  },
};
const before = defaultParams() as Record<string, any>, after = structuredClone(before);
after.tips.on = true;
const entries = [{ day: 0, at: 0, params: before }, { day: 3, at: STENT, params: after }];

test('S-7: a window before the stent reads the HVPG; one after it the PSG of that moment, not of now', () => {
  const past: [number, number] = [1, 2], later: [number, number] = [4, 5];
  assert.equal(paramsAt(entries, past[1]), before);
  assert.equal(paramsAt(entries, later[1]), after);
  const pre = heroOf(16, hiddenOf({ params: paramsAt(entries, past[1]) }), null, psgAt(rec as never, past), null);
  assert.equal(pre.k, 'HVPG', 'before the TIPS: the HVPG branch');
  assert.equal(pre.num, '16.0');
  const post = heroOf(16, hiddenOf({ params: paramsAt(entries, later[1]) }), null, psgAt(rec as never, later), null);
  assert.equal(post.num, '6.0', 'after it: the PSG of that window');
  assert.equal(psgAt(rec as never, past), 18);
});

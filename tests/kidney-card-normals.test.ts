// The kidney card's readings (Mohammad's round 14 picks 1, 3 and 4 and his card "Drop the perfusion cut", 7 Dec 2026; docs/approved/kidney-card.md): every number carries its normal in
// brackets and lies outside it only by the sourced normals or the patient's own target; renal perfusion and renal blood flow carry no normal; the card's numbers agree with each other.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kidneyView, BLOOD_NORMAL } from '../src/ui/tests/kidney/model.ts';

const base = { una: 78, own: 11, d: 67, diu: 67, naIn: 88, need: 78, renin: 7.7, inL: 88 / 140, urineL: 78 / 140, otherL: 10 / 140, netL: 0, plasma: 0.7, interstitial: 4.0, ascites: 2.7,
  perf: 72.4, perfMap: 84.2, perfVein: 11.8, rbf: 0.77 };

test('the Blood readings: sourced normals, perfusion and flow without one, artery less vein is perfusion', () => {
  const b = kidneyView(base, 2700, true, 8.3)!.blood!;
  assert.deepEqual([BLOOD_NORMAL.mapMin, ...BLOOD_NORMAL.vein, BLOOD_NORMAL.iapMax], [65, 3, 8, 12]);
  assert.deepEqual([b.art.range, b.vein.range, b.iap.range, b.perf.range, b.rbf.range], ['(≥65)', '(3–8)', '(<12)', '', '']);
  assert.deepEqual([b.art.dir, b.vein.dir, b.iap.dir, b.perf.dir], [0, 1, 0, 0]);
  assert.equal(Number(b.perf.n), Number(b.art.n) - Number(b.vein.n), 'the three pressures agree on the card');
  const low = kidneyView({ ...base, perfMap: 60, perfVein: 2, perf: 58 }, 2700, true, 14)!.blood!;
  assert.deepEqual([low.art.dir, low.vein.dir, low.iap.dir, low.perf.dir], [-1, -1, 1, 0], 'outside each way; perfusion never rated');
  assert.equal(kidneyView({ ...base, perf: null as never }, 2700, true, 8)!.blood, null, 'no Blood numbers before the clock has run a day');
});

test('Sodium and Fluid: the patient\'s own targets, and the flowsheet adds up', () => {
  const on = kidneyView(base, 2700, true)!, off = kidneyView({ ...base, una: 11, diu: 0, d: 0, urineL: 11 / 140, netL: 67 / 140 }, 2700, false)!;
  assert.deepEqual([on.unaR.range, on.unaR.dir, off.unaR.dir], ['(78)', 0, -1]);
  assert.deepEqual([on.reninR.dir, on.dryR.dir, on.netR.dir, off.netR.dir], [1, 1, 0, 1]);
  for (const v of [on, off]) {
    assert.equal(Number(v.outML), Number(v.urineML) + Number(v.otherML), 'total output is its rows');
    assert.equal(Number(v.netR.n.replace('+', '').replace('−', '-')), Number(v.inML) - Number(v.outML), 'net is intake less output');
  }
  assert.equal(off.netR.n, '+480');
});

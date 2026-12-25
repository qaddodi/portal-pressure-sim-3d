// The kidney card's readings (Mohammad's round 14 picks 1, 3 and 4 and his card "Drop the perfusion cut", 7 Dec 2026; docs/approved/kidney-card.md): every number carries its normal in
// brackets and lies outside it only by the sourced normals or the patient's own target; renal perfusion and renal blood flow carry no normal; the card's numbers agree with each other.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kidneyView, BLOOD_NORMAL } from '../src/ui/tests/kidney/model.ts';
import { tileView } from '../src/ui/cards/tile-model.ts';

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

test('the perfusion on the card is the perfusion as the tile rounds it, also where the rounded artery less the rounded vein is one more', () => {
  // (Budd-Chiari at engine ee31496: 75.58 less 10.48 is 65.1; 76 less 10 printed 66 beside a tile that read 65)
  const b = kidneyView({ ...base, perfMap: 75.58, perfVein: 10.48, perf: 65.1 }, 2700, true, 8)!.blood!;
  assert.deepEqual([b.perf.n, b.vein.n, b.art.n], ['65', '10', '75']);
  assert.equal(b.perf.n, tileView('renalPerf', { renalPerf: 65.1 }).text, 'the card and the tile print one number');
});

test('the IAP arrow uses the measured pressure and the ring stays near it even when the number needs a less-than sign', () => {
  for (const [iap, n, dir] of [[11.6, '11.6', 0], [11.99, '<12', 0], [12, '12', 1], [19.8, '19.8', 1], [19.99, '<20', 1], [20, '20', 1]] as const) {
    const b = kidneyView(base, 2700, true, iap)!.blood!;
    assert.deepEqual([b.iap.n, b.iap.dir, b.iapN], [n, dir, iap]);
  }
});

test('renal blood flow prints one decimal on the card and on the tile alike (F-9: the model has no second decimal to give)', async () => {
  const { tileView } = await import('../src/ui/cards/tile-model.ts');
  for (const [v, want] of [[1.5198, '1.5'], [0.77, '0.8'], [0.2103, '0.2'], [1.0118, '1.0']] as const) {
    const card = kidneyView({ ...base, rbf: v }, 2700, true, 8.3)!.blood!.rbf.n;
    assert.equal(card, want, `the Blood card prints ${v}`);
    assert.equal(tileView('rbf', { rbf: v }).text, want, `the data tile prints ${v} the same way`);
  }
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

test('the Sodium bar (round 18 C2): the parts are the intake cut by where it goes, and the headline names the balance', async () => {
  const { naBar } = await import('../src/ui/tests/kidney/model.ts');
  const even = naBar(88, 10, 11, 67, 78, 2.7), pos = naBar(88, 10, 11, 0, 78, 2.7), neg = naBar(88, 10, 11, 109, 78, 2.7);
  assert.deepEqual([even.head, pos.head, neg.head], ['Sodium balance is even', 'Positive sodium balance', 'Negative sodium balance']);
  assert.deepEqual([even.warm, pos.warm, neg.warm], [false, true, false]);
  for (const b of [even, pos]) {
    const end = b.parts.kept.x + b.parts.kept.w;
    assert.ok(Math.abs(end - 1) < 1e-9, 'the parts fill the intake bar exactly');
    assert.ok(Math.abs(b.urine.x - b.parts.own.x) < 1e-9 && Math.abs(b.urine.w - b.parts.own.w - b.parts.diu.w) < 1e-9, 'urine sodium is the kidney and the diuretic');
  }
  assert.equal(pos.parts.kept.v, 67);
  assert.equal(pos.foot, '+0.5 L a day into ascites');
  assert.ok(neg.parts.diu.x + neg.parts.diu.w <= 1 + 1e-9, 'a negative balance never runs past the bar');
  assert.ok(!/must leave/i.test(JSON.stringify([even, pos, neg])), 'his ruling, 8 Dec 2026: no "Must leave"');
});

// The Kidney card's words under its bars stay inside the bar's width and never overlap, whatever the parts' shares (Mohammad, 9 Dec 2026: "the ledger number bleeds to the right":
// a healthy patient's split, its plasma part nearly the whole bar, pushed "Interstitial" and "Ascites" past the card's right edge). The root was a placement that only ever pushed words
// right; placeRow (kidney/place-row.ts) pushes right, then pulls back left, for both of the card's word rows (Sodium's names under the bar, Fluid's split).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeRow } from '../src/ui/tests/kidney/place-row.ts';
import { measure } from '../src/ui/charts/measure.ts';

const W = 322;
const fits = (items: { x: number; w: number }[], gap: number, tag: string) => {
  const at = placeRow(items, W, gap).map((f) => f * W);
  at.forEach((l, i) => {
    assert.ok(l >= -1e-9 && l + items[i]!.w <= W + 1e-9, `${tag}: word ${i} at ${l.toFixed(1)}, ${items[i]!.w.toFixed(1)} wide, inside ${W}`);
    if (i) assert.ok(l >= at[i - 1]! + items[i - 1]!.w + gap - 1e-9, `${tag}: word ${i} clear of the one before`);
  });
};

test('Fluid\'s split: Plasma, Interstitial and Ascites with their numbers stay in the bar at every share, the healthy patient\'s too', () => {
  const words = ['Plasma', 'Interstitial', 'Ascites'].map((n) => Math.max(measure(n, 13, 500), measure('+12.3', 20, 600)));
  for (const s of [[0.98, 0.01, 0.01], [1, 0, 0], [0, 0, 1], [0, 1, 0], [0.2, 0.3, 0.5], [0.05, 0.05, 0.9], [1 / 3, 1 / 3, 1 / 3]]) {
    let at = 0;
    fits(s.map((w, i) => { const x = at; at += w; return { x, w: words[i]! }; }), 14, `split ${s.join('/')}`);
  }
});

test('Sodium\'s names under the bar stay in the bar however far right the narrow parts sit', () => {
  const w = (t: string) => measure(t, 13, 500);
  fits([{ x: 0.9, w: w('kidney 6') }, { x: 0.95, w: w('diuretic 4') }, { x: 0.99, w: w('retained 2') }], 12, 'three at the right end');
  fits([{ x: 0, w: w('non-urinary 10') }, { x: 0.02, w: w('kidney 3') }], 12, 'two at the left end');
});

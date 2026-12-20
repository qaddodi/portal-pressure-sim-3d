// Mac data-card type grows smoothly with window height (owner, 4 Dec 2026, "B: smooth 800 to 900"; docs/approved/type-smooth.md; review T-07).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cardScale, layoutOf, bandK, BAND_FROM, BAND_TO } from '../src/ui/layout/card-rules.ts';
import { slideClasses, slideVars } from '../src/ui/layout/slide-scale.ts';
import { typeFor } from '../src/ui/layout/device.ts';

const WIDTHS = [1024, 1180, 1280, 1440, 1728, 2560];
const keys = ['cap', 'lab', 'body', 'val', 'big', 'title'] as const;
const data = (w: number, h: number) => cardScale({ vw: w, vh: h, layout: layoutOf(w, h), part: 'data' });

test('no step: every role moves by under 1 px between neighbouring window heights, on every floating width', () => {
  for (const w of WIDTHS) for (let h = 700; h < Math.min(1100, w - 1); h++) {
    const a = data(w, h), b = data(w, h + 1);
    for (const k of keys) assert.ok(Math.abs(b[k] - a[k]) < 1, `${w}x${h} ${k}: ${a[k]} to ${b[k]}`);
  }
});
test('outside the band nothing moved: compact at or under 800, wide at or over 900', () => {
  for (const w of WIDTHS) {
    assert.equal(bandK(w, BAND_FROM), 0); assert.equal(bandK(w, BAND_TO), 1);
    const lo = cardScale({ vw: w, vh: 780, layout: 'short', part: 'data' }), hi = cardScale({ vw: w, vh: 900, layout: 'wide', part: 'data' });
    assert.equal(data(w, 780).big, lo.big); assert.equal(data(w, 900).big, hi.big);
  }
  assert.equal(Math.round(data(1440, 900).big * 10) / 10, 41.6);
  assert.equal(Math.round(data(1440, 800).big * 10) / 10, 29.6);
});
test('the words card keeps its sizes (body and title are equal on both sides)', () => {
  const t = (h: number, l: 'short' | 'wide') => cardScale({ vw: 1440, vh: h, layout: l, part: 'text', card: true });
  for (const h of [820, 860, 880]) { assert.equal(t(h, 'short').body, t(h, 'wide').body); assert.equal(t(h, 'short').title, t(h, 'wide').title); }
});
test('the data text and big number the cards read (typeFor) are smooth too', () => {
  for (const w of WIDTHS) for (let h = 700; h < Math.min(1100, w - 1); h++) {
    const a = typeFor(w, h), b = typeFor(w, h + 1);
    assert.ok(Math.abs(b.data - a.data) < 1 && Math.abs(b.bigNumber - a.bigNumber) < 1, `${w}x${h}`);
  }
});
test('the stylesheet reads the same line: --wk and the band class match bandK', () => {
  for (const h of [780, 801, 850, 861, 899, 900, 960]) {
    const k = bandK(1440, h), v = slideVars(1440, h) as Record<string, number>, c = slideClasses(1440, h).split(' ');
    assert.equal(v['--wk'], k); assert.equal(c.includes('band'), k > 0 && k < 1, `h ${h}`);
  }
});
test('phones and an upright iPad are not in the band', () => {
  for (const [w, h] of [[402, 874], [440, 956], [820, 1180], [874, 402]] as const) assert.equal(slideClasses(w, h).includes('band'), false);
});

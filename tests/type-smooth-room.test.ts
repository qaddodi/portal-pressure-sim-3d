// Closing the T-07 risk (4 Dec 2026): the smooth band (800 to 900 px tall, docs/approved/type-smooth.md) never makes a data card outgrow its room.
// Node cannot lay out a card's text, so this proves it from the two things that decide it. A data card's height is A + B x (its type size) for fixed content (A the chart and
// borders in px, B the text's share), and the app fits it only where it fits at the compact sizes and at the wide ones. In between it still fits when, for every height h in the band,
//   every data role is at or under the straight line between its two ends (the blend never overshoots the sizes the card is proven at),
// and the second test runs the cards themselves: every height and share of text, kept when it fits at both ends, must fit all the way between. Every floating width the app knows: Mac, and an iPad on its side.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planLayout } from '../src/ui/layout/plan.ts';
import { cardScale, layoutOf, BAND_FROM, BAND_TO } from '../src/ui/layout/card-rules.ts';
import { typeFor } from '../src/ui/layout/device.ts';

const WIDTHS = [1024, 1112, 1180, 1194, 1280, 1366, 1440, 1512, 1728, 1920];
const SAFE = { top: 0, bottom: 0, left: 0, right: 0 };
const roles = ['cap', 'lab', 'body', 'val', 'big'] as const;
const at = (w: number, h: number) => cardScale({ vw: w, vh: h, layout: layoutOf(w, h), part: 'data' });
const roomAt = (w: number, h: number, wh: number): number =>
  planLayout({ n: 'x', w, h, safe: SAFE } as never, [{ id: 'teach', slot: 'words', h: wh }, { id: 'ladder', slot: 'data', h: 9999 }] as never, 'words', 0, false).maxH.data;

test('the blend never overshoots the line between its two ends, for every data role, width and height', () => {
  for (const w of WIDTHS) {
    const a = at(w, BAND_FROM), b = at(w, BAND_TO);
    for (let h = BAND_FROM; h <= BAND_TO; h++) {
      const t = (h - BAND_FROM) / (BAND_TO - BAND_FROM), s = at(w, h);
      for (const r of roles) assert.ok(s[r] <= a[r] + (b[r] - a[r]) * t + 1e-6, `${w}x${h} ${r}: ${s[r]} over the line ${a[r] + (b[r] - a[r]) * t}`);
      const f = typeFor(w, h), fa = typeFor(w, BAND_FROM), fb = typeFor(w, BAND_TO);
      assert.ok(f.data <= fa.data + (fb.data - fa.data) * t + 1e-6 && f.bigNumber <= fa.bigNumber + (fb.bigNumber - fa.bigNumber) * t + 1e-6, `${w}x${h} typeFor`);
    }
  }
});

test('a card that fits at both ends of the band fits at every height between, for every share of its height that scales with the type', () => {
  let tried = 0;
  for (const w of WIDTHS) for (const wh of [0, 150, 249, 330, 520]) {
    const s0 = at(w, BAND_FROM).lab, r0 = roomAt(w, BAND_FROM, wh), r1 = roomAt(w, BAND_TO, wh);
    // c0 is the card's height at 800 px; share p of it grows with the type (text), the rest is fixed (the chart, borders)
    for (let f = 0.3; f <= 1.0001; f += 0.05) for (let p = 0; p <= 1.0001; p += 0.1) {
      const content = (h: number) => r0 * f * ((1 - p) + p * at(w, h).lab / s0);
      if (content(BAND_TO) > r1) continue;   // does not fit at 900 as it is: its own fit (zoom to 12 px, then the half-size last resort) is not the band's doing
      tried++;
      for (let h = BAND_FROM; h <= BAND_TO; h++) assert.ok(content(h) <= roomAt(w, h, wh) + 1, `${w}x${h}, words ${wh}, card ${Math.round(r0 * f)} px, ${Math.round(p * 100)}% text: ${content(h).toFixed(1)} over room ${roomAt(w, h, wh)}`);
    }
  }
  assert.ok(tried > 500, `the sweep covered ${tried} cards`);
});

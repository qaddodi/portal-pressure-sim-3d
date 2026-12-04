// The catheter's two readings each name their own point (capture 94f3447 item 12, Lobule 12 "The wedged pressure reflects the sinusoids"): on the iPhone the FHVP and WHVP tags had slid sideways
// until "WHVP" stood level with the tip's ring and "FHVP" beside the point ahead, while the Mac put each at its own; the leaders end at the vein's wall, so nothing else said which was
// which. Every pair of
// points a wedged catheter makes (a few px to a hundred apart, any angle of the vein, anywhere on the screen), on the iPhone 18 Pro and Pro Max, an iPad and a Mac, placed afresh and kept
// from any earlier
// place: each tag stands at least OWN_MARGIN px nearer its own point than the other's or, where none can, with the other point not level with its words (cath2d/cath-pill.copied.js namesOwn).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tagType, tagSize, placePills, type Reading } from '../src/scene/labels/cath.ts';
import { OWN_MARGIN, namesOwn } from '../src/scene/labels/cath2d/cath-pill.copied.js';

const measure = (t: string, size: number, weight: number, track = 0) => t.length * size * 0.56 * (weight >= 700 ? 1.05 : 1) + track * t.length;
const F: Reading = { kicker: 'FHVP', value: '5.4', unit: 'mmHg', tone: 'free' };
const W: Reading = { kicker: 'WHVP', value: '8.8', unit: 'mmHg', tone: 'wedge' };
const SCREENS = [
  { name: 'iPhone 18 Pro', w: 402, h: 874, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  { name: 'iPhone 18 Pro Max', w: 440, h: 956, safe: { top: 62, right: 0, bottom: 34, left: 0 } },
  { name: 'iPad', w: 1180, h: 820, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  { name: 'Mac', w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
];

test('his iPhone Pro Max capture: the tags kept from an earlier place that stood each beside the other point are placed afresh, each at its own', () => {
  const vp = SCREENS[1]!, t = tagType(vp), fs = tagSize(t, F, measure), ws = tagSize(t, W, measure), band = { x0: 0, y0: 262, x1: 440, y1: 648 };
  // (the capture: the tip's ring at 218, 453 and the point ahead at 163, 484; WHVP stood above its point slid 29 px left, FHVP below the tip slid 28 px right)
  const items = [{ id: 'f', x: 218, y: 453, ...fs, prefer: true, was: { above: false, dx: 28 } }, { id: 'w', x: 163, y: 484, ...ws, prefer: false, was: { above: true, dx: -29 } }];
  const out = placePills(items, band, []);
  for (const [k, o] of out.entries()) {
    const me = items[k]!, other = items[1 - k]!;
    assert.ok(namesOwn(o.x0, o.y0, o.x0 + me.w, o.y0 + me.h, me.x, me.y, other.x, other.y), `${o.id} at ${Math.round(o.x0)}, ${Math.round(o.y0)} stands as near the other point as its own`);
  }
});

test('each reading names its own point for every pair of points, on every screen, placed afresh or kept', () => {
  let pairs = 0;
  const bad: string[] = [];
  for (const vp of SCREENS) {
    const t = tagType(vp), fs = tagSize(t, F, measure), ws = tagSize(t, W, measure), band = { x0: 0, y0: vp.safe.top + 40, x1: vp.w, y1: vp.h - vp.safe.bottom - 60 };
    for (let deg = 0; deg < 360; deg += 15) for (const d of [12, 25, 40, 60, 90]) for (const fx of [0.2, 0.5, 0.8]) for (const fy of [0.3, 0.5, 0.7]) {
      const a = (deg * Math.PI) / 180, tx = vp.w * fx, ty = band.y0 + (band.y1 - band.y0) * fy, ax = tx + Math.cos(a) * d, ay = ty + Math.sin(a) * d;
      for (const was of [null, { f: { above: false, dx: 30 }, w: { above: true, dx: -30 } }, { f: { above: true, dx: -30 }, w: { above: false, dx: 30 } }]) {
        const items = [{ id: 'f', x: tx, y: ty, ...fs, prefer: true, was: was?.f ?? null }, { id: 'w', x: ax, y: ay, ...ws, prefer: false, was: was?.w ?? null }];
        const out = placePills(items, band, []);
        pairs++;
        // (only where some place names both: two points closer than the margin itself have none)
        if (d < OWN_MARGIN * 1.5) continue;
        for (const [k, o] of out.entries()) {
          const me = items[k]!, other = items[1 - k]!;
          if (!namesOwn(o.x0, o.y0, o.x0 + me.w, o.y0 + me.h, me.x, me.y, other.x, other.y))
            bad.push(`${vp.name} ${deg}° ${d} px at ${Math.round(tx)}, ${Math.round(ty)}${was ? ' (kept)' : ''}: ${o.id}`);
        }
      }
    }
  }
  console.log(`${pairs} pairs placed; ${bad.length} with a reading nearer the other point`);
  assert.deepEqual(bad, []);
});

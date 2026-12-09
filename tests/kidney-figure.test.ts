// The Kidney card's Blood picture (Mohammad, 9 Dec 2026: "smoothen the transition between the main veins/artery and branches; also the dotted line around the kidney should not overlap
// it"). The ring was an ellipse that cut the kidney's poles, and its arrows reached the capsule; the branches fanned straight out of the hilum, crossing the other vessel's. Pinned here:
// the ring and every arrow tip stand clear of the capsule at every IAP, the ring is open where the vessels pass, and each vessel's branches stay on its own side of the hilum.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OUTLINE, RING, ringAt, ringArrow, iapRingSvg, kidneyVesselsSvg, TRUNK } from '../src/ui/tests/kidney/kidney-figure.ts';

const dist = (x: number, y: number): number => Math.min(...OUTLINE.map(([a, b]) => Math.hypot(a - x, b - y)));

test('the ring never touches the kidney and its arrows stop short of the capsule, at any IAP', () => {
  for (let deg = RING.open; deg <= 360 - RING.open; deg += 1) {
    const r = ringAt(deg);
    assert.ok(dist(r.x, r.y) >= RING.gap - 0.5, `ring at ${deg}°: ${dist(r.x, r.y).toFixed(1)} from the capsule`);
  }
  for (const iap of [0, 5, 12, 20, 30, 60]) for (const deg of RING.arrows) {
    const r = ringAt(deg), L = ringArrow(iap), d = dist(r.x + r.nx * L, r.y + r.ny * L);
    assert.ok(d >= RING.clear - 0.5, `arrow at ${deg}°, IAP ${iap}: tip ${d.toFixed(1)} from the capsule`);
  }
  assert.ok(ringArrow(20) > ringArrow(5), 'longer as the pressure rises');
  assert.ok(RING.arrows.every((d) => d > RING.open && d < 360 - RING.open), 'every arrow on the ring, none in its opening');
  assert.doesNotMatch(iapRingSvg(0, 0, 1, 8, true), /<ellipse/, 'the ring follows the kidney, not an ellipse');
});

test('each vessel tapers into the sinus and its branches leave along it, the artery\'s above the vein\'s', () => {
  const svg = kidneyVesselsSvg(0, 0, 1, 70, 90);
  assert.equal((svg.match(/class="kd-tr /g) ?? []).length, 2, 'one trunk each');
  const ends = (cls: string) => [...svg.matchAll(new RegExp(`class="kd-br ${cls}" d="M([\\d.]+),([\\d.]+) C([\\d.]+),([\\d.]+)[^"]*L([\\d.]+),([\\d.]+)"`, 'g'))]
    .map((m) => ({ sx: +m[1]!, sy: +m[2]!, c1y: +m[4]!, ey: +m[6]! }));
  const a = ends('kd-br-a'), v = ends('kd-br-v');
  assert.equal(a.length, 3); assert.equal(v.length, 3);
  for (const b of [...a, ...v]) {
    assert.equal(b.sx, TRUNK.to + 1, 'a branch starts at its trunk\'s end');
    assert.equal(b.c1y, b.sy, 'and leaves along the trunk (its first handle level with it): no corner');
  }
  assert.ok(Math.max(...a.map((b) => b.ey)) < Math.min(...v.map((b) => b.ey)), 'every artery branch ends above every vein branch: none crosses');
});

// The Kidney card's Blood picture (Mohammad, 9 Dec 2026: "smoothen the transition between the main veins/artery and branches; also the dotted line around the kidney should not overlap
// it"). The ring was an ellipse that cut the kidney's poles, and its arrows reached the capsule; the branches fanned straight out of the hilum, crossing the other vessel's. Pinned here:
// the ring and every arrow tip stand clear of the capsule at every IAP, the ring is open where the vessels pass, and each vessel's branches stay on its own side of the hilum.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OUTLINE, RING, ringAt, ringArrow, iapRingSvg, kidneyVesselsSvg, TRUNK } from '../src/ui/tests/kidney/kidney-figure.ts';
import { BP, MAP_FLOOR, MAP_LABEL_Y, MAP_LEADER, READING_X, atMmHg, bloodPositions, bloodOf, heroW } from '../src/ui/tests/kidney/derive.ts';
import { BLOOD_NORMAL, WORDS, kidneyView } from '../src/ui/tests/kidney/model.ts';
import { measure } from '../src/ui/charts/measure.ts';

const dist = (x: number, y: number): number => Math.min(...OUTLINE.map(([a, b]) => Math.hypot(a - x, b - y)));

test('the MAP guide and vessel readings stay clear of both perfusion layouts through a pulse and a change of patient', () => {
  assert.equal(MAP_FLOOR, atMmHg(BLOOD_NORMAL.mapMin));
  const healthy = bloodPositions(93, 8);
  assert.ok(healthy.stacked);
  assert.ok((healthy.yA + healthy.yV) / 2 - 22 < MAP_FLOOR, 'centering alone put the first line through the guide');
  let compact = false;
  for (let art = 0; art <= 100; art++) for (let vein = 0; vein <= 100; vein++) {
    const p = bloodPositions(art, vein);
    assert.equal(p.yA, atMmHg(art));
    assert.equal(p.yV, atMmHg(vein));
    assert.ok(p.artAt - 9 + 5 <= MAP_FLOOR - 3, 'artery reading above the guide');
    assert.ok(p.mid - 22 >= MAP_FLOOR + 3, 'perfusion name and number below it, including during their crossfade');
    assert.ok(p.mid + 29 < p.veinAt + 25 - 14, 'both layouts above the vein words');
    assert.ok(p.veinAt + 47 + 5 <= BP.h, 'clear of the foot');
    if (p.stacked) {
      assert.ok(p.mid - 22 >= p.yA + 6 && p.mid + 29 <= p.yV - 7);
    } else compact = true;
  }
  assert.ok(compact);
});

test('the MAP label clears the kidney ring and its leader stays to the right of the readings on phones and wider panes', () => {
  for (let deg = RING.open; deg <= 360 - RING.open; deg++) {
    const r = ringAt(deg);
    assert.ok(BP.Y + r.y > MAP_LABEL_Y + 4);
    assert.ok(BP.X + 100 - r.x > -MAP_LEADER);
  }
  const caption = measure('MAP 65 floor', 14);
  assert.ok(caption + 6 + 5 < MAP_LEADER);
  for (const [art, vein] of [[93, 8], [100, 0], [64, 22], [54, 28], [69, 16], [74, 20], [90, 45]]) {
    const v = kidneyView({ una: 78, own: 78, diu: 0, need: 78, naIn: 88, renin: 1, plasma: 0, interstitial: 0, ascites: 0, netL: 0, inL: 0.63, urineL: 0.56, otherL: 0.07,
      perfMap: art, perfVein: vein, perf: art - vein, rbf: 1 }, 0, false, 5)!;
    const b = v.blood!, p = bloodOf(v);
    const ends = [b.art, b.vein].map((r) => READING_X + measure(r.n, 20, 600) + (r.dir ? 1 + measure('↑', 20, 600) : 0)
      + 4 + measure(r.unit, 13) + 3 + measure(r.range, 13, 400));
    if (!p.stacked) ends.push(22 + heroW(b.perf) + Math.max(...WORDS.perf.split(' ').map((word) => measure(word, 13))));
    for (const width of [295, 310, 320, 322, 360, 480, 640]) assert.ok(Math.max(...ends) < width - MAP_LEADER);
  }
});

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

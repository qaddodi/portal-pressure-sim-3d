import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ringsClaims } from '../src/scene/devices/probes/cover.ts';
import type { Box } from '../src/scene/labels/geometry.ts';

// Capture 52ef8e63 and af88a9c2: the scope's shaft was drawn over the names ("Varices 18.4 mmHg" lost its V behind it). The shaft's rings are claimed as boxes the label solver keeps clear of, like the probe's body.
const env = { project: (v: { x: number; y: number }, o: { x: number; y: number }) => { o.x = v.x; o.y = v.y; } };
const ring = (x: number, y: number, r = 5) => ({ c: { x, y, z: 0 }, r });

test('the shaft is claimed from its first ring to its last, as wide as the tube plus the pad', () => {
  const rings = Array.from({ length: 23 }, (_, i) => ring(100 + i * 10, 200 + i * 4)) as never[];
  const out: Box[] = [];
  ringsClaims(env as never, [{ rings, from: 0, to: 22 }], 1, out, 6, 40);
  assert.ok(out.length >= 4 && out.length <= 12, `${out.length} boxes`);
  const lo = Math.min(...out.map((b) => b.x0)), hi = Math.max(...out.map((b) => b.x1));
  assert.ok(lo <= 100 - 11 && hi >= 320 + 11, 'covers both ends with the tube width and pad');
  for (let i = 0; i < 23; i++) { const x = 100 + i * 10, y = 200 + i * 4; assert.ok(out.some((b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1), `ring ${i} inside a box`); }
});
test('no rings, no claim; a short scope still claims its stretch', () => {
  const out: Box[] = [];
  ringsClaims(env as never, [{ rings: [] as never[], from: 0, to: -1 }], 1, out);
  assert.equal(out.length, 0);
  ringsClaims(env as never, [{ rings: [ring(10, 10), ring(20, 10), ring(30, 10)] as never[], from: 0, to: 2 }], 1, out);
  assert.ok(out.length >= 1);
});

// 3 Dec 2026, "Varices 0.3" stood on the scope's lower shaft: the claim list stopped at 12 boxes, a box per five rings, so only the shaft's top (now faded out with the esophagus) was held. Every VISIBLE stretch of the real
// shaft is claimed at the phone and tablet and desktop sizes, whatever the scale, with room to spare under the cap.
test('the whole visible shaft is claimed on the real way at 402, 440, iPad and Mac', async () => {
  const { scopeWay, workD } = await import('../src/scene/devices/probes/scope.ts');
  const { esoFadeAt } = await import('../src/scene/organs/eso-fade.ts');
  const { TUBE_CLAIM_CAP } = await import('../src/scene/labels/probe-claims.ts');
  const way = scopeWay();
  for (const [name, h] of [['402', 700], ['440', 760], ['iPad', 980], ['Mac', 1100]] as const) {
    const k = h / 600, rings = way.pts.map((p) => ({ c: { x: p[0] * k, y: p[1] * k, z: 0 }, r: 2.2 * k }));
    const D = workD('eus', 'pv', way), last = Math.floor(D / 1.2);
    let first = 0; while (esoFadeAt(way.pts[first]![1]) < 0.15) first++;
    const out: Box[] = [];
    ringsClaims(env as never, [{ rings: rings as never[], from: first, to: last }], 1, out);
    assert.ok(out.length >= 4 && out.length <= TUBE_CLAIM_CAP, `${name}: ${out.length} boxes`);
    for (let i = first; i <= last; i++) {
      const { x, y } = rings[i]!.c;
      assert.ok(out.some((b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1), `${name}: ring ${i} (y2d ${way.pts[i]![1].toFixed(0)}) is claimed`);
    }
    assert.ok(Math.min(...out.map((b) => b.y0)) > way.pts[0]![1] * k, `${name}: nothing claimed in the faded top`);
  }
});

// Catheter slides: the procedure catheter's shaft is claimed by the same function (probes/cover.ts ringsClaims), from where its lead-in has faded in to its tip, and the probe layer writes both into the one list.
test('a catheter shaft is claimed whole from the same function, at 402, 440, iPad and Mac', async () => {
  const { TUBE_CLAIM_CAP } = await import('../src/scene/labels/probe-claims.ts');
  // a route as the procedures draw it: down a vein, bending, 260 rings; its first fifth is the faded lead-in
  for (const [name, h] of [['402', 700], ['440', 760], ['iPad', 980], ['Mac', 1100]] as const) {
    const n = 260, from = 60, rings = Array.from({ length: n }, (_, i) => ({ c: { x: (300 + 40 * Math.sin(i / 30)) * h / 700, y: (40 + i * 1.6) * h / 700, z: 0 }, r: 2 * h / 700 }));
    const out: Box[] = [];
    ringsClaims(env as never, [{ rings: rings as never[], from, to: n - 1 }], 1, out);
    assert.ok(out.length >= 4 && out.length <= TUBE_CLAIM_CAP, `${name}: ${out.length}`);
    for (let i = from; i < n; i++) { const { x, y } = rings[i]!.c; assert.ok(out.some((b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1), `${name}: ring ${i}`); }
  }
});

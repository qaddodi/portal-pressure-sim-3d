// The TIPS stent device ends where the engine ends it, at the cava (review MESH-06, 16 Dec 2026, Mohammad: "extend only the stent along the hepatic vein to the cava").
// The engine's RHV_T is 0.95 of the right hepatic vein; the DRAWING keeps the vein's cut at 0.529 (drawn-junctions.ts). Only the DEVICE goes on, along the vein's own course.
// Run: node --test tests/tips-stent-reaches-cava.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';

await import('../src/scene/anatomy/placed-network.ts');
const { centrelineOf } = await import('../src/scene/vessels/centreline.ts');
const { DRAWN_AT } = await import('../src/scene/drawn-junctions.ts');
const { JUNCTION_ROWS } = await import('../src/engine/hales/portal/topology.js');
const { StentDevice } = await import('../src/scene/devices/stent/stent-device.ts');
const { buildStent } = await import('../src/scene/devices/stent/stent-build.ts');
const { createShared } = await import('../src/scene/materials/cel.ts');
const { Vector3 } = await import('three');

type V = [number, number, number];
const dist = (a: V, b: V): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const UNITS = 300, INSET = 2 / UNITS;

const vein1 = centrelineOf('RHV_IVC_1')!, vein2 = centrelineOf('RHV_IVC')!, tips = centrelineOf('TIPS')!;
/** The engine's RHV_T on the drawn host: 0.95 of the right hepatic vein by length (its two drawn pieces end to end). */
const engineEnd = (): V => {
  const row = JUNCTION_ROWS.find((r) => r.node === 'RHV_T')!, l1 = vein1.length, total = l1 + vein2.length, at = row.at * total;
  return at <= l1 ? (vein1.pointAt(at / l1) as V) : (vein2.pointAt((at - l1) / vein2.length) as V);
};
const stentAt = (s: InstanceType<typeof StentDevice>, a: number, d = 8): V => { const q = s.specFor(null, d).at(a, new Vector3()); return [q.x, q.y, q.z]; };

test('the drawing is as it was: the vein is cut at 0.529 and the shunt tube ends there', () => {
  assert.deepEqual({ ...DRAWN_AT }, { RHV_T: 0.529 });
  assert.ok(dist(tips.pointAt(1) as V, vein2.pointAt(0) as V) < 1e-6, 'the shunt tube still ends at the cut');
  assert.ok(Math.abs(vein1.length / (vein1.length + vein2.length) - 0.529) < 0.002, 'the two drawn pieces still meet at 0.529 of the vein');
});

test('the TIPS stent ends within one vein radius of the engine\'s RHV_T, in the vein (not in the cava)', () => {
  const s = new StentDevice('TIPS', createShared()), spec = s.specFor(null, 8), end = stentAt(s, spec.A);
  const e = engineEnd();
  assert.ok(dist(end, e) < vein2.radiusAt(0.9), `the stent's last point is ${dist(end, e).toFixed(4)} from the engine's end (vein radius ${vein2.radiusAt(0.9).toFixed(4)})`);
  assert.ok(dist(end, e) < 0.005, 'in fact within five thousandths');
  // it is still in the vein: nearer the vein's own centreline than its wall, and short of the vein's mouth
  const u = vein2.nearestU(end);
  assert.ok(dist(end, vein2.pointAt(u) as V) < 0.25 * vein2.radiusAt(u), 'the stent\'s end lies on the vein\'s axis');
  assert.ok(u < 1, 'the stent ends before the vein\'s mouth');
  // and it ended at the shunt's end before: it is past it now
  assert.ok(dist(end, tips.pointAt(1) as V) > 0.15, 'the stent runs well past the shunt tube\'s end');
});

test('the stent\'s axis lies in the lumen end to end: on the shunt, then on the vein, with only the corner rounded (within a quarter of the vein radius)', () => {
  const s = new StentDevice('TIPS', createShared()), spec = s.specFor(null, 8), n = 400;
  let worst = 0, over = 0;
  for (let i = 0; i <= n; i++) {
    const p = stentAt(s, (spec.A * i) / n);
    const dShunt = dist(p, tips.pointAt(tips.nearestU(p)) as V), uv = vein2.nearestU(p), dVein = dist(p, vein2.pointAt(uv) as V);
    const off = Math.min(dShunt, dVein);
    worst = Math.max(worst, off);
    if (off > 0.25 * vein2.radiusAt(uv)) over++;
  }
  assert.equal(over, 0, `the axis leaves both centrelines by more than a quarter radius at ${over} stations (worst ${worst.toFixed(4)})`);
});

test('no wire of the TIPS stent leaves the lumen it lies in (the shunt\'s tube or the vein\'s), at 4, 8 and 12 mm', () => {
  for (const d of [4, 8, 12]) {
    const s = new StentDevice('TIPS', createShared()), spec = s.specFor(null, d), p = buildStent(spec), outside: string[] = [];
    for (const w of p.wires) for (const r of w) {
      const q: V = [r.c.x, r.c.y, r.c.z], inShunt = dist(q, tips.pointAt(tips.nearestU(q)) as V) / tips.radiusAt(tips.nearestU(q));
      const uv = vein2.nearestU(q), inVein = dist(q, vein2.pointAt(uv) as V) / vein2.radiusAt(uv);
      // (the shunt's tube is drawn at the engine's live width: at rest it is the 8 mm one, so only the vein's lumen, which does not change with the stent, is judged past 8 mm)
      if (d > 8 && uv < 0.1) continue;
      if (Math.min(inShunt, inVein) > 1.02) outside.push(`${Math.min(inShunt, inVein).toFixed(2)}`);
    }
    assert.deepEqual(outside.slice(0, 5), [], `${d} mm: ${outside.length} wire stations outside the lumen`);
  }
});

test('the stent\'s course has no kink: the corner where the shunt meets the vein (43 degrees as drawn) is rounded: no more than 15 degrees in one step', () => {
  const s = new StentDevice('TIPS', createShared()), spec = s.specFor(null, 8), n = Math.ceil(spec.A / 0.01);
  const P = Array.from({ length: n + 1 }, (_, i) => stentAt(s, (spec.A * i) / n));
  let turn = 0;
  for (let i = 1; i < n; i++) {
    const a = P[i]!.map((x, k) => x - P[i - 1]![k]!), b = P[i + 1]!.map((x, k) => x - P[i]![k]!);
    const c = (a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!) / (Math.hypot(...a) * Math.hypot(...b));
    turn = Math.max(turn, (Math.acos(Math.min(1, Math.max(-1, c))) * 180) / Math.PI);
  }
  assert.ok(turn < 15, `the sharpest turn over a 0.01 step is ${turn.toFixed(1)} degrees`);
});

test('the portal end and the shunt\'s part are as before: starts 2 units in, the bare stretch is the same length, the DIPS is untouched', () => {
  const s = new StentDevice('TIPS', createShared()), spec = s.specFor(null, 8), c = coursePts();
  const p0 = stentAt(s, 0);
  assert.ok(dist(p0, c[0]!) < INSET * 1.5, 'the stent starts 2 figure units in from the shunt\'s portal end');
  assert.ok(spec.shuntA !== undefined && spec.shuntA < spec.A, 'the bare stretch is a share of the shunt\'s own length');
  const built = buildStent(spec);
  assert.ok(Math.abs(built.bareEnd - spec.shuntA! * 0.25) < 1e-9, `the bare stretch is 2 cm of the shunt's 8 (${built.bareEnd.toFixed(4)})`);
  const dips = new StentDevice('DIPS', createShared()), ds = dips.specFor(null, 8);
  assert.ok(Math.abs(ds.shuntA! - ds.A) < 1e-12, 'the DIPS is its own whole');
  const dc = centrelineOf('DIPS')!, e = ds.at(ds.A, new Vector3());
  assert.ok(dist([e.x, e.y, e.z], dc.pointAt(1) as V) < INSET * 1.5, 'the DIPS stent still ends 2 units in from its own end');
});

function coursePts(): V[] { return Array.from({ length: 21 }, (_, i) => tips.pointAt(i / 20) as V); }

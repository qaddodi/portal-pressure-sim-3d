// The TIPS is never hidden behind a hepatic vein and the cava has no nub without it (Mohammad, 8 Dec 2026: "I don't like that the TIPS is obscured by the middle hepatic vein, can you make the course
// join the hepatic vein earlier at a good angle then end close to the mouth of it in the IVC; also without the TIPS the IVC now has a nub").
//  - Seen from the front, no part of the TIPS (but the last stretch, where it joins the right hepatic vein) lies under or over the middle or the left hepatic vein: their tubes and its do not overlap on screen, so no depth can hide it.
//  - The TIPS ends at the engine table's junction on the right hepatic vein (RHV_T), which lies outside the cava's lumen (tests/hv-ostia.test.ts).
//  - The cava skin that carries the TIPS's mouth is centred on the cava's own junction, not between it and the mouth: with no TIPS the cava's column runs straight (cuts.ts, a run-on pair beside a true junction).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three';

const { PLACED_EDGE_3D, PLACED_NODE_3D } = await import('../src/scene/anatomy/placed-network.ts');
const { centrelineOf } = await import('../src/scene/vessels/centreline.ts');
const { setSmoothJoins, smoothJoinsOn } = await import('../src/scene/vessels/join-mode.ts');
const { CelScene } = await import('../src/scene/scene.ts');
const { SkinSet } = await import('../src/scene/vessels/skin/skin-set.ts');
const { SkinObject } = await import('../src/scene/vessels/skin/skin-object.ts');

type V = readonly number[];
/** How much of the TIPS's end counts as its join with the right hepatic vein (scene units): there it runs beside that vein and its mouth. */
const JOIN_REACH = 0.1;

test('no hepatic vein lies over or under the TIPS in the front view: the middle and left veins\' tubes clear it on screen', () => {
  const t = centrelineOf('TIPS')!, len = t.length;
  for (const id of ['MHV_IVC', 'LHV_IVC']) {
    const v = centrelineOf(id)!;
    let worst = Infinity, at = 0;
    for (let i = 0; i <= 200; i++) {
      const u = i / 200;
      if ((1 - u) * len < JOIN_REACH) continue;
      const p = t.pointAt(u) as V, rT = t.radiusAt(u);
      for (let j = 0; j <= 200; j++) {
        const q = v.pointAt(j / 200) as V, gap = Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!) - rT - v.radiusAt(j / 200);
        if (gap < worst) { worst = gap; at = u; }
      }
    }
    assert.ok(worst > 0, `${id} overlaps the TIPS on screen at ${at.toFixed(2)} of its length (gap ${worst.toFixed(4)})`);
  }
});

test('the TIPS ends at the engine\'s junction on the right hepatic vein, reached at a shallow angle (under 45 degrees) from the way the vein flows', () => {
  const c = PLACED_EDGE_3D.TIPS! as V[], e = c[c.length - 1]!, j = PLACED_NODE_3D.RHV_T!;
  assert.ok(Math.hypot(e[0]! - j[0]!, e[1]! - j[1]!, e[2]! - j[2]!) < 1e-6, 'the TIPS ends at RHV_T');
  const rhv = PLACED_EDGE_3D.RHV_IVC_1! as V[], h = rhv[rhv.length - 1]!, h0 = rhv[rhv.length - 1 - 6]!, t0 = c[c.length - 1 - 6]!;
  const a = [h[0]! - h0[0]!, h[1]! - h0[1]!, h[2]! - h0[2]!], b = [e[0]! - t0[0]!, e[1]! - t0[1]!, e[2]! - t0[2]!];
  const cos = (a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!) / (Math.hypot(a[0]!, a[1]!, a[2]!) * Math.hypot(b[0]!, b[1]!, b[2]!));
  assert.ok(Math.acos(cos) * 180 / Math.PI < 45, `the TIPS meets the vein's flow at ${(Math.acos(cos) * 180 / Math.PI).toFixed(0)} degrees`);
});

test('without the TIPS the cava has no nub: the skin it shares with the TIPS\'s mouth is centred on the cava\'s own junction, and its plain trunk has the cava\'s five arms', () => {
  const was = smoothJoinsOn(); setSmoothJoins(true);
  const scene = new CelScene({ joins: 'old' });
  try {
    const set = new SkinSet({ vessel: (id) => scene.vesselObject(id), stateOf: () => undefined, make: (mesh, axes, arms) => new SkinObject(mesh, arms[0]!, axes, arms), add: (o) => new Group().add(o), remove: () => {}, warn: () => {} });
    set.build(2);
    const node = (set as unknown as { drawn: { node: string }[] }).drawn.map((b) => b.node).find((n) => n.split('+').includes('IVCS'))!;
    const m = set.skinOf(node)!, c = PLACED_NODE_3D.IVCS!;
    assert.ok(Math.hypot(m.junction.J[0] - c[0]!, m.junction.J[1] - c[1]!, m.junction.J[2] - c[2]!) < 1e-6, 'the merged skin is centred on the cava\'s own junction');
    const plain = set.plainOf(node)!;
    assert.deepEqual(plain.junction.arms.map((a) => a.vesselId).sort(), ['IVCS_RA', 'IVC_IS', 'LHV_IVC', 'MHV_IVC', 'RHV_IVC_1']);
  } finally { scene.dispose?.(); setSmoothJoins(was); }
});

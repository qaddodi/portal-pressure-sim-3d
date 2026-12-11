// The Meso-Rex bypass, re-laid (Mohammad, 11 Dec: card 4 = A on the mocks, then "Do it"), and the distal splenorenal shunt's straight run-on (11 Dec: "Shorter stump, smooth run-on",
// then "Build it": it left the splenic vein at 57 degrees, a kink).
// Root cause: its course was the placement's, drawn by hand and pushed about afterwards (placed-network.ts SEWN_ENDS turned it out at its mouth, THE TRACTS CROSS NOTHING pushed it off
// the portal vein), so the bypass hooked off the superior mesenteric vein and braided round the portal vein (258 degrees of turn, bends of 3 of its radii). Now the shunt router lays it
// between its two placed mouths (scripts/gen-sewn-courses.mjs) and the placement lays that course over its own. This checks the table is in step with what it is laid from, and the
// course the figure draws.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEWN_COURSES, SEWN_COURSES_SIG } from '../src/scene/anatomy/sewn-courses.generated.ts';
import { PLACED_EDGE_3D, PLACED_SEWN_MOUTHS } from '../src/scene/anatomy/placed-network.ts';
import { NETWORK_BY_ID } from '../src/scene/vessels/network.ts';
import { bodyGrid, buildOrganFields } from '../scripts/shunt-route/organ-field.ts';
import { KMIN, ORGAN_GRID, RouteSpace, type RouteVessel, type V } from '../scripts/shunt-route/shunt-router.ts';
import { DSRS_FROM_VEIN, DSRS_TO_VEIN, SEWN_RELAID, dsrsRunOn, hostAt, sewnStats, stumpGap } from '../scripts/shunt-route/sewn-route.ts';
import { organMeshes, sewnInputs } from '../scripts/shunt-courses-lib.mjs';

const { vessels, sig } = (await sewnInputs()) as { vessels: RouteVessel[]; sig: string };
const space = new RouteSpace(buildOrganFields(await organMeshes(), bodyGrid(ORGAN_GRID)), vessels);
const skip = new Set(vessels.filter((v) => /^(C\d|S_|TIPS|DIPS|X_|EPI)/.test(v.id)).map((v) => v.id));
const dist = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

test('the table is what the router lays between the placed mouths now (run node scripts/gen-sewn-courses.mjs, then gen-shunt-courses.mjs, when they move)', () => {
  assert.equal(SEWN_COURSES_SIG, sig);
  for (const id of SEWN_RELAID) assert.ok(SEWN_COURSES[id]?.length, `${id} has a course`);
});

test('the figure draws the laid course, from mouth to mouth, where the placement put the mouths', () => {
  for (const id of SEWN_RELAID) {
    const c = SEWN_COURSES[id]!, D = PLACED_EDGE_3D[id]!, net = NETWORK_BY_ID.get(id)!.pts, [a, b] = PLACED_SEWN_MOUTHS[id]!;
    assert.equal(dist(D[0]!, a), 0, `${id} keeps its first mouth`); assert.equal(dist(D.at(-1)!, b), 0, `${id} keeps its last mouth`);
    assert.ok(dist(c[0]!, a) < 1e-4 && dist(c.at(-1)!, b) < 1e-4, `${id}: the table was laid for these mouths`);
    // (every drawn point lies on the laid course: the placement took it, not its own)
    let worst = 0;
    for (const p of net) worst = Math.max(worst, Math.min(...c.map((q) => dist(p, q))));
    assert.ok(worst < 0.006, `${id}: the drawn course strays ${worst.toFixed(4)} off the laid one`);
  }
});

test('each is one clear sweep: no organ, no vessel touched, no tight bend, no back and forth', () => {
  for (const id of SEWN_RELAID) {
    const P = NETWORK_BY_ID.get(id)!.pts as V[], r = NETWORK_BY_ID.get(id)!.radius;
    const q = { hostA: hostAt(space, P[0]!, skip).id, hostB: hostAt(space, P.at(-1)!, skip).id, r };
    const st = sewnStats(space, q, P);
    assert.ok(st.bend >= KMIN, `${id}: tightest bend ${st.bend.toFixed(2)} of its radii`);
    assert.ok(st.vessel >= 0, `${id}: ${st.vessel.toFixed(4)} from a vessel's wall`);
    assert.ok(st.organ >= -0.004, `${id}: ${st.organ.toFixed(4)} into an organ`);
    assert.equal(st.flips, 0, `${id}: its bend changes side ${st.flips} times`);
    assert.ok(st.turn < 150, `${id} turns ${st.turn.toFixed(0)} degrees in all (the Meso-Rex braided through 258)`);
  }
});

test('the distal splenorenal shunt runs straight on from the splenic vein (no kink) and clears the tied stump it runs past', () => {
  const P = NETWORK_BY_ID.get('S_DSR')!.pts as V[], r = NETWORK_BY_ID.get('S_DSR')!.radius;
  const st = sewnStats(space, { hostA: DSRS_FROM_VEIN, hostB: DSRS_TO_VEIN, r }, P, dsrsRunOn(space));
  assert.ok(st.runOn <= 5, `it leaves ${st.runOn.toFixed(1)} degrees off the splenic vein's heading (was 57)`);
  assert.ok(stumpGap(space, P, r) >= 0, `${stumpGap(space, P, r).toFixed(4)} from the stump's wall`);
});

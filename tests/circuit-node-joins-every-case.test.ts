// Mohammad, 30 Nov, "not seamless" at the Varices node and the Iliac node. ROOT CAUSES, each pinned for every vessel the same cause reaches:
//   1. A lane's map radius share (`rkc`, tubes.ts) carried the body's LIVE radius (a varix the shape engorges to twice its calibre) on top of the width circSwell already takes from the engine's diameter: C1a drew 17 px wide beside its drain's 6 px and stopped
//      square at the node. The share is never over 1 now.
//   2. A carried-on end was also sunk and narrowed as if it landed in a host (map-sewn.ts): never, the taper alone joins it.
//   3. An elbow (the Iliac node: the cava's cut end, the Umbilicus vein arriving at 90 degrees) drew each end's round cap across the other's lumen, ink horns: the end holds its ink back inside its mate (mapCapsulesOf).
//   4. The union's host was one disc of the widest radius, covering ground no vessel covers where that vessel ends at the node: now one capsule per meeting vessel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NETWORK } from '../src/scene/vessels/network.ts';
import { COURSES } from '../src/scene/circuit/course.ts';
import { CIRCUIT_MATES } from '../src/scene/circuit/mates.ts';
import { ELBOW_DEG, MAP_CAPSULES, elbowOf, mapCapsulesOf, sewnEnds, weldedEnds } from '../src/scene/circuit/map-sewn.ts';
import { NETWORK_BY_ID } from '../src/scene/vessels/network.ts';
import { REST, coursesOf, bodyTubularOf } from '../src/scene/vessels/shape.ts';
import { buildTubes } from '../src/scene/vessels/tubes-gl.ts';

test('a lane\'s map radius share is never over 1, whatever the shape does to its body radius (every vessel with a map course, a strand engorged to twice its calibre)', () => {
  let checked = 0;
  for (const v of NETWORK) {
    if (!COURSES.has(v.id) || !v.plan) continue;
    for (const s of [REST, { ...REST, spr: 1.6, prs: 1, bead: 0.3 }]) {
      const b = buildTubes(coursesOf(v, s), bodyTubularOf(v, 0), v.radius), rkc = b.geometry.getAttribute('rkc');
      let max = 0;
      for (let i = 0; i < rkc.count; i++) max = Math.max(max, rkc.getX(i));
      assert.ok(max <= 1 + 1e-9, `${v.id}: map radius share ${max}`);
      checked++;
    }
  }
  assert.ok(checked >= 30, `${checked} builds`);
});

test('no end that carries on into a mate is sunk, and every sewn end has a lumen to hold its ink inside, whichever vessels meet there', () => {
  let ends = 0;
  for (const v of NETWORK) {
    if (!COURSES.has(v.id)) continue;
    const m = CIRCUIT_MATES.get(v.id), s = sewnEnds(v), caps = mapCapsulesOf(v);
    for (const e of [0, 1] as const) {
      if (m?.[e]) assert.equal(s?.ends[e] ?? null, null, `${v.id} end ${e} carries on into ${m[e]!.id}: never sunk`);
      if (s?.ends[e]) { assert.ok(caps[e].length <= MAP_CAPSULES); ends++; }
      else if (!m?.[e]) assert.equal(caps[e].length, 0, `${v.id} end ${e}: nothing sewn, nothing carried on: no capsule`);
    }
  }
  assert.ok(ends >= 10, `${ends} sewn ends`);
});

test('every elbow of the map (a carried-on pair that turns more than ELBOW_DEG at its node) holds each end\'s ink back inside its mate, both ends of the pair', () => {
  let elbows = 0;
  for (const [id, m] of CIRCUIT_MATES) {
    const v = NETWORK_BY_ID.get(id)!, caps = mapCapsulesOf(v);
    for (const e of [0, 1] as const) {
      const mm = m[e]; if (!mm) continue;
      const turn = elbowOf(v, e, NETWORK_BY_ID.get(mm.id)!);
      if (turn <= ELBOW_DEG) continue;
      elbows++;
      if (sewnEnds(v)?.ends[e] || weldedEnds().has(`${id}:${e}`)) continue;   // (a skin's own arm is the join there)
      assert.ok(caps[e].length >= 1, `${id} end ${e}: an elbow of ${turn.toFixed(0)} degrees with ${mm.id} has its lumen to hide the cap in`);
    }
  }
  assert.ok(elbows >= 8, `${elbows} elbow ends`);
});

test('every collateral and shunt end that lands in a vessel stands in front of it at the mouth, whatever the tier order does to the rest of its course (C4 and C7 stay behind where they cross, their mouths do not)', async () => {
  const { mouthDepthOf, mapDepthOf } = await import('../src/scene/circuit/map-depth.ts');
  const { permanentEndsByNode } = await import('../src/scene/vessels/skin/inventory.ts');
  const at = permanentEndsByNode(NETWORK);
  let lifted = 0, ends = 0;
  for (const v of NETWORK) {
    if (!COURSES.has(v.id) || v.feeder || !(v.kind === 'collateral' || v.kind === 'shunt')) { assert.deepEqual(mouthDepthOf(v.id), [-1, -1], v.id); continue; }
    const md = mouthDepthOf(v.id);
    [v.from, v.to].forEach((n, e) => {
      const hosts = (at.get(n) ?? []).filter((x) => x.v.id !== v.id && COURSES.has(x.v.id));
      if (!hosts.length) { assert.equal(md[e], -1, `${v.id} end ${e} meets nothing`); return; }
      ends++;
      const top = Math.max(...hosts.map((h) => mapDepthOf(h.v.id)));
      if (md[e] < 0) assert.ok(mapDepthOf(v.id) > top, `${v.id} end ${e} stands behind a host and is not lifted`);
      else { assert.ok(md[e] > top, `${v.id} end ${e} is lifted over every host`); lifted++; }
    });
  }
  assert.ok(ends >= 20 && lifted >= 2, `${ends} ends, ${lifted} lifted`);
  assert.ok(mouthDepthOf('C4').some((z) => z > 0) || mouthDepthOf('C4').every((z) => z < 0));
});

test('every elbow keeps a round cap at each unwelded end (the outer corner is an arc of the tube\'s own radius), and no other end of any vessel gains or loses a cap', async () => {
  const { roundElbowCaps } = await import('../src/scene/circuit/map-sewn.ts');
  let round = 0, other = 0;
  for (const v of NETWORK) {
    if (!COURSES.has(v.id) || !v.plan) continue;
    const b = buildTubes(coursesOf(v, REST), bodyTubularOf(v, 0), v.radius), rkc = b.geometry.getAttribute('rkc');
    const before = Array.from({ length: rkc.count }, (_, i) => rkc.getX(i));
    roundElbowCaps(v, b.geometry, b.runs);
    const m = CIRCUIT_MATES.get(v.id), s = sewnEnds(v), run = b.runs[0]!;
    for (const e of [0, 1] as const) {
      const at = run.capStart + e * run.capCount, mate = m?.[e] ? NETWORK_BY_ID.get(m[e]!.id) : undefined;
      const isElbow = !!mate && !weldedEnds().has(`${v.id}:${e}`) && !s?.ends[e] && elbowOf(v, e, mate) > ELBOW_DEG;
      if (isElbow) {
        const tube = rkc.getX(run.tubeStart + (e ? run.tubular * (run.radial + 1) : 0));
        if (tube > 0) { assert.equal(rkc.getX(at), tube, `${v.id} end ${e}: the cap is the tube's own radius`); round++; }
      } else { assert.equal(rkc.getX(at), before[at], `${v.id} end ${e}: not an elbow, its cap is as it was`); other++; }
    }
  }
  assert.ok(round >= 3 && other >= 20, `${round} round, ${other} untouched`);
});

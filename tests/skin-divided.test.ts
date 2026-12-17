// A divided vein leaves the junction skin while its shunt is in (23 Nov, Mohammad: the Warren shunt "sucks, look at the splenic vein", the portocaval "sucks"). ROOT CAUSE: the skin of the shunt kept the DIVIDED vein as one of its arms, drawn at alpha 0 (arm-twins.ts liveFadeAt: a divided
// vein's start has no fade there): the skin's alpha is the arms' fades blended by weight, so a translucent band lay over the top of the shunt where the vein's capsule ran 9 degrees beside it, ending abruptly at the shunt's seam ring (the fade cut), and the vein's capsule was a lump in the
// run beside the shunt. Now the vein's start is an arm that `leaves` (types.ts) and the skin of that state is the part built without it (plain.ts partOf `leave`), through-paired with the shunt that stands for the rest of the vein. Node only: the real network, the baked skins.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group, type Object3D } from 'three';
import { CelScene } from '../src/scene/scene.ts';
import { setSmoothJoins, smoothJoinsOn } from '../src/scene/vessels/join-mode.ts';
import { findSkinJunctions } from '../src/scene/vessels/skin/inventory.ts';
import { bakedSkins } from '../src/scene/vessels/skin/baked.ts';
import { SkinSet } from '../src/scene/vessels/skin/skin-set.ts';
import { SkinObject, type ArmAxis } from '../src/scene/vessels/skin/skin-object.ts';
import { leavingOf, partOf, partSpecs } from '../src/scene/vessels/skin/plain.ts';
import { THROUGH_DEG } from '../src/scene/vessels/skin/through.ts';
import { foldedTriangles } from '../src/scene/vessels/skin/mesh.ts';
import { NETWORK_BY_ID } from '../src/scene/vessels/network.ts';
import { DIVIDED, divideOf, fitStump, stumpOf } from '../src/scene/vessels/divide.ts';
import { PINCH_W } from '../src/scene/vessels/glsl-shared.ts';
import { DSRS_STUMP } from '../scripts/shunt-route/sewn-route.ts';
import { ORGAN_GRID, RouteSpace, arcOf, type RouteVessel, type V } from '../scripts/shunt-route/shunt-router.ts';
import { bodyGrid, buildOrganFields } from '../scripts/shunt-route/organ-field.ts';
import { organMeshes, sewnInputs } from '../scripts/shunt-courses-lib.mjs';
import { UNITS_PER_SCENE } from '../src/scene/frame2d.ts';
import type { VesselObject } from '../src/scene/vessels/vessel-object.ts';
import { skinKey, membersOf, partKeyOf, partIdsOf, expectedPartKeys, PART_FOLDED } from './skin-names-lib.ts';

let routeSpaceOnce: Promise<RouteSpace> | null = null;
/** The shunt router's space, as the courses were laid in it (built once, only where a test judges a course against the drawn stump). */
const routeSpace = (): Promise<RouteSpace> => routeSpaceOnce ??= (async () => {
  const { vessels } = (await sewnInputs()) as { vessels: RouteVessel[] };
  return new RouteSpace(buildOrganFields(await organMeshes(), bodyGrid(ORGAN_GRID)), vessels);
})();
/** The least gap, wall to wall, between a course `P` (radius `r`) and the divided vein's stump from `from` of the vein's length on: sewn-route.ts stumpGap, with the share given
 *  (that file is part of the courses' signature, tests/sewn-courses.test.ts, so it is not edited to take a parameter). */
function stumpGapFrom(space: RouteSpace, P: readonly V[], r: number, from: number): number {
  const st = space.byId.get(DSRS_STUMP)!, sp = st.pts, ss = arcOf(sp), L = ss[ss.length - 1]!;
  let g = Infinity;
  for (const p of P) for (let k = 0; k < sp.length; k++) if (ss[k]! >= from * L) g = Math.min(g, Math.hypot(p[0] - sp[k]![0], p[1] - sp[k]![1], p[2] - sp[k]![2]) - r - st.radius);
  return g;
}
const on = <T>(f: () => T): T => { const was = smoothJoinsOn(); setSmoothJoins(true); try { return f(); } finally { setSmoothJoins(was); } };

function built(divided: (s: string) => boolean): { scene: CelScene; set: SkinSet; draws: SkinObject[]; axes: Map<SkinObject, readonly ArmAxis[]>; was: boolean } {
  const was = smoothJoinsOn(); setSmoothJoins(true);
  const scene = new CelScene({ joins: 'old' });
  const draws: SkinObject[] = [], axes = new Map<SkinObject, readonly ArmAxis[]>(), parent = new Group();
  const set = new SkinSet({
    vessel: (id) => scene.vesselObject(id), stateOf: () => undefined,
    make: (mesh, ax, arms) => { const d = new SkinObject(mesh, arms[0]!, ax, arms); draws.push(d); axes.set(d, ax); return d; },
    add: (o: Object3D) => parent.add(o), remove: (o: Object3D) => parent.remove(o), warn: () => {},
    baked: bakedSkins, divided,
  });
  set.build(2);
  return { scene, set, draws, axes, was };
}
const done = (b: { scene: CelScene; was: boolean }) => { b.scene.dispose(); setSmoothJoins(b.was); };
const show = (b: { scene: CelScene; set: SkinSet }, id: string, reveal = 1): void => { const o = b.scene.vesselObject(id) as VesselObject; o.group.visible = true; o.setReveal(reveal); o.setDotted(false); };

test('the divided vein\'s CUT END is an arm that LEAVES: SV_MID\'s start at SVD for S_DSR, PV_TRUNK_1\'s at CONF for S_PC, the coronary vein\'s far end at PVT_L for S_DSR, and no other arm of the figure does', () => {
  on(() => {
    const out: string[] = [];
    for (const j of findSkinJunctions()) for (const a of j.arms) if (a.leaves) out.push(`${j.node}:${a.vesselId}@${a.end}->${a.leaves}`);
    assert.deepEqual(out.sort(), ['CONF:PV_TRUNK_1@0->S_PC', 'PVT_L:LGV_CONF@1->S_DSR', 'SVD:SV_MID@0->S_DSR']);
    for (const [shunt, vein, end] of DIVIDED) assert.ok(out.some((o) => o.includes(`:${vein}@${end}->${shunt}`)), `${vein} leaves for ${shunt} at its cut end`);
    // one leaver a junction: a part with the leaving arms out is then the same for any set of growers that holds the shunt
    for (const j of findSkinJunctions()) assert.ok(j.arms.filter((a) => a.leaves).length <= 1, j.node);
  });
});

test('SVD with the shunt: the skin is {V_SPL, S_DSR} (or {V_SPL, S_DSR, C2}), through-paired, one even taper from the vein\'s calibre to the shunt\'s; CONF end-to-side: {SMV_CONF, SV_CONF, S_PC}, no divided arm at all', () => {
  const b = built(() => false);
  try {
    assert.deepEqual(b.set.partFailed.map((m) => m.split(': ')[0]).filter((k) => !PART_FOLDED.some((f) => `${f.skin}:${f.key}` === k)), [], 'every part built but those named in PART_FOLDED (a baked file records a failed part as null, so the live build names it and the baked one is silent)');
    assert.deepEqual(b.set.bulgeOver, [], 'no part bulges past BULGE_MAX');
    // (the skin a node is part of: SVD is a member of the merged skin SV_S+SVD, keyed by both. Its growers, the parts they make and the arms of each are read from the skin's own arms, never typed: a junction row that moves changes them here)
    const svdKey = skinKey(b.set.nodes, 'SVD')!, confKey = skinKey(b.set.nodes, 'CONF')!;
    const svdArms = b.set.skinOf(svdKey)!.junction.arms, confArms = b.set.skinOf(confKey)!.junction.arms;
    const svd = b.set.partsOf(svdKey), conf = b.set.partsOf(confKey);
    const growers = (arms: typeof svdArms): string[] => arms.filter((a) => a.grow).map((a) => a.vesselId);
    assert.ok(growers(svdArms).includes('S_DSR'), 'the Warren shunt is a growing arm of the SVD skin');
    // (a part the rule has but that did not build is NAMED in PART_FOLDED with its reason, never silent: the keys are the rule's, less the named ones, and a named one that builds again fails here so the name goes)
    const folded = PART_FOLDED.filter((f) => f.skin === svdKey).map((f) => f.key);
    assert.deepEqual([...svd.keys()].sort(), expectedPartKeys(svdArms).filter((k) => !folded.includes(k)).sort());
    assert.deepEqual([...conf.keys()], ['3L']);
    // the welded skin (every grower there) is the skin WITHOUT the divided vein's start: the shunt runs straight on from the splenic vein along the stretch it divides, and the two are
    // never drawn together, so no skin holds both (owner's pick, 11 Dec, "Shorter stump, smooth run-on"; skin-set.ts `drawKeep`)
    if (svdArms.some((a) => a.leaves)) {
      const welded = b.set.liveDraws().find((d) => (d as SkinObject).mesh.name === `skin:${svdKey}`)!;
      assert.deepEqual(b.set.armIdsOf(welded), partIdsOf(svdArms, growers(svdArms), true), 'the welded skin has no SV_MID arm');
      assert.ok(![...svd.keys()].some((k) => !k.endsWith('L') && k.split('.').map(Number).some((i) => svdArms[i]!.vesselId === 'S_DSR')), 'no part holds the shunt and the whole vein');
    }
    const idsOf = (n: string, k: string): readonly string[] => b.set.armIdsOf(b.set.partsOf(n).get(k)!.draw);
    const others = growers(svdArms).filter((g) => g !== 'S_DSR');
    // (when the divided vein's start is an arm of the skin (the skin of the shunt alone) it LEAVES while the shunt is in: parts `L`. When a merged skin takes the whole stretch (SV+SVD hides SV_MID, the vein's start, whole), there is no such arm and no `L` part: the skin is read from its own arms)
    const L = svdArms.some((a) => a.leaves), vein = svdArms.find((a) => !a.grow && a.vesselId.startsWith('V_SPL'))!.vesselId;
    if (!L) assert.ok(b.set.hiddenOf(svdKey).includes('SV_MID'), 'no leaving arm: the merged skin hides the divided vein\'s start whole');
    const kShunt = partKeyOf(svdArms, ['S_DSR'], L), kAll = partKeyOf(svdArms, growers(svdArms), L);
    let svdStraight = false;
    assert.deepEqual(idsOf(svdKey, kShunt), partIdsOf(svdArms, ['S_DSR'], L));
    assert.ok(idsOf(svdKey, kShunt).includes(vein) && idsOf(svdKey, kShunt).includes('S_DSR'), 'the splenic vein and the shunt');
    if (svd.has(kAll)) { assert.deepEqual(idsOf(svdKey, kAll), partIdsOf(svdArms, growers(svdArms), true)); assert.ok(['S_DSR', ...others].every((id) => idsOf(svdKey, kAll).includes(id))); }
    assert.deepEqual(idsOf(confKey, '3L'), ['SV_CONF', 'SMV_CONF', 'S_PC']);   // (in the placed junction's arm order: PV_TRUNK_1, SV_CONF, SMV_CONF, S_PC)
    for (const [n, k] of [[svdKey, kShunt], ...(svd.has(kAll) ? [[svdKey, kAll] as const] : []), [confKey, '3L']] as const) {
      const p = b.set.partsOf(n).get(k)!, ax = b.axes.get(p.draw as SkinObject)!;
      assert.ok(!idsOf(n, k).some((id) => id === 'SV_MID' || id === 'PV_TRUNK_1'), `${n} ${k}: the divided vein is not an arm`);
      assert.equal(foldedTriangles(p.mesh.position, p.mesh.normal, p.mesh.index).length, 0, `${n} ${k}: no folded triangle`);
      // the shunt is half of the run it stands for, whatever the growing rule says of a branch
      // (placed anatomy: a shunt carries the run on when it leaves along the vein's line (within THROUGH_DEG of straight); the placed Warren shunt leaves the splenic vein 49 degrees off its line, toward the renal vein below, and the end-to-side
      //  portocaval the splenic vein 39 degrees off. A straight capsule from seam to seam would cut that corner, so those parts are a BEND of the two (each its own capsule, blended): unpaired, and no fold or bulge (above). The 2D shunts ran on the line)
      const sh = idsOf(n, k).indexOf(n === svdKey ? 'S_DSR' : 'S_PC'), vi = idsOf(n, k).indexOf(n === svdKey ? vein : 'SV_CONF');
      const od = (a: ArmAxis): number[] => { const d = [0, 1, 2].map((i) => a.pts[3][i]! - a.pts[2][i]!), l = Math.hypot(d[0]!, d[1]!, d[2]!); return d.map((x) => x / l); };
      const straight = od(ax[sh]!).reduce((t, x, i) => t + x * od(ax[vi]!)[i]!, 0) < -Math.cos((THROUGH_DEG * Math.PI) / 180);
      if (straight) assert.ok(ax[sh]!.mate !== undefined, `${n} ${k}: the shunt is through-paired`);
      else assert.ok(ax[sh]!.mate === undefined && ax[vi]!.mate === undefined, `${n} ${k}: a bend, not a run`);
      if (n === svdKey && k === kShunt) svdStraight = straight;
    }
    // SVD {V_SPL, S_DSR}: outward directions within the through rule (35 degrees of straight), and ONE even taper between the seams (no step): V_SPL's seam radius to the shunt's at its own seam (when the placed shunt runs on the line: above)
    if (!svdStraight) return;
    const p3 = svd.get(kShunt)!, ax = b.axes.get(p3.draw as SkinObject)!;
    const [v, s] = [ax[0]!, ax[1]!];
    assert.equal(v.mate, 1); assert.equal(s.mate, 0);
    const dir = (a: ArmAxis): number[] => { const d = [0, 1, 2].map((i) => a.pts[3][i]! - a.pts[2][i]!), l = Math.hypot(d[0]!, d[1]!, d[2]!); return d.map((x) => x / l); };
    const dot = dir(v)[0]! * dir(s)[0]! + dir(v)[1]! * dir(s)[1]! + dir(v)[2]! * dir(s)[2]!;
    assert.ok(dot < -Math.cos((THROUGH_DEG * Math.PI) / 180), `a through run: outward dot ${dot.toFixed(3)} (within ${THROUGH_DEG} degrees of straight is under ${(-Math.cos((THROUGH_DEG * Math.PI) / 180)).toFixed(3)})`);
    const rv = v.radii[2]!, rs = s.radii[2]!;
    // (the seam radii are the two tubes' own at the cuts, read from the network and not typed: the vein's nominal radius, and the shunt's within a few percent of its own, a tube that tapers thins toward its end)
    const Rv = NETWORK_BY_ID.get(vein)!.radius, Rs = NETWORK_BY_ID.get('S_DSR')!.radius;
    assert.ok(Math.abs(rv - Rv) < 0.01 * Rv && rs <= Rs * 1.01 && rs >= Rs * 0.9, `seam radii ${rv.toFixed(4)} -> ${rs.toFixed(4)} (tubes ${Rv.toFixed(4)}, ${Rs.toFixed(4)})`);
    assert.ok(rs / rv - 1 < 0.09, `an even ${(100 * (rs / rv - 1)).toFixed(1)} % taper`);
    // the run's radius along the straight capsule from V_SPL's seam to the shunt's: monotone from the vein's to the shunt's, never over either (v.radii[0] is the shunt's seam radius, the run's far end)
    let last = rv;
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const rad = v.radii[2]! + (v.radii[0]! - v.radii[2]!) * t;
      assert.ok(rad >= last - 1e-9 && rad <= Math.max(rv, rs) + 1e-9, `taper monotone at ${t.toFixed(2)}`); last = rad;
    }
  } finally { done(b); }
});

test('the skin that is DRAWN follows the vein: with the shunt in and the vein divided it is the part without the vein\'s start, its tube end is left to the stump; a side-to-side portocaval keeps the welded skin and the trunk', () => {
  const flags: Record<string, boolean> = { S_DSR: true, S_PC: true };
  const b = built((s) => !!flags[s]);
  try {
    // (a node is found in the skin it is part of: SVD is a member of SV_S+SVD. The collaterals the skin carries are read from its arms)
    const keyOf = (n: string): string => skinKey(b.set.nodes, n)!;
    const modeOf = (n: string, k?: string) => (k ? (b.set.partsOf(keyOf(n)).get(k)!.draw as SkinObject) : (b.set.liveDraws().find((d) => (d as SkinObject).mesh.name === `skin:${keyOf(n)}`) as SkinObject)).weldOf!();
    const svdArms = b.set.skinOf(keyOf('SVD'))!.junction.arms, growers = svdArms.filter((a) => a.grow).map((a) => a.vesselId), others = growers.filter((g) => g !== 'S_DSR');
    const L = svdArms.some((a) => a.leaves), vein = svdArms.find((a) => !a.grow && a.vesselId.startsWith('V_SPL'))!.vesselId;
    const kShunt = partKeyOf(svdArms, ['S_DSR'], L), kAll = partKeyOf(svdArms, growers, L);
    // (at rest every collateral is drawn: only the shunt is in here; the collaterals of the skin and C2, which keeps the tube's own end, are out)
    for (const c of ['C2', ...others]) (b.scene.vesselObject(c) as VesselObject).group.visible = false;
    show(b, 'S_DSR'); b.set.sync();
    assert.deepEqual(modeOf('SVD', kShunt), [1, 1], 'Warren: the part without SV_MID is the skin in');
    if (L) assert.equal((b.scene.vesselObject('SV_MID') as VesselObject).skinWeld(0), 0, 'the divided vein\'s own start is left to its stump (the cut end is not given to a skin)');
    assert.equal((b.scene.vesselObject(vein) as VesselObject).skinWeld(1), 1, 'the splenic vein\'s other half is welded');
    // (drawn under a hair, before the stump's cut opens, the shunt still stands for the vein's start: no skin holds both, so the skin in is the same and the vein's start is its own tube's end)
    flags.S_DSR = false; b.set.sync();
    assert.deepEqual(modeOf('SVD', kShunt), [1, 1], 'the shunt drawn under a hair: still the part without SV_MID');
    if (L) assert.equal((b.scene.vesselObject('SV_MID') as VesselObject).skinWeld(0), 0);
    flags.S_DSR = true; for (const c of others) show(b, c); b.set.sync();
    assert.deepEqual(modeOf('SVD', b.set.partsOf(keyOf('SVD')).has(kAll) ? kAll : undefined), [1, 1], `with the skin's other growers too (${others.join(', ')}): the shunt, the vein's far half and them`);
    // the portocaval: end-to-side divides the trunk, side-to-side keeps it
    show(b, 'S_PC'); b.set.sync();
    assert.deepEqual(modeOf('CONF', '3L'), [1, 1], 'end-to-side: SMV_CONF, SV_CONF and S_PC');
    flags.S_PC = false; b.set.sync();
    const w = modeOf('CONF');
    assert.deepEqual(w, [1, 1], 'side-to-side: the welded skin with all four arms');
  } finally { done(b); }
});

// The coronary vein a Warren shunt ties (Mohammad, 5 Dec: option A, "cut and tie"): it is cut at its FAR end, where it joins the portal trunk at PVT_L, a skin with no growing arm and a shunt that is no arm of it.
// The same rule as the splenic vein's: while the vein is divided the skin drawn is the one without that arm (the trunk's two pieces alone), and the vein's tube keeps its own tied, round end.
test('PVT_L follows the coronary vein: the whole junction while the Warren shunt is out, the trunk alone (part L) while it divides the vein, and the vein\'s end is its own', () => {
  const flags: Record<string, boolean> = { S_DSR: false };
  const b = built((s) => !!flags[s]);
  try {
    const key = skinKey(b.set.nodes, 'PVT_L')!, parts = b.set.partsOf(key);
    assert.ok(!b.set.partFailed.some((m) => m.startsWith(`${key}:`)), `the part built (${b.set.partFailed.join('; ')})`);
    assert.deepEqual([...parts.keys()], ['L'], 'one part: the skin without the coronary vein');
    assert.deepEqual(b.set.armIdsOf(parts.get('L')!.draw), ['PV_TRUNK_1', 'PV_TRUNK'], 'the trunk\'s two pieces, through');
    const lp = parts.get('L')!, ax = b.axes.get(lp.draw as SkinObject)!;
    assert.equal(foldedTriangles(lp.mesh.position, lp.mesh.normal, lp.mesh.index).length, 0, 'no folded triangle');
    assert.ok(ax[0]!.mate === 1 && ax[1]!.mate === 0, 'the trunk runs through: one capsule from seam to seam');
    const welded = (): SkinObject => b.set.liveDraws().find((d) => (d as SkinObject).mesh.name === `skin:${key}`) as SkinObject;
    const lgv = b.scene.vesselObject('LGV_CONF') as VesselObject;
    b.set.sync();
    assert.deepEqual(welded().weldOf!(), [-1, 0], 'not divided: the whole junction is drawn, every pixel');
    assert.deepEqual((lp.draw as SkinObject).weldOf!(), [1, 0], 'and the part is not');
    assert.equal(lgv.skinWeld(1), 1, 'the coronary vein\'s end is the skin\'s');
    flags.S_DSR = true; b.set.sync();
    assert.deepEqual(welded().weldOf!(), [1, 0], 'divided: the whole junction is not drawn');
    assert.deepEqual((lp.draw as SkinObject).weldOf!(), [-1, 0], 'the trunk alone is');
    assert.equal(lgv.skinWeld(1), 0, 'the coronary vein\'s cut end is its own (the tied, round stump)');
    flags.S_DSR = false; b.set.sync();
    assert.deepEqual(welded().weldOf!(), [-1, 0], 'and back, whole');
    assert.equal(lgv.skinWeld(1), 1);
  } finally { done(b); }
});

test('no arm of the skin that is drawn has a seam alpha of 0 while its tube is drawn: every shunt state, at SVD, CONF and PVT_L', () => {
  const flags: Record<string, boolean> = { S_DSR: true, S_PC: true };
  const b = built((s) => !!flags[s]);
  try {
    for (const dsr of [false, true]) for (const pc of [false, true]) for (const div of [false, true]) {
      flags.S_DSR = div; flags.S_PC = div;
      (b.scene.vesselObject('C2') as VesselObject).group.visible = false;
      for (const [id, on] of [['S_DSR', dsr], ['S_PC', pc]] as const) { const o = b.scene.vesselObject(id) as VesselObject; o.group.visible = on; o.setReveal(1); o.setDotted(false); }
      // the stump is cut where the divide says: the tube's own fade at the divided vein's start is 0 (arm-twins liveFadeAt), which the skin must never carry
      for (const [shunt, vein] of DIVIDED) { const o = b.scene.vesselObject(vein) as VesselObject, on = shunt === 'S_DSR' ? dsr : pc; const [cut, tie, k, end] = stumpOf(shunt, vein, on && div ? 1 : 0, false); o.setStump(cut, tie, k, end); }
      b.set.sync();
      for (const node of ['SVD', 'CONF', 'PVT_L']) {
        const key = skinKey(b.set.nodes, node)!;   // (the skin the node is part of)
        const ids = new Set(b.set.liveDraws().filter((d) => (d as SkinObject).mesh.name === `skin:${key}`).flatMap((d) => b.set.armIdsOf(d)));
        const seams = b.set.seamsOf(ids);
        const parts = [...b.set.partsOf(key).values()].map((p) => p.draw as SkinObject), welded = b.set.liveDraws().find((d) => (d as SkinObject).mesh.name === `skin:${key}`) as SkinObject;
        // (a skin with growers: the welded form in, +1 above 0; one with none (PVT_L): the one drawn whole, -1 at 0, or the welded skin untouched, 0)
        const inDraw = [welded, ...parts].find((d) => (d.weldOf!()[0] === 1 && d.weldOf!()[1] > 0) || (d.weldOf!()[0] === -1 && d.weldOf!()[1] === 0) || d.weldOf!()[0] === 0);
        if (!inDraw) continue;
        for (const a of seams) if (membersOf(key).includes(a.node) && b.set.armIdsOf(inDraw).includes(a.vesselId)) assert.ok(a.fade > 0 || a.presence === 0, `${node} dsr ${dsr} pc ${pc} divided ${div}: ${a.vesselId} is an arm of the skin drawn and its seam alpha is ${a.fade}`);
      }
    }
  } finally { done(b); }
});

test('the stump\'s tie sits on its straight wall: at least the cap and the pinch\'s two widths past the cut, and inside the vein', () => {
  for (const [shunt, vein] of DIVIDED) {
    const d = divideOf(shunt, vein)!, R = NETWORK_BY_ID.get(vein)!.radius * UNITS_PER_SCENE;
    assert.ok(d.tie - d.cut >= R + 2 * PINCH_W - 1e-9, `${vein}: the tie is ${(d.tie - d.cut).toFixed(1)} past the cut, the cap ${R.toFixed(1)} and two pinch widths ${(2 * PINCH_W).toFixed(1)}`);
    assert.ok(d.tie <= (stumpOf(shunt, vein, 1, false)[1]) + 1e-9);
  }
  const pv = divideOf('S_PC', DIVIDED[1]![1])!, sv = divideOf('S_DSR', 'SV_MID')!;
  assert.ok(Math.abs(pv.tie - 50.4) < 0.2, `PV_TRUNK_1 tie ${pv.tie.toFixed(1)}`);
  assert.ok(Math.abs(sv.tie - 57.5) < 0.2, `SV_MID tie ${sv.tie.toFixed(1)}`);
});

test('partOf / partSpecs: the leave part takes the leaving arms out and nothing else; a plan with no leaver has none', () => {
  const arm = (id: string, grow: boolean, leaves?: string) => ({ vesselId: id, end: 1, grow, ...(leaves ? { leaves } : {}) });
  const plan = { junction: { node: 'N', arms: [arm('A', false), arm('V', false, 'S'), arm('S', true), arm('G', true)] }, cuts: [0, 1, 2, 3].map((i) => ({ i })) } as never as Parameters<typeof partOf>[0];
  assert.deepEqual(leavingOf(plan.junction, [2]), [1]);
  assert.deepEqual(leavingOf(plan.junction, [3]), []);
  assert.deepEqual(partSpecs(plan).map((p) => p.key), ['2', '3', '2L', '2.3L']);
  assert.deepEqual(partOf(plan, [2], true)!.keep, [0, 2]);
  assert.deepEqual(partOf(plan, [2, 3], true)!.keep, [0, 2, 3]);
  assert.equal(partOf(plan, [3], true), null, 'no leaver there: no leave part');
  assert.equal(partOf(plan, [2], true)!.junction.node, 'N~with2~leave');
  const flat = { junction: { node: 'M', arms: [arm('A', false), arm('B', false), arm('G', true)] }, cuts: [] } as never as Parameters<typeof partOf>[0];
  assert.deepEqual(partSpecs(flat), []);
  // a leaver whose shunt is NO arm of the skin (the coronary vein at PVT_L, cut by the Warren shunt elsewhere): it leaves with any set of growers, none too, so a skin with no grower has its one part, 'L'
  const far = { junction: { node: 'P', arms: [arm('T1', false), arm('T2', false), arm('C', false, 'X')] }, cuts: [0, 1, 2].map((i) => ({ i })) } as never as Parameters<typeof partOf>[0];
  assert.deepEqual(leavingOf(far.junction, []), [2]);
  assert.deepEqual(partSpecs(far).map((p) => p.key), ['L']);
  assert.deepEqual(partOf(far, [], true)!.keep, [0, 1]);
  assert.equal(partOf(far, [], true)!.junction.node, 'P~plain~leave');
  const farG = { junction: { node: 'Q', arms: [arm('T1', false), arm('T2', false), arm('C', false, 'X'), arm('G', true)] }, cuts: [0, 1, 2, 3].map((i) => ({ i })) } as never as Parameters<typeof partOf>[0];
  assert.deepEqual(partSpecs(farG).map((p) => p.key), ['L', '3L'], 'with a grower: the leave part for none and for it');
  assert.deepEqual(partOf(farG, [3], true)!.keep, [0, 1, 3]);
});

test('the stump lies inside the tube\'s own stretch: its round end and its tie end before the far skin\'s seam, so the skin\'s open ring is never the end (27 Nov: the tied-off splenic vein ended in a flat disc)', async () => {
  // the rule: a stump that overran the seam is brought back so the tie's pinch ends a unit before it; one that fits is left alone
  assert.deepEqual(fitStump(10, 20, 100), [10, 20], 'a stump that fits is not moved');
  const [c, t] = fitStump(45.3, 57.5, 43.1);
  assert.ok(Math.abs(t + PINCH_W - (43.1 - 1)) < 1e-9, `the pinch ends a unit before the seam (tie ${t.toFixed(2)})`);
  assert.ok(Math.abs(45.3 - c - (57.5 - t)) < 1e-9, 'the cut and the tie move together');
  // given the round end, the tie first comes toward the cut until its pinch starts at the round end's foot, and the cut moves back only by what is left: the stump drawn shorter (owner's
  // pick, 11 Dec, "Shorter stump, smooth run-on": the distal splenorenal shunt runs straight on past it)
  const [c2, t2] = fitStump(45.3, 57.5, 43.1, 5.8);
  assert.ok(Math.abs(t2 + PINCH_W - (43.1 - 1)) < 1e-9, 'the pinch still ends a unit before the seam');
  assert.ok(Math.abs(t2 - PINCH_W - (c2 + 5.8)) < 1e-9, `the pinch starts at the round end's foot (cut ${c2.toFixed(2)}, tie ${t2.toFixed(2)})`);
  assert.ok(c2 - c > 3, 'and the stump begins further from the cut end than the cut moved back whole');
  assert.deepEqual(fitStump(10, 20, 100, 5.8), [10, 20], 'a stump that fits is still not moved');
  // the figure: the divided vein's far seam, where the skin takes the vein over, is past the fitted stump (the cap is one radius past the cut, the tie past the cap and the pinch)
  const b = built(() => false);
  try {
    for (const [shunt, vein, end] of DIVIDED) {
      const v = NETWORK_BY_ID.get(vein)!, R = v.radius * UNITS_PER_SCENE, d = divideOf(shunt, vein)!;
      let seam = Infinity;
      // (the seam at the vein's OTHER end, in units from the cut end: a vein cut at its far end reads its start's seam from there)
      const other = end ? 0 : 1;
      for (const j of findSkinJunctions()) for (const a of j.arms) if (a.vesselId === vein && a.end === other) { const m = b.set.skinOf(skinKey(b.set.nodes, j.node) ?? j.node); const k = m?.cuts.find((q) => q.vesselId === vein && q.end === other); if (k) seam = end ? 1 - k.u : k.u; }
      const len = (b.scene.vesselObject(vein) as VesselObject).toon.uniforms.len!.value as number * UNITS_PER_SCENE;
      const [cut, tie] = Number.isFinite(seam) ? fitStump(d.cut, d.tie, seam * len, d.cap) : [d.cut, d.tie];
      if (Number.isFinite(seam)) assert.ok(tie + PINCH_W <= seam * len + 1e-6, `${vein}: the tie's pinch ends at ${(tie + PINCH_W).toFixed(1)}, the skin's seam is at ${(seam * len).toFixed(1)}`);
      assert.ok(tie - cut >= R + PINCH_W - 1e-9, `${vein}: the tie stays past the round end`);
      // the distal splenorenal shunt's course was laid to clear the splenic stump from DSRS_STUMP_FROM of the vein on (scripts/shunt-route/sewn-route.ts): the stump drawn begins there or further
      // (judged on the stump where it is drawn, in units from SVD against the route space's own arc of the vein, not on a typed share of the drawn piece: the figure draws the inferior mesenteric
      //  vein into the splenic vein further along since 3446b4dc7, which moved the fitted cut from 0.47 to 0.39 of it with the course unmoved and still clear)
      if (shunt === 'S_DSR' && end === 0) {
        const space = await routeSpace(), arc = arcOf(space.byId.get(vein)!.pts), drawnFrom = cut / UNITS_PER_SCENE / arc[arc.length - 1]!;
        const gap = stumpGapFrom(space, NETWORK_BY_ID.get('S_DSR')!.pts as V[], NETWORK_BY_ID.get('S_DSR')!.radius, drawnFrom);
        assert.ok(gap >= 0, `${vein}: the course is ${gap.toFixed(4)} from the stump's wall where the stump is drawn (from ${drawnFrom.toFixed(3)} of the vein, SVD end)`);
      }
    }
  } finally { done(b); }
});

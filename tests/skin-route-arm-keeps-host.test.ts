// Mohammad, 9 Dec 2026: "there's a hole in the SVC into the RA" (a small dark dot with a screen-door edge on the
// superior cava, just above the epigastric vein's landing). ROOT CAUSE: the epigastric veins are drawn only
// while the
// umbilical route is open, so their tube has no presence at the skin's seam in every other patient; the skin at
// SVC_E and EPI still shared its pixels with that arm, the cava's pixels near the landing carried some of its
// weight, and the
// skin's presence dither threw those away over a cava tube that is cut away under the skin (skin/arm-keep.ts). A
// route arm that is not there now hands its weight to the arms that stay, as a closed collateral does.
// Pinned here for EVERY skin with a route arm: the rule, the live wiring (SkinSet.sync writes keep from the
// tube's presence), and the pixels (no vertex of the cava's own lumen is dithered, and with the old rule some
// were).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { CelScene } from '../src/scene/scene.ts';
import { setSmoothJoins } from '../src/scene/vessels/join-mode.ts';
import { SkinSet } from '../src/scene/vessels/skin/skin-set.ts';
import { ROUTE_ARMS, armKept, othersThereFor } from '../src/scene/vessels/skin/arm-keep.ts';
import { NEEDS_C3_IDS } from '../src/scene/vessels/network.ts';
import { sd3 } from './skin-gate-lib.ts';

interface Rec { node: string; mesh: any; axes: readonly any[]; keep: boolean[]; setKeep(i: number, on: boolean): void }
function build(): { scene: CelScene; set: SkinSet; draws: Rec[]; done(): void } {
  setSmoothJoins(true);
  const scene = new CelScene(), draws: Rec[] = [], parent = new Group();
  const set = new SkinSet({
    vessel: (id) => scene.vesselObject(id), stateOf: () => undefined,
    make: (mesh, axes) => {
      const d = {
        node: mesh.junction.node, mesh, axes, keep: mesh.junction.arms.map(() => true), object: new Group(),
        setArm() {}, setArc() {}, setPres() {}, setArmCopy() {}, setTransparent() {}, dispose() {},
        setKeep(i: number, on: boolean) { this.keep[i] = on; },
      } as Rec & Record<string, unknown>;
      draws.push(d); return d as never;
    },
    add: (o) => parent.add(o), remove: (o) => parent.remove(o), warn: () => {},
  });
  set.build(2);
  const live = new Set<unknown>(set.liveDraws());   // (a skin made and then planned again with a neighbour is thrown away: only the drawn ones are kept in step)
  return { scene, set, draws: draws.filter((d) => live.has(d)), done: () => (scene as unknown as { dispose?(): void }).dispose?.() };
}

test('the rule: a route arm with nothing at its seam hands its weight on while another arm is there; every other arm keeps it', () => {
  assert.ok(ROUTE_ARMS.has('EPI_SVC') && ROUTE_ARMS.has('EPI_ILI'), 'the epigastric veins are the route arms');
  assert.deepEqual([...ROUTE_ARMS].sort(), [...NEEDS_C3_IDS].sort(), 'one table: the vessels the figure draws only with the umbilical route');
  assert.equal(armKept('EPI_SVC', 0, true), false, 'hidden, the cava is there: its weight goes to the cava');
  assert.equal(armKept('EPI_SVC', 0.4, true), true, 'drawing on: it holds its weight');
  assert.equal(armKept('EPI_SVC', 0, false), true, 'nothing else is there: nothing to hand it to');
  assert.equal(armKept('SVC_RA', 0, true), true, 'a vessel that is always drawn never hands its weight on, whatever its fade');
  const arms = [{ id: 'EPI_ILI', grow: false }, { id: 'EPI_SVC', grow: false }, { id: 'C3', grow: true }];
  assert.equal(othersThereFor(0, arms, [0, 0, 0]), false, 'the epigastric skin with every arm hidden keeps all of them');
  assert.equal(othersThereFor(0, arms, [0, 1, 0]), true);
});

test('SkinSet.sync: with the epigastric veins not drawn, every skin that carries one keeps the cava and drops the route arm; drawn, it keeps all', () => {
  const b = build();
  try {
    const isRoute = (d: Rec, k: number): boolean => ROUTE_ARMS.has(d.mesh.junction.arms[k].vesselId);
    const skins = b.draws.filter((d) => d.mesh.junction.arms.some((a: any) => ROUTE_ARMS.has(a.vesselId)));
    assert.ok(skins.some((d) => d.node === 'SVC_E'), 'the SVC_E skin carries the epigastric vein');
    for (const id of ROUTE_ARMS) b.scene.vesselObject(id)!.group.visible = false;
    b.set.sync();
    for (const d of skins) {
      const arms = d.mesh.junction.arms as { vesselId: string; grow?: boolean }[];
      const always = arms.some((a, k) => !isRoute(d, k) && !a.grow);
      arms.forEach((a, k) => { if (isRoute(d, k) && always) assert.equal(d.keep[k], false, `${d.node}: ${a.vesselId} (not drawn) hands its weight on to the cava`); });
      assert.ok(d.keep.some(Boolean), `${d.node}: never every arm unkept (the weights would have nothing to share)`);
    }
    for (const id of ROUTE_ARMS) b.scene.vesselObject(id)!.group.visible = true;
    b.set.sync();
    for (const d of skins) d.mesh.junction.arms.forEach((_: unknown, k: number) => assert.equal(d.keep[k], true, `${d.node} arm ${k} kept again when the vein is drawn`));
  } finally { b.done(); }
});

test('the pixels: no vertex inside the cava\'s own lumen is dithered once the route arm is not kept (it was, by the arm\'s weight, before)', () => {
  const b = build();
  try {
    let judged = 0;
    for (const d of b.draws) {
      const arms = d.mesh.junction.arms as { vesselId: string }[], route = arms.map((a) => ROUTE_ARMS.has(a.vesselId));
      if (!route.some(Boolean) || route.every(Boolean)) continue;
      const nv = d.mesh.position.length / 3, w = (v: number, i: number): number => (i < 4 ? d.mesh.weight[v * 4 + i]! : d.mesh.weight2[v * 2 + i - 4]!);
      // every route arm hidden: its presence 0, every other arm's 1. The skin's presence at a vertex is the blend of the arms' presences by the weights of the arms that are kept.
      const presAt = (v: number, kept: readonly boolean[]): number => {
        let num = 0, den = 0;
        arms.forEach((_, i) => { if (!kept[i]) return; const p = route[i] ? 0 : 1; num += w(v, i) * p; den += w(v, i); });
        return den > 0 ? num / den : 1;
      };
      const allKept = arms.map(() => true), shipped = arms.map((_, i) => !route[i]);
      let worstOld = 1, worstNow = 1, inside = 0;
      for (let v = 0; v < nv; v++) {
        const p = [d.mesh.position[v * 3]!, d.mesh.position[v * 3 + 1]!, d.mesh.position[v * 3 + 2]!];
        // on or inside the wall of an arm that is drawn (the skin's vertices lie on the surface: within 0.15 of its radius), and not within the route arm's own capsule
        const inHost = d.axes.some((ax: any, i: number) => !route[i] && sd3(ax, p) < 0.15 * ax.radii[0]!), inRoute = d.axes.some((ax: any, i: number) => route[i] && sd3(ax, p) < 0);
        if (!inHost || inRoute) continue;
        inside++; worstOld = Math.min(worstOld, presAt(v, allKept)); worstNow = Math.min(worstNow, presAt(v, shipped));
      }
      if (inside < 50) continue;   // (a skin whose only other arm is a collateral has no cava of its own to dither)
      judged++;
      assert.ok(worstOld < 0.9, `${d.node}: the test bites, with every arm kept the cava's pixels fall to ${worstOld.toFixed(2)} of themselves`);
      assert.ok(worstNow > 0.999, `${d.node}: with the route arm handed on no pixel of the cava is dithered (${worstNow.toFixed(3)})`);
    }
    assert.ok(judged >= 1, 'the SVC_E skin was judged');
  } finally { b.done(); }
});

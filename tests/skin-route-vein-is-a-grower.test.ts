// Mohammad, 9 Dec 2026, a third time: "there's a hole in the SVC into the RA", a round hole in the middle of the SVC at the epigastric vein's landing, wider the further the camera turns to the patient's left. A render of the
// build with the first two fixes (headless, phone size, from the left) showed it growing from a notch to a full disc, inside the skin's band at the landing.
// ROOT CAUSE: the epigastric veins (NEEDS_C3) are permanent tubes in the network but are drawn only while the umbilical route is open, and the skin at the SVC's landing carried EPI_SVC as a PERMANENT arm. The skin mesh is
// one static shape with every arm whole, so with the vein out its mouth stays open in the host's wall: from the side the stub points, you look down it and through the opening onto the atrium behind (the back faces of the
// lumen are culled). A growing arm has the answer built in: the skin comes in with it (weld), and with it out the tubes run on as they are, no mouth anywhere. inventory.ts findSkinJunctions now carries such a vein as a growing
// arm wherever two arms stay to run on without it. Pinned here for EVERY skin that has one: it is a growing arm, and with the route out the skin is not drawn at all, with it open the skin is whole.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group, type Object3D } from 'three';
import { CelScene } from '../src/scene/scene.ts';
import { setSmoothJoins } from '../src/scene/vessels/join-mode.ts';
import { SkinSet } from '../src/scene/vessels/skin/skin-set.ts';
import { SkinObject } from '../src/scene/vessels/skin/skin-object.ts';
import { findSkinJunctions } from '../src/scene/vessels/skin/inventory.ts';
import { NEEDS_C3_IDS } from '../src/scene/vessels/network.ts';

test('a vein drawn only with a route open is a growing arm of every skin that has two arms to run on without it, and a permanent one where it has not', () => {
  setSmoothJoins(true);
  let seen = 0, grown = 0;
  for (const j of findSkinJunctions()) {
    const route = j.arms.filter((a) => NEEDS_C3_IDS.has(a.vesselId)), staying = j.arms.filter((a) => !NEEDS_C3_IDS.has(a.vesselId) && !a.grow);
    for (const a of route) {
      seen++;
      assert.equal(!!a.grow, staying.length >= 2, `${j.node}: ${a.vesselId} grows only where ${staying.length} arms stay`);
      if (a.grow) grown++;
    }
  }
  assert.ok(seen >= 3 && grown >= 1, `${seen} route arms, ${grown} growing`);
});

test('with the route out the skin of its landing is not drawn (the tubes run on whole, no mouth in the wall); with the route open it is whole', () => {
  setSmoothJoins(true);
  const scene = new CelScene({ joins: 'old' }), parent = new Group();
  const set = new SkinSet({
    vessel: (id) => scene.vesselObject(id), stateOf: () => undefined,
    make: (mesh, axes, arms) => new SkinObject(mesh, arms[0]!, axes, arms),
    add: (o: Object3D) => parent.add(o), remove: (o: Object3D) => parent.remove(o), warn: () => {},
  });
  try {
    set.build(2);
    const presence = (scene as unknown as { presence: { set(id: string, goal: 'shown' | 'hidden', instant: boolean): void } }).presence;
    const keys = [...set.nodes].filter((n) => (set.skinOf(n)?.junction.arms ?? []).some((a) => a.grow && NEEDS_C3_IDS.has(a.vesselId)));
    assert.ok(keys.length >= 1, 'a skin carries a route vein as a growing arm');
    for (const goal of ['hidden', 'shown'] as const) {
      for (const id of NEEDS_C3_IDS) presence.set(id, goal, true);
      set.sync();
      for (const k of keys) assert.equal(set.weldOf(k), goal === 'shown' ? 1 : 0, `${k}: weld with the route ${goal}`);
    }
  } finally { scene.dispose(); }
});

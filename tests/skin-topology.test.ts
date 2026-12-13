// The baked skins' TOPOLOGY (13 Dec review, top ten #9 and section 5): every boundary loop of every skin mesh is the seam ring of one of its arms, and every arm's seam ring is a loop. A loop that is no arm's ring is an opening in the surface; an arm whose ring
// is no loop has no tube to meet. tests/skin-live-lib.ts rasterLive judges the pixels of the skin alone and does not model the host's tube cut away under it, which is why it missed the SVC hole twice (HANDOFF, 9 Dec): the opening is a property of the mesh.
// Covers the body's skins (whole, the parts of the growing arms, the plain trunks) and the Circuit's (whole, plain trunks), as the app builds them. Node only. Run: node --test tests/skin-topology.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Group, type Object3D } from 'three';
import { CelScene } from '../src/scene/scene.ts';
import { setSmoothJoins } from '../src/scene/vessels/join-mode.ts';
import { NEEDS_C3_IDS } from '../src/scene/vessels/network.ts';
import { decodeSkins } from '../src/scene/vessels/skin/baked.ts';
import { CircuitSkinSet } from '../src/scene/circuit/skins.ts';
import { PLAIN_MIN_ARMS } from '../src/scene/vessels/skin/plain.ts';
import type { SkinMesh } from '../src/scene/vessels/skin/types.ts';
import { gateSkins } from './skin-gate-lib.ts';
import { strayLoops, withoutArms } from './skin-openings-lib.ts';

/** Every mesh the body draws: each skin whole, each part of its growing arms, each plain trunk. */
function bodyMeshes(): { label: string; mesh: SkinMesh }[] {
  const g = gateSkins();
  try {
    const out: { label: string; mesh: SkinMesh }[] = [];
    for (const s of g.skins) {
      out.push({ label: `body ${s.node}`, mesh: s.mesh });
      for (const p of g.partsOf(s.node)) out.push({ label: `body ${s.node} part ${p.key}`, mesh: p.skin.mesh });
      const plain = g.plain(s.node); if (plain) out.push({ label: `body ${s.node} plain`, mesh: plain.mesh });
    }
    return out;
  } finally { g.done(); }
}

const BAKED_CIRCUIT = new URL('../public/anatomy/circuit-skins.bin', import.meta.url);

/** Every mesh the Circuit draws: each skin whole and each plain trunk. */
function circuitMeshes(): { label: string; mesh: SkinMesh }[] {
  const scene = new CelScene({ joins: 'old' }), parent = new Group();
  try {
    const set = new CircuitSkinSet({
      vessel: (id) => scene.vesselObject(id),
      make: (mesh) => ({ mesh, object: new Group(), setArm() {}, setArc() {}, setPres() {}, setArmCopy() {}, setTransparent() {}, dispose() {} }) as never,
      add: (o: Object3D) => parent.add(o), remove: (o: Object3D) => parent.remove(o), warn: () => {},
      // (the baked file when the container has baked one for this code, else the live build: the same meshes, slower)
      baked: () => (existsSync(BAKED_CIRCUIT) ? decodeSkins(readFileSync(BAKED_CIRCUIT).buffer.slice(0) as ArrayBuffer) : null),
    });
    set.build();
    return set.nodes.flatMap((n) => [{ label: `Circuit ${n}`, mesh: set.skinOf(n)! }, ...(set.plainOf(n) ? [{ label: `Circuit ${n} plain`, mesh: set.plainOf(n)! }] : [])]);
  } finally { scene.dispose(); }
}

setSmoothJoins(true);
const meshes = [...bodyMeshes(), ...circuitMeshes()];

test('every boundary loop of every baked skin is an arm\'s seam ring, every ring is a loop, and no edge is shared by three triangles', () => {
  assert.ok(meshes.length >= 40, `${meshes.length} meshes`);
  const bad = meshes.map(({ label, mesh }) => ({ label, ...strayLoops(mesh) })).filter((r) => r.stray || r.missing || r.bad);
  assert.deepEqual(bad, [], 'meshes with an opening that is no seam ring');
});

test('an arm that is not there leaves its mouth open in the mesh, so only a growing arm may be absent: the SVC landing\'s epigastric vein, taken out of the whole skin, leaves a loop that is no seam ring, in the body and on the Circuit', () => {
  for (const kind of ['body', 'Circuit']) {
    const m = meshes.find((x) => x.label === `${kind} SVC_E`);
    assert.ok(m, `${kind} SVC_E skin`);
    const arm = m.mesh.junction.arms.findIndex((a) => NEEDS_C3_IDS.has(a.vesselId));
    assert.ok(arm >= 0 && m.mesh.junction.arms[arm]!.grow, `${kind}: the epigastric vein is a growing arm`);
    const without = { index: withoutArms(m.mesh, [arm]), seamVerts: m.mesh.seamVerts.filter((_, i) => i !== arm) };
    assert.ok(strayLoops(without).stray >= 1, `${kind}: with the vein gone the wall has a mouth that is no seam ring`);
    // ...so a growing arm's absence is answered by a mesh of the arms that stay, or by none: with fewer than PLAIN_MIN_ARMS the tubes run on
    const stay = m.mesh.junction.arms.length - 1;
    assert.ok(stay < PLAIN_MIN_ARMS || meshes.some((x) => x.label.startsWith(`${kind} SVC_E `) && x.mesh.junction.arms.length === stay), `${kind}: ${stay} arms stay and ${stay < PLAIN_MIN_ARMS ? 'the tubes run on' : 'a mesh of them exists'}`);
  }
});

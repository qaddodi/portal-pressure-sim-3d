// "Still broken: a black hole at the azygos where the arch meets the SVC" (Mohammad, 22 Nov, Schistosomiasis / NCPH). ROOT CAUSE: the skin mesh is one static shape with every arm whole and the host's tube is cut away under it. A growing arm that is not there (the ascending lumbar C9
// at this patient) is left out of the outline (f07a2725), and every arm that IS there held the pixels of its stub out by depth (skin/shaders.ts skinArmPx), so the band dropped them: nothing drew the host's wall behind the stub, a hole of a tenth of the skin's pixels. Measured in node
// by tests/skin-live-lib.ts (the fragment stage's outline rule at the engine's live swells, each pixel's nearest kept fragment): the hold-out is now taken relative to the least-held arm that is there (skinSdPx), so such a pixel is judged by the host's lumen.
// The same cause held at every skin with a growing arm (SVD, CONF, LRV_S, S_PC1/C90, the azygos). Never reverts b9154a0c (the rest capsule), which is right.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { collateralOpen } from '../src/scene/vessels/network.ts';
import { gateSkins } from './skin-gate-lib.ts';
import { closeCamera, rasterLive, swellOf } from './skin-live-lib.ts';
import { skinKeysWithArm } from './skin-names-lib.ts';
import { budgets } from './budgets.ts';

/** The lower cava's wall skin: the skin the portocaval shunt and the lumbar vein both land on, found by its arms (it is the cluster of the table's take-offs along the cava, keyed by their nodes: never typed here). */
const cavaWall = <T extends { node: string; mesh: Parameters<typeof skinKeysWithArm>[0][number]['mesh'] }>(skins: readonly T[]): T => {
  const key = skinKeysWithArm(skins, 'S_PC').find((k) => skinKeysWithArm(skins, 'C9').includes(k));
  assert.ok(key, 'S_PC and C9 are arms of one skin');
  return skins.find((x) => x.node === key)!;
};
const SCREEN = { w: 393, h: 852, dpr: 2, pxPerUnit: 500 } as const;
/** The hold-out ramp these twin tests were written against (0.25 k to k): the patches they pin (heldMin, the lumen rescue, the shade union) are for the whole welded skin as it stands when a part could not be built; with the later ramp (16C, 1 k to 2 k) the stub is held in
 *  sooner and these bites are fewer, so they ask for the ramp they bite on. */
const OLD_RAMP = [0.25, 1] as const;
/** The skin's pixels the live union calls vessel and no fragment is kept at, past what the skin has with every arm there (a sliver of the mesh's outer edge, by design). */
const EXTRA_HOLE_MAX = budgets(import.meta.url).EXTRA_HOLE_MAX;

async function frameOf(preset: string): Promise<{ D: ArrayLike<number>; Q: ArrayLike<number>; Qf: ArrayLike<number> }> {
  const out: { type: string }[] = [], core = createCore((m: { type: string }) => out.push(m));
  await core.handle({ type: 'init' }); await core.handle({ type: 'preset', id: preset, reqId: 1 });
  core.dispose();
  return out.filter((m) => m.type === 'frame').at(-1) as never;
}

test('a growing arm that is not there leaves no hole in its host: every skin, at the live swells of the presets, has no more unpainted vessel than with every arm there', async () => {
  const g = gateSkins();
  try {
    const growing = g.skins.filter((s) => s.mesh.junction.arms.some((a) => a.grow));
    assert.ok(growing.length >= 5, `${growing.length} skins with a growing arm`);
    let judged = 0;
    for (const preset of ['schisto', 'csph', 'budd-chiari', 'cirr-decomp', 'ivc-web']) {
      const fr = await frameOf(preset);
      for (const s of growing) {
        const arms = s.mesh.junction.arms;
        const swell = arms.map((a) => swellOf(fr.D[a.dataIndex]!, a.baseD, a.widthKind));
        const keep = arms.map((a) => (a.grow ? collateralOpen(a.vesselId, fr) : true));
        if (keep.every(Boolean) || !keep.some((k, i) => k && arms[i]!.grow)) continue;   // (none out: nothing to prove; none of the growers there: the plain trunk draws, not this skin)
        const cam = closeCamera(g.scene, SCREEN.w, SCREEN.h, s.mesh.junction.J, SCREEN.pxPerUnit, { yaw: 0.3 });
        const now = rasterLive(s, cam, SCREEN.w, SCREEN.h, SCREEN.dpr, { swell, keep });
        const all = rasterLive(s, cam, SCREEN.w, SCREEN.h, SCREEN.dpr, { swell, keep: keep.map(() => true) });
        judged++;
        assert.ok((now.hole - all.hole) / now.covered <= EXTRA_HOLE_MAX, `${preset} ${s.node}: ${(100 * now.hole / now.covered).toFixed(1)} % of the skin is unpainted vessel (${(100 * all.hole / all.covered).toFixed(1)} % with every arm there)`);
      }
    }
    assert.ok(judged >= 2, `${judged} skin x preset cases judged`);   // (the azygos skin is no longer one of them: its lumbar arm is the arch's start since Plan 16D, so only the cava's wall skin has an arm out at a preset)
  } finally { g.done(); }
});

test('the test bites: with each arm held out on its own (the rule until 22 Nov) the cava wall skin of the Budd-Chiari patient (S_PC out, the lumbar vein there) has pixels unpainted (1 to 2 percent at this zoom, none with the rule)', async () => {
  const g = gateSkins();
  try {
    const s = cavaWall(g.skins), arms = s.mesh.junction.arms, own = await frameOf('budd-chiari'), fr = { ...own, D: Float32Array.from(own.D) };
    // (This is a test of the skin's drawing rule, so its arms are pinned as the Budd-Chiari junction stood when the rule was written: the lumbar vein open at 4.2 mm.
    // Since F-11 (engine 9292fb6, 5 Dec 2026) that patient keeps the lumbar vein shut (concession bcs-lumbar-caudate; it belongs to a caval block), and the IVC web
    // patient, whose lumbar vein is open, opens it too little here to bite (0.6 %).)
    const c9 = arms.find((a) => a.vesselId === 'C9')!;
    fr.D[c9.dataIndex] = Math.max(fr.D[c9.dataIndex]!, 4.24);
    const swell = arms.map((a) => swellOf(fr.D[a.dataIndex]!, a.baseD, a.widthKind));
    const keep = arms.map((a) => (a.vesselId === 'C9' ? true : a.grow ? collateralOpen(a.vesselId, fr) : true));
    assert.equal(keep[arms.findIndex((a) => a.vesselId === 'S_PC')], false, 'S_PC collapsed');
    const cam = closeCamera(g.scene, SCREEN.w, SCREEN.h, s.mesh.junction.J, SCREEN.pxPerUnit, { yaw: 0.3 });
    const old = rasterLive(s, cam, SCREEN.w, SCREEN.h, SCREEN.dpr, { swell, keep }, { absoluteHold: true, noRescue: true, ramp: OLD_RAMP }), now = rasterLive(s, cam, SCREEN.w, SCREEN.h, SCREEN.dpr, { swell, keep });
    assert.ok(old.hole / old.covered > 0.01, `${(100 * old.hole / old.covered).toFixed(1)} % without the fix`);
    assert.ok(now.hole / now.covered < 0.005, `${(100 * now.hole / now.covered).toFixed(1)} % with it`);
  } finally { g.done(); }
});

test('the outline\'s hold-out is relative to the least-held arm that is there', async () => {
  const { SKIN_FS } = await import('../src/scene/vessels/skin/shaders.ts');
  assert.match(SKIN_FS, /heldMin = min\(heldMin, heldOf\[i\]\)/);
  assert.match(SKIN_FS, /\(heldOf\[i\] - heldMin\)/);
});

test('the shade follows the outline: at the Budd-Chiari cava wall skin, the stub pixels the host now draws are shaded from the union of the arms that are there (the all-arm union would flip a cel band at two thirds of them: the ragged pale patch)', async () => {
  const g = gateSkins();
  try {
    const s = cavaWall(g.skins), arms = s.mesh.junction.arms, fr = await frameOf('budd-chiari');
    const swell = arms.map((a) => swellOf(fr.D[a.dataIndex]!, a.baseD, a.widthKind));
    const keep = arms.map((a) => (a.grow ? collateralOpen(a.vesselId, fr) : true));
    const cam = closeCamera(g.scene, SCREEN.w, SCREEN.h, s.mesh.junction.J, SCREEN.pxPerUnit, { yaw: 0.3 });
    const r = rasterLive(s, cam, SCREEN.w, SCREEN.h, SCREEN.dpr, { swell, keep }, { ramp: OLD_RAMP }, { normals: true });
    assert.ok(r.newlyDrawn > 200, `${r.newlyDrawn} stub pixels are drawn in the host's lumen`);
    // (placed only: 0.05. The bite is the fixture's size: the placed cava wall skin's stub meets the host at its own depth and angle, and 74 of its 886 pixels (8 %) would flip a band. That is still a bite; today's skin is 0.15)
    assert.ok(r.newlyDrawnBandFlip / r.newlyDrawn > 0.05, `${r.newlyDrawnBandFlip} of ${r.newlyDrawn} would change cel band if shaded as a stub`);
    const { SKIN_FS } = await import('../src/scene/vessels/skin/shaders.ts');
    assert.match(SKIN_FS, /\* keepOf\(i\)\);/, 'and the shader leaves the arms that are not there out of the shade union');
  } finally { g.done(); }
});

test('a pixel the arms\' screen union calls lumen is never dropped: the stub of the arm that is out at the Budd-Chiari cava wall skin leaves no pixel of the skin unpainted (the black crescent under a landing)', async () => {
  const g = gateSkins();
  try {
    const s = cavaWall(g.skins), arms = s.mesh.junction.arms, fr = await frameOf('budd-chiari');
    const swell = arms.map((a) => swellOf(fr.D[a.dataIndex]!, a.baseD, a.widthKind));
    const keep = arms.map((a) => (a.grow ? collateralOpen(a.vesselId, fr) : true));
    const cam = closeCamera(g.scene, SCREEN.w, SCREEN.h, s.mesh.junction.J, SCREEN.pxPerUnit, { yaw: 0.3 });
    const before = rasterLive(s, cam, SCREEN.w, SCREEN.h, SCREEN.dpr, { swell, keep }, { noRescue: true, ramp: OLD_RAMP }), now = rasterLive(s, cam, SCREEN.w, SCREEN.h, SCREEN.dpr, { swell, keep });
    // (the rule's bite: its fixture was the azygos skin with the lumbar vein out and the narrow varices there, 20 pixels dropped without it; since Plan 16D that skin has one grower and is never drawn with the arm out, and the cava's wall skin drops none without it either, so it is pinned by the source below and by the zero here)
    assert.ok(before.hole <= 25, `${before.hole} pixels without the rule`);
    assert.equal(now.hole, 0, 'none with it');
    const { SKIN_FS } = await import('../src/scene/vessels/skin/shaders.ts');
    assert.match(SKIN_FS, /if \(sdFlat <= -0\.5\) sdPx = sdFlat;/);
    assert.doesNotMatch(SKIN_FS, /\bbool flat\b/, '(flat is a reserved word in GLSL ES 3.00)');
  } finally { g.done(); }
});

test('a pixel of an absent arm\'s stub is not taken for a seam ring: the normal mix reads the raw weights of the arms that are there (wTop), so the shade is the union\'s there, not the stub mesh\'s', async () => {
  const { SKIN_FS } = await import('../src/scene/vessels/skin/shaders.ts');
  assert.match(SKIN_FS, /wTop = max\(wTop, rawW\(i\) \* keepOf\(i\)\)/);
  assert.doesNotMatch(SKIN_FS, /wTop = max\(wTop, wAt\(i\)\)/);
  const g = gateSkins();
  try {
    const s = cavaWall(g.skins), arms = s.mesh.junction.arms, fr = await frameOf('budd-chiari');
    const swell = arms.map((a) => swellOf(fr.D[a.dataIndex]!, a.baseD, a.widthKind));
    const keep = arms.map((a) => (a.grow ? collateralOpen(a.vesselId, fr) : true));
    const cam = closeCamera(g.scene, SCREEN.w, SCREEN.h, s.mesh.junction.J, SCREEN.pxPerUnit, { yaw: 0 });
    const r = rasterLive(s, cam, SCREEN.w, SCREEN.h, SCREEN.dpr, { swell, keep }, { ramp: OLD_RAMP }, { normals: true });
    assert.ok(r.vertexNormalWrongly > 20, `${r.vertexNormalWrongly} pixels of the stub took the mesh's normal as a seam ring before`);
  } finally { g.done(); }
});

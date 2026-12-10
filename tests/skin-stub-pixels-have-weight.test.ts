// Mohammad, 9 Dec 2026, a second time (the build with the first fix still showed it): "there's a hole in the SVC into the RA", a round dark dot in the
// middle of the SVC at the epigastric vein's landing.
// ROOT CAUSE: the skin mesh is one static shape with every arm whole. When an arm is not there (the epigastric vein with no umbilical route, a closed
// collateral) the pixels on its STUB belong to that arm alone, so the
// kept arms' raw weight there is nothing: wAt renormalised it by 1 / max(kept, 1e-4), which leaves nothing to share, so the pixel had no weight, no
// presence (`pres`), and the dither dropped it whole. Seen end-on from the
// side the stub points (a camera turned toward the patient's left) that is a clean round hole in the host, onto the atrium behind; from the front, a
// speckled sliver on the wall. skin/shaders.ts wAt now shares such a
// pixel's weight evenly among the kept arms (gWHole), continuous with the renormalised weights.
// Pinned here in the twin of that rule (skin-live-lib.ts, which models the presence dither): at every skin with an arm that can be absent, the arm left
// out, seen from the stub's side and the other, the vessel the live
// union calls lumen has no unpainted pixel; and the old rule (`oldPres`) does leave them at the SVC's epigastric landing, so the test bites.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { collateralOpen } from '../src/scene/vessels/network.ts';
import { ROUTE_ARMS } from '../src/scene/vessels/skin/arm-keep.ts';
import { gateSkins } from './skin-gate-lib.ts';
import { closeCamera, rasterLive, swellOf } from './skin-live-lib.ts';

async function frameOf(preset: string): Promise<{ D: ArrayLike<number>; Q: ArrayLike<number>; Qf: ArrayLike<number> }> {
  const out: { type: string }[] = [], core = createCore((m: { type: string }) => out.push(m));
  await core.handle({ type: 'init' }); await core.handle({ type: 'preset', id: preset, reqId: 1 });
  core.dispose();
  return out.filter((m) => m.type === 'frame').at(-1) as never;
}

test('an arm that is not there leaves no hole in its host, seen from either side: every skin with such an arm, the arm left out', async () => {
  const g = gateSkins();
  try {
    const fr = await frameOf('healthy');
    const W = 402, H = 874, dpr = 2;
    let judged = 0, bitten = 0;
    for (const s of g.skins) {
      const arms = s.mesh.junction.arms;
      const absentable = arms.map((a) => a.grow || ROUTE_ARMS.has(a.vesselId));
      if (!absentable.some(Boolean) || absentable.every(Boolean)) continue;
      const swell = arms.map((a) => swellOf(fr.D[a.dataIndex], a.baseD, a.widthKind));
      // (every arm that can be absent is left out: a growing arm that is open stays, as in the live frame; a route arm is out, as the healthy patient has it)
      const keep = arms.map((a) => (a.grow ? collateralOpen(a.vesselId, fr) : !ROUTE_ARMS.has(a.vesselId)));
      if (keep.every(Boolean)) continue;
      for (const yaw of [-1, -0.6, 0.6, 1]) {
        const cam = closeCamera(g.scene, W, H, s.mesh.junction.J, 1000, { yaw });
        const now = rasterLive(s, cam, W, H, dpr, { swell, keep }, {});
        const old = rasterLive(s, cam, W, H, dpr, { swell, keep }, { oldPres: true });
        judged++;
        assert.equal(now.hole, 0, `${s.node} at yaw ${yaw}: ${now.hole} pixels of vessel with no skin drawn`);
        if (s.node === 'SVC_E' && yaw < 0) { assert.ok(old.hole > 200, `the old rule left ${old.hole} pixels at the SVC's epigastric landing at yaw ${yaw}`); bitten++; }
      }
    }
    assert.ok(judged >= 4, `${judged} views judged`);
    assert.ok(bitten >= 2, 'the SVC_E skin was seen from its stub side with the old rule');
  } finally { g.done(); }
});

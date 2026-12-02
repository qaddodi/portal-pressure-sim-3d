// The portal triad's walls under a stain (Mohammad picked option A "walls by tissue", 2 Dec 2026): the venule keeps a hairline wall, the arteriole wears a thick muscle coat in the
// stain's muscle colour, the ductule a ring of cuboidal cells beaded by their nuclei; every lumen stays pale (white-vessels.md) and Gross keeps the live colours. One rule for every stain.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Color, type ShaderMaterial, type Vector2 } from 'three';
import { WALL_TISSUE, WALL_TISSUE_HEX, wallTissueRgb, STAIN_KINDS, hnePalette, retPalette, triPalette, stainWeights } from '../src/scene/lobule/trichrome.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { Lobule3D } from '../src/scene/micro3d/lobule3d.ts';

const luma = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
const one = (k: (typeof STAIN_KINDS)[number]) => stainWeights(k, k, 1);

test('the walls by tissue: the muscle coat thickest, the ductule\'s cells beaded by nuclei, the venous wall the thin line', () => {
  assert.equal(WALL_TISSUE.vein.k, 0); assert.equal(WALL_TISSUE.vein.dots, 0);
  // (a coat, not a disc: 0.8 of the radius read as a flat crimson disc, Mohammad 2 Dec "needs a bit of work")
  assert.ok(WALL_TISSUE.muscle.k > 0.25 && WALL_TISSUE.muscle.k <= 0.5, `the muscle coat ${WALL_TISSUE.muscle.k} of the radius`);
  assert.ok(WALL_TISSUE.duct.k > 0.3 && WALL_TISSUE.duct.k <= 0.6);
  assert.equal(WALL_TISSUE.muscle.dots, 0); assert.ok(WALL_TISSUE.duct.dots >= 5);
});

test('every stain has its own tissue colours: muscle deeper than the cords, the ductule\'s nuclei darker than its cells', () => {
  assert.deepEqual(Object.keys(WALL_TISSUE_HEX).sort(), [...STAIN_KINDS].sort());
  const cords = { hne: hnePalette().cyto1, trichrome: triPalette(false).cyto1, reticulin: retPalette().cyto1 };
  for (const k of STAIN_KINDS) {
    const t = wallTissueRgb(one(k));
    assert.ok(luma(t.muscle) < luma(cords[k]) - 0.1, `${k}: the muscle coat reads against the cords`);
    assert.ok(luma(t.nucleus) < luma(t.duct) - 0.15, `${k}: the ductule's nuclei show on its cells`);
  }
  const tri = wallTissueRgb(one('trichrome')).muscle;
  assert.ok(tri[0] > 1.5 * Math.max(tri[1], tri[2]), 'the Trichrome\'s muscle is red (Masson)');
});

test('the Lobule: the arteriole and the ductule wear their tissue under each stain, the venule and the vein the thin line, Gross nothing', async () => {
  const flat = new LobuleView(createShared()), l3 = new Lobule3D(flat, createShared());
  flat.setVisible(true); l3.buildForTest('dark');
  type U = Record<string, { value: unknown }>;
  const inkU = (name: string) => ((l3 as unknown as Record<string, { inkMesh: { material: ShaderMaterial } }>)[name]!.inkMesh.material.uniforms as U);
  const ha = inkU('mouthHa'), bd = inkU('mouthBd'), pv = inkU('mouthPv'), cv = inkU('mouthCv');
  assert.equal(ha.uRetWallK!.value, WALL_TISSUE.muscle.k); assert.equal(bd.uRetWallK!.value, WALL_TISSUE.duct.k);
  assert.equal(pv.uRetWallK!.value, 0); assert.equal(cv.uRetWallK!.value, 0);
  assert.equal(bd.uRetDots!.value, WALL_TISSUE.duct.dots); assert.equal(ha.uRetDots!.value, 0);
  assert.ok((ha.uRetWallR!.value as number) > 0 && (bd.uRetWallR!.value as number) > 0, 'each wall knows its mouth\'s radius');
  const n = bd.uRetNCen!.value as number, cen = bd.uRetCen!.value as Vector2[];
  assert.ok(n >= 1, 'the ductules\' centres are set');
  for (let i = 0; i < n; i++) assert.ok(cen[i]!.length() > 0, `ductule ${i} has its own centre`);
  const real = performance.now.bind(performance); let fake = real(), t = 1000;
  const frame = () => { t += 50; fake += 50; flat.update(t); l3.update(true, 0, t, 1, false); };
  performance.now = () => fake;
  const on = () => (ha.uRet!.value as number);
  try {
    frame();
    // (the Trichrome first: in node the strands are not repainted, so a stain comes on from Gross only in the strands' first painting, the Trichrome's; the others cross from it)
    for (const k of ['trichrome', 'hne', 'reticulin'] as const) {
      flat.setLayers({ trichrome: k === 'trichrome', hne: k === 'hne', reticulin: k === 'reticulin' });
      // (a stain waits for its strands' painting, which may finish off the frame loop: step until it is on, or 200 frames)
      for (let i = 0; i < 200 && !(on() === 1); i++) { frame(); await new Promise((r) => setTimeout(r, 5)); }
      assert.equal((ha.uRet!.value as number), 1, `${k}: on`);
      // (the stains' shares on screen, as the Lobule holds them: one stain, or a crossing)
      const sh = String((l3 as unknown as { triShare: string }).triShare).split(',').map(Number);
      const want = wallTissueRgb({ hne: sh[0]!, trichrome: sh[1]!, reticulin: sh[2]! }), close = (c: Color, v: readonly number[]) => Math.abs(c.r - v[0]!) + Math.abs(c.g - v[1]!) + Math.abs(c.b - v[2]!) < 1e-6;
      assert.ok(close(ha.uRetHull!.value as Color, want.muscle), `${k}: the arteriole's coat is the stain's muscle`);
      assert.ok(close(bd.uRetHull!.value as Color, want.duct), `${k}: the ductule's cells`);
      assert.ok(close(bd.uRetDotC!.value as Color, want.nucleus), `${k}: the ductule's nuclei`);
      assert.ok(close(pv.uRetHull!.value as Color, want.vein), `${k}: the venule keeps the dark line`);
    }
    flat.setLayers({ trichrome: false, hne: false, reticulin: false });
    for (let i = 0; i < 40; i++) frame();
    assert.equal(ha.uRet!.value, 0, 'Gross: the live vessels, no tissue walls');
  } finally { performance.now = real; }
});

import { STATION_R, stationR } from '../src/scene/lobule/captions.ts';
import { BD_K, DISC_R, HA_K } from '../src/scene/lobule/widths.ts';
import { MICRO_INK_FS, MICRO_INK_VS } from '../src/scene/micro3d/cel3d.ts';

test('under a stain the names clear each triad vessel as drawn, wall and all, so no leader runs under the arteriole\'s coat; Gross is as it was', () => {
  for (const k of ['triad', 'cv', 'lymph', 'sin', 'ha', 'bd'] as const) assert.equal(stationR(k, false), STATION_R[k], `${k}: Gross unchanged`);
  assert.ok(Math.abs(stationR('ha', true) - DISC_R.ha * HA_K * (1 + WALL_TISSUE.muscle.k)) < 1e-12, 'the arteriole as drawn, with its coat');
  assert.ok(Math.abs(stationR('bd', true) - DISC_R.bd * BD_K * (1 + WALL_TISSUE.duct.k)) < 1e-12, 'the ductule as drawn, with its cells');
  for (const k of ['triad', 'cv', 'lymph', 'sin'] as const) assert.equal(stationR(k, true), STATION_R[k], `${k}: a thin wall, nothing added`);
});

test('the wall is drawn from its own centre in screen px: round nuclei and layers hold at every zoom and pixel ratio', () => {
  for (const v of ['varying vec2 vWallC;', 'varying float vWallR;', 'varying float vWallW;']) { assert.ok(MICRO_INK_VS.includes(v) && MICRO_INK_FS.includes(v), v); }
  assert.ok(MICRO_INK_FS.includes('gl_FragCoord.xy / max(uMicroDpr, 1.0) - vWallC'), 'device px to CSS px, from the wall\'s centre');
});

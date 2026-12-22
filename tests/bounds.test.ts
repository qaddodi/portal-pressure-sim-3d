// GFX-12: culling for the meshes whose vertex stage moves them (src/scene/bounds.ts). The keeper pads each geometry's bounding sphere by what the shader can add, and the numbers it pads with are held to the
// shaders here. Also the ratchet: how many meshes still switch culling off by hand, and why.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { BufferAttribute, BufferGeometry, Frustum, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three';
import { BoundsKeeper, ORGAN_FIGURE_UNITS, RUN_ON_PX, SWELL_MAX, SWELL_MIN, TUBE_EDGE_PX, organDisplacement, tubeDisplacement } from '../src/scene/bounds.ts';
import { ORGAN_INK_VS } from '../src/scene/organs/organ-shader.ts';
import { VESSEL_VS, TUBE_SAG } from '../src/scene/vessels/shaders.ts';
import { SWELL_OF_GLSL } from '../src/scene/vessels/glsl-shared.ts';
import { SHADOW_PX } from '../src/scene/vessels/cel-ink.ts';
import { CEL_STYLE } from '../src/scene/cel-style.ts';
import { CelScene } from '../src/scene/scene.ts';

const ball = (r: number): Mesh => {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([r, 0, 0, -r, 0, 0, 0, r, 0, 0, -r, 0, 0, 0, r, 0, 0, -r]), 3));
  return new Mesh(g, new MeshBasicMaterial());
};
const live = (inflate = 0, hiPx = 0) => ({ inflate: { value: inflate }, hiPx: { value: hiPx } });
const cam = (z: number): PerspectiveCamera => { const c = new PerspectiveCamera(14, 1, 0.1, 100); c.position.set(0, 0, z); c.updateMatrixWorld(); return c; };

test('the shaders\' own maxima are the numbers the keeper pads with: the swell clamp, the line, the band, the run-on, the figure\'s units', () => {
  const clamp = `clamp(w1 / w0, ${SWELL_MIN.toFixed(1)}, ${SWELL_MAX.toFixed(1)})`;
  assert.ok(VESSEL_VS.includes(clamp), 'the tube\'s own swell clamp');
  assert.ok(SWELL_OF_GLSL.includes(`clamp(m1 / m0, ${SWELL_MIN.toFixed(1)}, ${SWELL_MAX.toFixed(1)})`), 'the swell of a mate and of a skin arm');
  assert.ok(VESSEL_VS.includes(`const float RUN_ON_PX = ${RUN_ON_PX}`), 'the run-on');
  assert.equal(TUBE_EDGE_PX, CEL_STYLE.LINE_MAX + SHADOW_PX + RUN_ON_PX);
  assert.ok(VESSEL_VS.includes('shadowPx * wpcV / vU') && VESSEL_VS.includes('(inflate + radius * rkE * (swell * narrowK - 1.0) + inkW + shW + (lumenW + inkW + shW) *'), 'the displacement the pad is derived from');
  assert.ok(TUBE_SAG > 0 && TUBE_SAG < 0.1);
  assert.ok(ORGAN_INK_VS.includes(`* ${ORGAN_FIGURE_UNITS}.0;   // the figure's units under one CSS px here`), 'the organ hull\'s units');
  assert.ok(ORGAN_INK_VS.includes('w += 1.0 / max(dpr, 1.0)') && ORGAN_INK_VS.includes('(px + hiOn * hiPx) / max(wpc, 1e-6)'), 'the organ hull\'s width');
});

test('a registered geometry\'s sphere is its rest sphere plus the world reach plus the pixel reach at its depth; culling comes on at registration', () => {
  const k = new BoundsKeeper(), m = ball(1);
  m.frustumCulled = false;
  k.add(m, { world: () => 0.25, px: () => 10, mapMoves: false });
  assert.equal(m.frustumCulled, true);
  const c = cam(10);
  k.update(c, 800, 0);
  const perPx = (2 / c.projectionMatrix.elements[5]!) / 800 * 1.5;   // scene units under one CSS px per unit of depth, with the keeper's slack
  const want = 1 + 0.25 + 10 * perPx * (10 + 1);
  assert.ok(Math.abs(m.geometry.boundingSphere!.radius - want) < 1e-9, `${m.geometry.boundingSphere!.radius} vs ${want}`);
  // nearer, the same pixels are fewer scene units
  c.position.set(0, 0, 3); c.updateMatrixWorld(); m.updateMatrixWorld(); k.update(c, 800, 0);
  assert.ok(m.geometry.boundingSphere!.radius < want);
});

test('a mesh that moves onto the map in the Circuit is never culled while the Circuit is on, and is culled again on the body', () => {
  const k = new BoundsKeeper(), a = ball(1), b = ball(1);
  k.add(a, { world: () => 0, px: () => 0, mapMoves: true }); k.add(b, { world: () => 0, px: () => 0, mapMoves: false });
  k.update(cam(10), 800, 0.001);
  assert.equal(a.frustumCulled, false); assert.equal(b.frustumCulled, true);
  k.update(cam(10), 800, 0);
  assert.equal(a.frustumCulled, true);
});

test('a geometry swapped after registration is drawn, never culled by a stale sphere; a recomputed rest sphere is followed; remove lets go', () => {
  const k = new BoundsKeeper(), m = ball(1);
  k.add(m, { world: () => 0.5, px: () => 0, mapMoves: false });
  k.update(cam(10), 800, 0);
  assert.equal(m.geometry.boundingSphere!.radius, 1.5);
  // the points moved and the sphere was computed again: the new rest shape is what is padded
  (m.geometry.getAttribute('position') as BufferAttribute).setX(0, 3); m.geometry.computeBoundingSphere();
  const r0 = m.geometry.boundingSphere!.radius;
  k.update(cam(10), 800, 0);
  assert.ok(Math.abs(m.geometry.boundingSphere!.radius - (r0 + 0.5)) < 1e-9);
  m.geometry = ball(2).geometry;
  k.update(cam(10), 800, 0);
  assert.equal(m.frustumCulled, false);
  k.remove(m); assert.equal(k.stats.meshes, 0);
});

test('a tube\'s reach is the shader\'s: inflate, the swell at its most, the facet sag, and the line, the band and the picked line in px', () => {
  const R = 0.02, d = tubeDisplacement(R, live(0.01, 1.6));
  assert.ok(Math.abs(d.world() - (0.01 + R * (SWELL_MAX - 1) + R * SWELL_MAX * TUBE_SAG)) < 1e-12);
  assert.ok(Math.abs(d.px() - (TUBE_EDGE_PX + 1.6) * (1 + TUBE_SAG)) < 1e-12);
  assert.equal(d.mapMoves, true);
  const o = organDisplacement({ uniforms: { px: { value: 1.1 }, hiPx: { value: 0 } } } as never, { uniforms: { px: { value: 9 } } } as never);
  assert.ok(Math.abs(o.world() - 9 / ORGAN_FIGURE_UNITS) < 1e-12 && o.px() >= 1 && !o.mapMoves);
});

test('in the scene: vessels, their shadow, veil and glow, the body\'s skins and the organs\' hulls are culled by padded spheres, and the Circuit draws them whole', () => {
  const s = new CelScene();
  s.scene.updateMatrixWorld();
  const c = s.rig.camera;
  c.updateMatrixWorld();
  s.shared.bounds.update(c, 800, 0);
  const st = s.shared.bounds.stats;
  assert.ok(st.meshes > 400, `${st.meshes} registered`);
  assert.equal(st.culling, st.meshes, 'on the body every one is left to the frustum');
  // a camera close on the spleen's vein: most of the registered meshes are off the screen and are skipped, the vein itself is not
  const near = new PerspectiveCamera(14, 1, 0.05, 100);
  const vein = s.vessels.find((o) => o.edge?.id === 'V_SPL')!;
  const p = new Vector3(); vein.toonMesh.geometry.boundingSphere!.center.clone().applyMatrix4(vein.toonMesh.matrixWorld).toArray();
  p.copy(vein.toonMesh.geometry.boundingSphere!.center).applyMatrix4(vein.toonMesh.matrixWorld);
  near.position.set(p.x, p.y, p.z + 1.2); near.lookAt(p); near.updateMatrixWorld();
  s.shared.bounds.update(near, 800, 0);
  const fr = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(near.projectionMatrix, near.matrixWorldInverse));
  let drawn = 0, skipped = 0;
  s.scene.traverse((o) => { const m = o as Mesh; if (m.isMesh && m.frustumCulled) { if (fr.intersectsObject(m)) drawn++; else skipped++; } });
  assert.ok(fr.intersectsObject(vein.toonMesh), 'the vein in view is drawn');
  assert.ok(skipped > drawn, `at a close shot most culled meshes are off the screen (${skipped} skipped, ${drawn} drawn)`);
  // the Circuit: the vertices stand on the map, so nothing that moves there is culled
  s.shared.bounds.update(near, 800, 0.5);
  assert.ok(s.shared.bounds.stats.culling < st.meshes / 2, `${s.shared.bounds.stats.culling} of ${st.meshes} still culled with the Circuit on (the organs' hulls only)`);
  s.dispose();
});

// The ratchet: a mesh that switches culling off by hand is a mesh nobody has asked what its stage can add. A file may not gain one; when a count drops, lower it here.
const OFF: Record<string, { n: number; why: string }> = {
  'circuit/map-layer.ts': { n: 2, why: 'the map plate and dots stand on the Circuit\'s own plane, placed by their vertex stage' },
  'circuit/resistors.ts': { n: 1, why: 'drawn on the map: lines whose vertices are the map\'s own' },
  'devices/contact-shadow.ts': { n: 1, why: 'a quad the vertex stage places from the device' },
  'devices/device-object.ts': { n: 1, why: 'device parts bend and widen in their vertex stage (a catheter\'s bend, stripes, the fat)' },
  'devices/probes/doppler-probe.ts': { n: 1, why: 'a beam rebuilt every frame' },
  'devices/probes/fibro-probe.ts': { n: 1, why: 'a beam rebuilt every frame' },
  'devices/probes/scope.ts': { n: 2, why: 'the fan and the tip\'s light are rebuilt every frame' },
  'disease/ascites.ts': { n: 1, why: 'the hull is pushed by the volume' },
  'disease/bleed.ts': { n: 1, why: 'the geometry moves every frame' },
  'disease/embol-marks.ts': { n: 1, why: 'small marks placed by their vertex stage' },
  'disease/landmarks.ts': { n: 1, why: 'a ribbon laid per step' },
  'disease/scope-ring.ts': { n: 1, why: 'a ring placed by its vertex stage' },
  'disease/weep.ts': { n: 2, why: 'the liver\'s dew and its trails: their position attribute is empty, the vertex stage places every quad on the liver\'s edge from its own attributes' },
  'glow-fx.ts': { n: 2, why: 'full-screen quads' },
  'highlight.ts': { n: 1, why: 'the pick\'s normal mesh shares a vessel\'s displaced geometry' },
  'lobule/dew.ts': { n: 3, why: 'the lobule\'s dew, its trails (an empty position attribute) and its wash: the vertex stage places them in the lobule\'s warped plane' },
  'lobule/hepatocyte-plate.ts': { n: 1, why: 'instanced cells placed by their vertex stage' },
  'lobule/mark.ts': { n: 2, why: 'a ribbon laid per mark, and the unit\'s ink: a quad the vertex stage scales to the unit\'s plate (geometry.ts units)' },
  'materials/prototypes.ts': { n: 2, why: 'the program prototypes: drawn once so every program compiles, never culled' },
  'materials/warm.ts': { n: 4, why: 'the warm-up passes: drawn so every program compiles and every hidden draw state builds its pipeline (PipelineWarmer, DrawAhead), never culled' },
  'micro3d/cel3d.ts': { n: 2, why: 'instanced micro parts placed by their vertex stage' },
  'micro3d/lobule3d.ts': { n: 1, why: 'the marks plate' },
  'organs/glow-mask.ts': { n: 1, why: 'the mask reads the organ\'s own window; same geometry, its sphere is the organ\'s' },
  'post-aa.ts': { n: 1, why: 'a full-screen quad' },
  'post-dof.ts': { n: 1, why: 'full-screen quads' },
  'shunt-guide.ts': { n: 1, why: 'a quad scaled to the pointer every frame' },
  'vessels/skin/skin-object.ts': { n: 2, why: 'the Circuit\'s own skins stand on the map\'s widths, which have no bound; the body\'s are registered' },
  'vessels/suture.ts': { n: 1, why: 'the vertex stage places the suture' },
};

function files(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) files(p, out); else if (/\.(ts|tsx)$/.test(n)) out.push(p); }
  return out;
}

test('ratchet: a file may not gain a hand-set `frustumCulled = false` (register the mesh with the keeper, or add it here with its reason); when a count drops, lower it', () => {
  const found: Record<string, number> = {};
  for (const f of files('src/scene')) {
    const n = (readFileSync(f, 'utf8').match(/\.frustumCulled = false/g) ?? []).length;
    if (n) found[f.slice('src/scene/'.length)] = n;
  }
  for (const [f, n] of Object.entries(found)) {
    assert.ok(OFF[f], `${f} switches culling off by hand (${n}): register it with BoundsKeeper (src/scene/bounds.ts) or give the reason in this table`);
    assert.ok(n <= OFF[f]!.n, `${f}: ${n} switches, the table allows ${OFF[f]!.n}`);
  }
  for (const [f, e] of Object.entries(OFF)) assert.equal(found[f] ?? 0, e.n, `${f} has ${found[f] ?? 0} now; lower the table (${e.why})`);
});

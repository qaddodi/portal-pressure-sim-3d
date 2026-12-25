// 20 Nov, Mohammad: the organ edges are jagged and the cirrhotic liver "really looks rough"; he wants it "more cartoony and less dramatic and not flat".
// Root causes pinned here: (A) the organ shade steps were cut by the mesh's own per-vertex normal (shadeN is the smoothed one); (C) the outline hull's outer edge had no coverage ramp where the canvas has no
// multisampling (since replaced, 24 Dec, below); the baked bands were hard-quantised (stair-stepped once sampled) and the nodule dome had a vertical wall (a serrated rim): cel15, the one look kept, eases both.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ORGAN_VS, ORGAN_INK_VS, ORGAN_FS } from '../src/scene/organs/organ-shader.ts';
import { INK_FS } from '../src/scene/materials/shaders.ts';
import { ORGAN_MESHES, organsReady, setOrganData } from '../src/scene/organs/meshes.ts';
import { ringDistance, refineRim, smoothSilhouette } from '../src/scene/organs/contour.ts';
import { prepareOrgans } from '../src/scene/organs/prepare.ts';
import { INFLATED_IDS } from '../src/scene/organs/placed-map.ts';
import { CEL, surfaceAt, rimDomeAt, bake, TEX_PW, TEX_PH } from '../src/scene/organs/liver-texture.ts';
import { sceneSource } from './helpers/scene-source.ts';

const file = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
setOrganData(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);

test('A: the shade steps are cut by the smoothed normal, mixed in by shadeK (the gut keeps its own)', () => {
  assert.match(ORGAN_VS, /attribute vec3 shadeN;/);
  assert.match(ORGAN_VS, /uniform float shadeK;/);
  assert.match(ORGAN_VS, /normalize\(mix\(normal, shadeN, shadeK\)\)/);
  assert.match(ORGAN_VS, /vN = normalize\(normalMatrix \* sn\)/);
});

// 24 Dec 2026: the ramp by rows from the FRONT silhouette broke into steps and specks once the figure turned, so the edge is the target's job (MSAA, or FXAA on an iPhone, post-aa.ts)
test('C: no outline is faded by rows from the front view\'s rim: it must hold while the figure turns', () => {
  assert.doesNotMatch(ORGAN_INK_VS, /ringD|vRd/);
  assert.doesNotMatch(INK_FS, /ringD|vRd|dFdx|dFdy|INK_SEAT/);
});

test('A: an inflated organ is shaded by its own smooth normals, at both levels: averaging them over uneven triangles cut saw-tooth shade edges', async () => {
  await organsReady;
  const b = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
  setOrganData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  await organsReady;
  const made = prepareOrgans(ORGAN_MESHES).filter(([id]) => INFLATED_IDS.includes(id) && id !== 'stomach');   // (the stomach's antrum is turned round the funnel's axis on purpose)
  assert.ok(made.length >= 4, `inflated organs checked: ${made.map(([id]) => id).join()}`);
  for (const [id, g] of made) assert.deepEqual(Array.from(g.getAttribute('shadeN').array), Array.from(g.getAttribute('normal').array), id);
});

test('C: ringDistance is 0 on the rim, rises inward to the cap, and the liver has a rim', async () => {
  await organsReady;
  for (const id of ['liver', 'spleen', 'stomach']) {
    const g = ORGAN_MESHES[id]!(); smoothSilhouette(g); refineRim(g);
    const d = ringDistance(g);
    let zero = 0, cap = 0;
    for (const v of d) { assert.ok(v >= 0 && v <= 3); if (v === 0) zero++; if (v === 3) cap++; }
    assert.ok(zero > 20, `${id}: rim points ${zero}`);
    assert.ok(cap > d.length * 0.3, `${id}: most of the mesh is inside the feather (${cap})`);
  }
});

test('C: the outline\'s pixel is the drawing buffer\'s (scene.render hands the canvas ratio to the organs), not the screen\'s', () => {
  const scene = sceneSource();
  assert.match(scene, /this\.disease\.organs\.setDpr\(dpr\);/);
  assert.match(readFileSync(new URL('../src/scene/organs/layer.ts', import.meta.url), 'utf8'), /setDpr\(d: number\): void \{ for \(const o of this\.objects\)/);
});

test('cel15, the one cirrhotic look: a height field of mixed sizes, nothing drawn between, a nodular outline, rounded valleys and three clean eased bands', () => {
  assert.equal(CEL.ink, 0); assert.ok(CEL.blend > 0 && CEL.micro.size < CEL.size / 1.8 && CEL.rim >= 1.5);
  let kink = 0;
  for (let y = 200; y < 300; y += 20) for (let x = 340; x < 880; x += 0.5) kink = Math.max(kink, Math.abs(surfaceAt(x - 0.5, y).dome - 2 * surfaceAt(x, y).dome + surfaceAt(x + 0.5, y).dome));
  assert.ok(kink < 0.06, `valleys are rounded, no crease or cliff (second difference ${kink.toFixed(3)})`);
  let shade = 0, body = 0, lit = 0, jump = 0, sep = 0, prev = surfaceAt(330, 300).light, n = 0;
  for (let x = 330.25; x < 880; x += 0.25) { const s = surfaceAt(x, 300); sep += s.sep; n++; const l = s.light; if (l < -0.8) shade++; else if (l > 0.8) lit++; else if (Math.abs(l) < 0.05) body++; jump = Math.max(jump, Math.abs(l - prev)); prev = l; }
  assert.equal(sep, 0, 'no wall, no line');
  assert.ok(shade > 0 && body / n > 0.3 && lit > 0, `three tones: shade ${shade}, body ${body}, lit ${lit} of ${n}`);
  assert.ok(jump < 0.8, `the band edges are eased, not a step (${jump.toFixed(2)} per quarter unit)`);
  let lo = 1, hi = 0; for (let x = 330; x < 880; x += 2) { const r = rimDomeAt(x, 150); lo = Math.min(lo, r); hi = Math.max(hi, r); assert.ok(r >= 0 && r <= 1); }
  assert.ok(hi - lo > 0.5, `the rim height varies from lump to valley (${lo.toFixed(2)}..${hi.toFixed(2)})`);
  // (nothing drawn between: the baked texture carries only the light, one channel, and the shader adds no septum, 10 Dec)
  const t: Uint8Array = bake(); assert.equal(t.length, TEX_PW * TEX_PH, 'one channel: the light');
  assert.ok(!ORGAN_FS.includes('sepDelta * nt.'), 'the shader draws no septum from the texture');
});

test('the liver shape is displaced along the SMOOTHED rest normals (the raw ones jag along the rim)', async () => {
  const fs = await import('node:fs'); const src = fs.readFileSync(new URL('../src/scene/organs/layer.ts', import.meta.url), 'utf8');
  assert.match(src, /new LiverShape\(.*getAttribute\('hullN'\)/);
});

test('root cause of the abrupt transitions: the dome height is continuous where two nodules of different size meet (no cliff along the border)', () => {
  let worst = 0;
  for (let y = 180; y < 330; y += 7) { let p = surfaceAt(340, y).dome; for (let x = 340.2; x < 880; x += 0.2) { const d = surfaceAt(x, y).dome; worst = Math.max(worst, Math.abs(d - p)); p = d; } }
  assert.ok(worst < 0.1, `the dome never steps (largest step ${worst.toFixed(3)} per 0.2 unit)`);
});

// The blood pool fades out toward the duodenum and the stream lands in a mound (Mohammad, 4 Dec: "make the end of the blood towards the duodenum fade out" and "the blood is not truly spilling in the pool";
// he picked B, the eased tail, and C, the mound). The root causes: the funnel's share of the pool fell over 33 units of the tube's arc (stomachShare) and the wash film was not scaled by the pool's strength;
// the stream ended on a flat lens at the level. Both are pinned here across the shader text, its JS twin and the stream's own geometry.
(globalThis as { location?: unknown }).location = { search: '', pathname: '/', hostname: 'localhost' };
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOAM_HALF, MOUND, MOUND_HALF, POOL_FADE_END, POOL_FADE_START, moundHeight, poolFadeBox, poolFadeShare, poolShade } from '../src/scene/organs/pool-level.ts';
import { ORGAN_FS } from '../src/scene/organs/organ-shader.ts';
import { gutLook } from '../src/scene/organs/organ-art.ts';
import { JET_RAD, JET_SEG, TUBE_RINGS, crestAt, crestY, fillJet, jetEndY, makeJetBuffers, tailK, BLOB_VERTS, N_SPRAY, N_SPLASH, TUBE_VERTS } from '../src/scene/disease/jet.ts';
import { x3, y3 } from '../src/scene/figure-frame.ts';
import { shaderText } from './shader-text.ts';

const wash = [0.9, 0.78, 0.7], light = [1, 0.95, 0.9], dark = [0.2, 0.1, 0.1], blood = [0.55, 0.06, 0.08], shade = [0.35, 0.03, 0.05], delta = [-0.35, -0.7, -0.62];
const at = (dU: number, amount: number, extra: Record<string, unknown> = {}) => poolShade(wash, 0.72, { dU, lobe: 0, amount, flow: 0.8, delta, light, dark, cel: { blood, shade, b: 0.6 }, ...extra });

test('the pool fades to nothing toward the duodenum over 152 figure units, eased at both ends, never ending at a line', () => {
  assert.equal(poolFadeShare(POOL_FADE_START + 50), 1);
  assert.equal(poolFadeShare(POOL_FADE_END - 50), 0);
  assert.ok(POOL_FADE_START - POOL_FADE_END >= 150, 'the fade is at least 150 units (it was 33)');
  let prev = 1, worst = 0;
  for (let x = POOL_FADE_START; x >= POOL_FADE_END; x -= 1) { const s = poolFadeShare(x); assert.ok(s <= prev + 1e-12, 'never rises toward the duodenum'); worst = Math.max(worst, prev - s); prev = s; }
  assert.ok(worst < 0.03, `the steepest step per unit is ${worst.toFixed(4)}: no visible edge`);
  assert.ok(poolFadeShare(POOL_FADE_START - 1) > 0.999 && poolFadeShare(POOL_FADE_END + 1) < 0.001, 'eased in and out (smootherstep)');
  const [s, e] = poolFadeBox([x3(500), 0, x3(1000) - x3(500), 0.5]);
  assert.ok(s > e && s < 1 && e > 0, 'the shader reads the two ends as shares of the box');
});

test('the shader reads the fade on the box x, in the stomach and in the duodenum alike (no share of the tube in it), and the film goes with the pool', () => {
  const fs = shaderText(ORGAN_FS);
  assert.ok(fs.includes('float poolZ = poolA.z * poolFadeAt(vBox.x);'));
  assert.ok(fs.includes('uniform vec2 poolFade;'));
  assert.ok(fs.includes('fill += poolDelta * (0.25 * wet * clamp(poolZ, 0.0, 1.0));'), 'the wet film is scaled by the pool strength');
  const duo = shaderText(gutLook(ORGAN_FS));
  assert.ok(duo.includes('float poolZ = poolA.z * poolFadeAt(vBoxS.x);'), 'the duodenum reads the stomach box x');
  assert.ok(!duo.includes('poolA.z * vTos'), 'the old tube-arc gate is gone');
});

test('the film and the pool leave together: at a strength near 0 nothing is left as a line or a step', () => {
  for (const dU of [-3, -1.5, 0, 2, 20]) {
    const a = at(dU, 0), b = at(dU, 0.004);
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(a.fill[i]! - b.fill[i]!) < 0.01, `dU ${dU}: strength 0.004 vs 0 differ by ${Math.abs(a.fill[i]! - b.fill[i]!)}`);
  }
  const none = at(-2, 0), page = wash.map((v) => v);
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(none.fill[i]! - page[i]!) < 1e-9, 'with no pool the wall is the wall');
});

test('the mound: where the stream lands the surface stands up, by one height for the shader and the stream, eased with the bleed', () => {
  assert.equal(moundHeight(1, 0), 0);
  assert.equal(moundHeight(1, 1), MOUND);
  assert.ok(moundHeight(0.35, 1) < moundHeight(1, 1), 'an ooze mounds less');
  const above = -4;   // a pixel 4 units over the level
  const crest = at(above, 1, { dxU: 0, ripple: 1, flow: 1 }), far = at(above, 1, { dxU: 4 * MOUND_HALF, ripple: 1, flow: 1 });
  assert.ok(crest.layer > far.layer + 0.1, 'at the landing the pixel above the level is blood; away from it, it is wall');
  const calm = at(above, 1, { dxU: 0, ripple: 0, flow: 1 });
  assert.ok(Math.abs(calm.layer - far.layer) < 1e-9, 'with no ripple (no bleed) there is no mound');
  // (the same depth under the surface, 0.3 units: on the crest of the mound, and on the level far from it)
  const foamed = at(0.3 - moundHeight(1, 1), 1, { dxU: 0, ripple: 1, flow: 1 }).fill, plain = at(0.3, 1, { dxU: 300, ripple: 1, flow: 1 }).fill;
  assert.ok(foamed[1]! > plain[1]! + 0.02, 'a pale foam skin lies on the crest');
});

test('the stream runs into the mound: it ends under the crest, thinning to nothing, and the flat lens goes where the mound is', () => {
  const p = { x0: 600, y0: 300, xl: 700, yl: 500, r0: 3, brk: 0.7, spurt: 0.8, lift: 4, mound: 7, sink: 14 };
  assert.equal(crestY(p), 493);
  assert.equal(jetEndY(p), 507);
  const s0 = crestAt(p);
  assert.ok(s0 > 0.8 && s0 < 1, `the crest is met at ${s0.toFixed(2)} of the path`);
  assert.equal(tailK(s0 - 0.01, s0), 1);
  assert.ok(tailK(1, s0) < 1e-9, 'the stream is a point at its end: a taper, never a cut');
  assert.equal(crestAt({ ...p, sink: 0 }), 1, 'no sink, no taper (the stream alone)');
  const b = makeJetBuffers();
  fillJet(b, p, { grow: 1, drain: 0 }, 1, 0.36);
  const last = TUBE_RINGS - 1, ring = (i: number) => {
    const at3 = (j: number): number[] => [b.pos[(i * (JET_RAD + 1) + j) * 3]!, b.pos[(i * (JET_RAD + 1) + j) * 3 + 1]!, b.pos[(i * (JET_RAD + 1) + j) * 3 + 2]!];
    let lo = 1e9, hi = -1e9; for (let j = 0; j <= JET_RAD; j++) { const y = at3(j)[2]!; lo = Math.min(lo, y); hi = Math.max(hi, y); }
    return hi - lo;   // the ring's depth span: its width toward the viewer
  };
  assert.ok(ring(last) < ring(Math.floor(JET_SEG * s0 * 0.5)) * 0.2, 'the last ring is much thinner than the stream above it');
  // the lens blob (16th) is collapsed when the mound stands, whole when there is none
  const lensVerts = TUBE_VERTS + (N_SPRAY + N_SPLASH) * BLOB_VERTS;
  const spanX = (buf: ReturnType<typeof makeJetBuffers>) => { let lo = 1e9, hi = -1e9; for (let q = 0; q < BLOB_VERTS; q++) { const x = buf.pos[(lensVerts + q) * 3]!; lo = Math.min(lo, x); hi = Math.max(hi, x); } return hi - lo; };
  const flat = makeJetBuffers(); fillJet(flat, { ...p, mound: 0, sink: 0 }, { grow: 1, drain: 0 }, 1, 0.36);
  assert.ok(spanX(flat) > 0.01 && spanX(b) < 1e-4, 'the flat lens is gone with the mound');
});

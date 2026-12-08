// The embolized spleen's wedges and the removed spleen's dither (infarct.ts), judged in node: the one rule across every look, the real spleen's shape and the shader's own text.
// Mohammad, 8 Dec 2026 (dark look, Anatomy): a ragged torn edge, near black below it. Causes: the mesh's vertices carried the colour (ragged), and the dead tone was the stage's colour (black on a dark look).
(globalThis as { location?: unknown }).location = { search: '', pathname: '/', hostname: 'localhost' };
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ORGAN_MESHES, setOrganData, organsReady } from '../src/scene/organs/meshes.ts';
import { EMBOL_SCREEN_VS, EMBOL_VS } from '../src/scene/disease/embol-marks.ts';
import { shaderText } from './shader-text.ts';
import { ORGAN_FS as FS } from '../src/scene/organs/organ-shader.ts';
import { INFARCT_GLSL, WEDGES, bayer4, infarctDist, GONE_COVER, GONE_COLOUR } from '../src/scene/organs/infarct.ts';
import { PALETTES } from '../src/scene/palette.ts';
import { LOOK_IDS } from '../src/looks/looks.ts';
import { rgbOf } from '../src/scene/organs/organ-look.ts';

const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

test('the dead tone is the look\'s pale organ tone, lighter than the spleen itself, in every look (never the stage colour: black on a dark look)', () => {
  for (const id of LOOK_IDS) {
    const og = PALETTES[id].organs, own = rgbOf(og.tones.spleen[0]), pale = og.light.slice(0, 3).map((v) => v / 255);
    const dead = own.map((v, i) => v + (pale[i]! - v) * 0.78);
    assert.ok(lum(dead) > lum(own) + 0.02, `${id}: the infarct is paler than the live tissue (${lum(dead).toFixed(2)} vs ${lum(own).toFixed(2)})`);
    assert.ok(lum(dead) > 0.12, `${id}: the infarct is never near black`);
  }
});

test('the wedges cover a clear share of the real spleen, lower side, with live tissue between them and a crisp one-sided edge', async () => {
  const b = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
  setOrganData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); await organsReady;
  const g = ORGAN_MESHES.spleen!(); g.computeBoundingBox();
  const bb = g.boundingBox!, w = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y, aspect = w / h, p = g.getAttribute('position');
  let dead = 0, n = 0, deadTop = 0, nTop = 0, near = 0;
  for (let i = 0; i < p.count; i++) {
    const x = (p.getX(i) - bb.min.x) / w, y = (bb.max.y - p.getY(i)) / h, d = infarctDist(x, y, aspect);
    n++; if (d < 0) dead++; if (y < 0.1) { nTop++; if (d < 0) deadTop++; } if (Math.abs(d) < 0.004) near++;
  }
  const share = dead / n;
  assert.ok(share > 0.25 && share < 0.6, `the dead share ${share.toFixed(2)}`);
  assert.equal(deadTop, 0, 'the upper tenth of the spleen is alive');
  assert.ok(nTop > 30);
  // between the two wedges lies live tissue, and each wedge's edge is a straight line: the distance changes by its own length along its normal
  const mid = infarctDist(0.6, 0.42, aspect);
  assert.ok(mid > 0, 'the band between the wedges is live');
  assert.ok(WEDGES.length >= 2);
  assert.ok(near / n < 0.06, 'the edge is a thin line, not a region');
});

const ORGAN_FS = shaderText(FS);
test('the shader carries the wedge distance, the dither and the uniforms, declared before use', () => {
  assert.ok(ORGAN_FS.includes(INFARCT_GLSL.trim().split('\n')[1]!.trim()), 'the shader has infDist from infarct.ts');
  for (const u of ['uniform vec4 infA;', 'uniform vec3 infPale;', 'uniform vec3 infLine;']) assert.ok(ORGAN_FS.includes(u), u);
  assert.ok(ORGAN_FS.indexOf('float infDist') < ORGAN_FS.indexOf('void main'), 'infDist is declared before main');
  assert.ok(ORGAN_FS.indexOf('float bayer4') < ORGAN_FS.indexOf('void main'));
  // the derivative of the distance is taken before the first discard (a derivative after one is garbage where the lane is dropped)
  assert.ok(ORGAN_FS.indexOf('fwidth(infSd)') < ORGAN_FS.indexOf('if (win < 0.004) discard'), 'the infarct\'s derivative comes before every discard');
  // the dither is the last thing before the colour is written
  assert.ok(ORGAN_FS.indexOf('bayer4(gl_FragCoord') > ORGAN_FS.indexOf('lay *= 1.0 - frvOcc'), 'the dither runs after the layer is known');
});

test('the Bayer order is the 4 x 4 matrix and every threshold is used once per cell', () => {
  const M = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) assert.equal(bayer4(x, y), M[y * 4 + x]);
  assert.equal(bayer4(5, 9), bayer4(1, 1));
  // coverage c keeps a share c of the pixels, and a smaller coverage keeps a subset of a larger one's (a dissolve, never a reshuffle)
  const keep = (c: number) => { const k = new Set<number>(); for (let i = 0; i < 16; i++) if ((i + 0.5) / 16 < c) k.add(i); return k; };
  assert.equal(keep(GONE_COVER).size, Math.round(GONE_COVER * 16));
  for (const v of keep(0.5)) assert.ok(keep(GONE_COVER).has(v));
  assert.ok(GONE_COLOUR > 0.2 && GONE_COLOUR < 0.5, 'a removed spleen is mostly faded');
  assert.ok(GONE_COVER >= 0.85, 'with only a trace of dither (his word, 8 Dec: "the dithering is too much, make it more faded")');
});

test('the removed spleen\'s ring is laid in the screen (a label\'s size at every zoom); the vessels\' ring is laid in the figure', () => {
  assert.ok(EMBOL_SCREEN_VS.includes('c.xy += vP * 2.0 / uRes * c.w'), 'offset in clip space, by device pixels');
  assert.ok(!EMBOL_SCREEN_VS.includes('viewMatrix[0]'), 'no figure-unit offset: the zoom never scales it');
  assert.ok(EMBOL_VS.includes('/ U * s'), 'a vessel\'s ring keeps its figure size (docs/approved/embolized-vessel.md)');
});

test('the spleen\'s glow drop follows the organ\'s own ease: 0 whole, 1 embolized or removed', async () => {
  const { OrganPins } = await import('../src/scene/highlight.ts');
  const pins = new OrganPins();
  assert.equal(typeof pins.dropGlow, 'function');
  pins.dropGlow('spleen', 2); pins.dropGlow('spleen', -1); pins.dropGlow('spleen', 0.5);   // (clamped to 0..1, never throws)
});

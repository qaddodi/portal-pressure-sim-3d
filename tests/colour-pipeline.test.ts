// GFX-09: the figure has one colour convention (src/scene/materials/cel.ts): every colour is its own sRGB numbers, nothing is converted on output, and so the canvas and the anti-aliasing pass's texture
// receive the same bytes. Before, which convention applied depended on whether a render target was bound, and ground.ts patched one case by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Color, ColorManagement, LinearSRGBColorSpace, ShaderMaterial, SRGBColorSpace, SRGBTransfer } from 'three';
import { CANVAS_COLOUR, linearTone, mixInLinear, outputSpace } from '../src/scene/materials/cel.ts';
import { rawColor } from '../src/scene/materials/cel.ts';
import { CelScene } from '../src/scene/scene.ts';
import { LOOK_IDS, PALETTES } from '../src/scene/palette.ts';
import { plainFor } from '../src/debug/shader-guard.ts';

const PROBES = ['#000000', '#ffffff', '#f1ebe0', '#1a1917', '#d62d2d', '#3a2a33', '#7fb2a0', '#c2185b', '#808080', '#0b1d3a'];

/** What three writes for a colour held as `c`: into a render target (always linear) or straight to the canvas (the renderer's output space), as 8-bit numbers. Three's own rule, getParameters/colorspace_fragment. */
function written(c: Color, intoTexture: boolean): number[] {
  const out = c.clone();
  if (ColorManagement.getTransfer(outputSpace(intoTexture)) === SRGBTransfer) out.convertLinearToSRGB();
  return [out.r, out.g, out.b].map((v) => Math.round(v * 255));
}
const bytesOf = (hex: string): number[] => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

test('colour management is off and the canvas is told so: R3F is handed legacy, linear and flat, and Stage spreads them (nothing turns it back on at mount)', () => {
  assert.equal(ColorManagement.enabled, false);
  assert.deepEqual({ ...CANVAS_COLOUR }, { legacy: true, linear: true, flat: true });
  const stage = readFileSync('src/scene/Stage.tsx', 'utf8');
  assert.match(stage, /<Canvas\s[^>]*?\{\.\.\.CANVAS_COLOUR\}/, 'the one decision is the canvas\'s');
  assert.doesNotMatch(stage, /<Canvas\s[^>]*?\bflat\b/, 'no colour switch of its own beside the decision');
});

test('every probe colour is written as the same bytes straight to the canvas and into the pass\'s texture, and they are the page\'s own hex', () => {
  const stored = (hex: string): Color => rawColor(hex);
  for (const hex of PROBES) {
    const direct = written(stored(hex), false), into = written(stored(hex), true);
    assert.deepEqual(direct, into, `${hex}: the two paths`);
    assert.deepEqual(direct, bytesOf(hex), `${hex}: the page's own colour`);
    // a colour built the plain way, a built-in material's or a vertex colour's, is the same on both paths too
    const plain = new Color(hex);
    assert.deepEqual(written(plain, false), written(plain, true), `${hex}: built from the hex`);
    assert.deepEqual(written(plain, false), bytesOf(hex), `${hex}: a built-in colour is its hex`);
  }
});

test('the ground is the same bytes on both paths in every look, and a mix with the map\'s ground is made in linear light as it always was', () => {
  for (const id of LOOK_IDS) {
    const c = rawColor(PALETTES[id].bg);
    assert.deepEqual(written(c, false), written(c, true), id);
    assert.deepEqual(written(c, true), bytesOf(PALETTES[id].bg), id);
  }
  // the mix: the legacy figure mixed two grounds as linear colours (three's working space) and wrote the sRGB of the result
  const a = '#f1ebe0', b = '#c8d6e5';
  for (const k of [0, 0.25, 0.5, 1]) {
    ColorManagement.enabled = true;
    const old = new Color(a).lerp(new Color(b), k), o = { r: 0, g: 0, b: 0 };
    old.getRGB(o, SRGBColorSpace);
    ColorManagement.enabled = false;
    const mixed = mixInLinear(rawColor(a), rawColor(b), k);
    assert.deepEqual([mixed.r, mixed.g, mixed.b].map((v) => Math.round(v * 255)), [o.r, o.g, o.b].map((v) => Math.round(v * 255)), `k = ${k}`);
  }
});

test('linearTone is the colour the figure\'s few built-in materials have always drawn (the linear-light numbers of the hex), kept the same after the decision', () => {
  for (const hex of PROBES) {
    ColorManagement.enabled = true;
    const legacy = new Color(hex);   // (what three held for it while colour management was on)
    ColorManagement.enabled = false;
    const now = linearTone(hex);
    assert.ok(Math.abs(now.r - legacy.r) < 1e-9 && Math.abs(now.g - legacy.g) < 1e-9 && Math.abs(now.b - legacy.b) < 1e-9, hex);
  }
});

test('a failed program\'s plain stand-in shows the tone\'s own numbers, as the cel shaders write them, on both paths', () => {
  const m = new ShaderMaterial({ uniforms: { color: { value: rawColor('#7fb2a0') } } });
  const plain = plainFor(m);
  assert.deepEqual(written(plain.color, false), bytesOf('#7fb2a0'));
  assert.deepEqual(written(plain.color, true), bytesOf('#7fb2a0'));
});

test('no colour of the scene is built through the sRGB entry of three\'s colour management (the rule: set a colour as numbers, never by a conversion that depends on the path)', () => {
  const seen: string[] = [];
  const orig = ColorManagement.colorSpaceToWorking.bind(ColorManagement);
  ColorManagement.colorSpaceToWorking = (color: Color, space: string) => {
    if (space === SRGBColorSpace) {
      const r = color.r, g = color.g, b = color.b;
      const lin = new Color(r, g, b).convertSRGBToLinear();
      if (Math.abs(lin.r - r) > 1e-6 || Math.abs(lin.g - g) > 1e-6 || Math.abs(lin.b - b) > 1e-6) {
        const frame = (new Error().stack ?? '').split('\n').find((l) => l.includes('/src/') && !l.includes('node_modules'));
        seen.push(`${frame?.trim() ?? '?'}`);
      }
    }
    return orig(color, space as typeof LinearSRGBColorSpace);
  };
  try {
    const s = new CelScene();
    for (const id of LOOK_IDS) { s.applyLook(id); s.clearColor(); }
    s.dispose();
  } finally { ColorManagement.colorSpaceToWorking = orig; }
  assert.deepEqual([...new Set(seen)], []);
});

// The strands' thin lines as geometry (strand-lines.ts; Mohammad, 2 Dec 2026, "the reticulin stain in the fibrosis is low quality?"; graphics review GFX-03, his pick "only the thin lines first").
// RULE it pins: a hair-thin feature is never a raster at a fixed resolution. The bright fibres and the nodule's rim are drawn from their centre lines, one pixel soft at the screen's own
// size, grown by the same times as the raster's strands, coloured by the same palette, under the vessels and over the plate. Node only (no GPU): the data, the packing, the shader's text, the wiring.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { PLATE_BOX, PLATE_PX, PLATE_S, plateShape } from '../src/scene/lobule/plate.ts';
import { DISC_R } from '../src/scene/lobule/widths.ts';
import { NOD_RIM_LAYER, STRAND_FADE, STRAND_FLANK_LAG, STRAND_FRONT_H, STRAND_T_MAX, lineColours, strandLines } from '../src/scene/lobule/strands.ts';
import { LINE_STRIDE, MIN_HALF_PX, STRAND_LINES_FS, STRAND_LINES_VS, packStrandLines } from '../src/scene/lobule/strand-lines.ts';
import { retPalette } from '../src/scene/lobule/trichrome.ts';

const B = PLATE_BOX * PLATE_S, sc = PLATE_PX / (2 * B), G = plateShape(buildLobule());
const lines = strandLines(G, PLATE_PX, sc, B, DISC_R.cv * PLATE_S);

test('the thin lines are the painter\'s own: fibres (layer 2) and the rim (layer 3), as centre lines with a taper and an arrival', () => {
  assert.ok(lines.length > 100, `${lines.length} lines`);
  const rim = lines.filter((l) => l.layer === NOD_RIM_LAYER), fib = lines.filter((l) => l.layer === 2);
  assert.ok(fib.length > 0 && rim.length > 0 && rim.length % 2 === 0, 'the rim comes in pairs, one along each edge of a septum');
  for (const l of lines) {
    const n = l.x.length;
    assert.ok(n >= 6, 'sampled');
    for (const a of [l.y, l.nx, l.ny, l.hw, l.t]) assert.equal(a.length, n);
    assert.ok(l.x.every(Number.isFinite) && l.y.every(Number.isFinite) && l.hw.every((w) => w >= 0), 'finite, never a negative width');
    assert.ok(l.hw[0]! < 0.25 * Math.max(...l.hw) && l.hw[n - 1]! < 0.25 * Math.max(...l.hw), 'tapered to points at both ends (the painter\'s ribbon)');
    assert.ok(l.t.every((t) => t >= 0 && t <= 1), 'an arrival is a slider value, 1 never');
    assert.ok(Math.hypot(l.nx[3]!, l.ny[3]!) > 0.99 && Math.hypot(l.nx[3]!, l.ny[3]!) < 1.01, 'a unit normal');
  }
  // (the alpha is the raster's: the fibres' own times STRAND_FADE, the rim's whole)
  assert.ok(fib.every((l) => l.al > 0 && l.al <= STRAND_FADE + 1e-9));
  assert.ok(rim.every((l) => l.al >= 0.85 && l.hue === 0));
  // (the lines grow: some arrive early on the slider, some late, and a strand grows tip first, so its arrivals are not all one value)
  const all = lines.flatMap((l) => l.t).filter((t) => t < 1);
  assert.ok(Math.min(...all) < 0.5 && Math.max(...all) > 0.9, 'spread over the slider: the thin lines come in late (F3 on), the first at about 0.4');
  assert.ok(lines.some((l) => new Set(l.t).size > 4), 'tip first: arrivals differ along a strand');
});

test('the lines are packed for the page as they are: a vertex pair a sample, two triangles a stretch, stride and sides right', () => {
  const b = packStrandLines(lines), nv = b.data.length / LINE_STRIDE, samples = lines.reduce((a, l) => a + l.x.length, 0);
  assert.equal(nv, 2 * samples); assert.equal(b.index.length, 6 * (samples - lines.length));
  assert.ok(b.data.every(Number.isFinite));
  assert.ok(b.index.every((i) => i < nv), 'every index names a vertex');
  for (let v = 0; v < 6; v++) assert.equal(b.data[v * LINE_STRIDE + 5], v % 2 === 0 ? -1 : 1, 'sides alternate');
  const kinds = new Set<number>(); for (let v = 0; v < nv; v++) kinds.add(b.data[v * LINE_STRIDE + 10]!);
  assert.deepEqual([...kinds].sort(), [2, 3]);
  assert.ok(b.data.length * 4 < 8e6, `${(b.data.length * 4 / 1e6).toFixed(1)} MB: far under a raster`);
});

test('the colours are the raster\'s palette, one source: the silver\'s fibre is black, the rim is the silver\'s alone', () => {
  const fib = retPalette().fibre;
  for (const dark of [true, false]) {
    const ret = lineColours(dark, 'reticulin'), tri = lineColours(dark, 'trichrome'), hne = lineColours(dark, 'hne');
    assert.deepEqual(ret.stain.map((v) => +v.toFixed(5)), fib.map((v) => +v.toFixed(5)), 'under silver the fibres are the reticulin: black');
    assert.equal(ret.rim, 1); assert.equal(tri.rim, 0); assert.equal(hne.rim, 0);
    assert.deepEqual(ret.rimInk.map((v) => +v.toFixed(5)), fib.map((v) => +v.toFixed(5)));
    assert.deepEqual(tri.look, ret.look, 'the look\'s own half does not depend on the stain');
    assert.notDeepEqual(tri.stain, tri.look, 'the Trichrome\'s fibre is its own');
    for (const c of [...ret.look, ...tri.stain, ...hne.stain]) assert.ok(c >= 0 && c <= 1);
  }
});

test('the shader: derivative before the dissolve, a one-pixel edge, the growth front of the raster\'s strands, a width floor that keeps the ink', () => {
  // (the same constants as the plate's strands: strands.ts, and plate.ts frontS 0.022 / 0.97)
  assert.match(STRAND_LINES_FS, new RegExp(`LINE_LAG = ${STRAND_FLANK_LAG.toFixed(3)}`));
  assert.match(STRAND_LINES_FS, new RegExp(`LINE_T_MAX = ${STRAND_T_MAX.toFixed(2)}`));
  assert.match(STRAND_LINES_FS, new RegExp(`LINE_H = ${STRAND_FRONT_H.toFixed(3)}`));
  // (tests/no-derivative-after-discard.test.ts: every derivative read first)
  assert.ok(STRAND_LINES_FS.indexOf('fwidth(vSide)') > 0 && STRAND_LINES_FS.indexOf('fwidth(vSide)') < STRAND_LINES_FS.indexOf('if (fadedOut()) discard;'));
  assert.match(STRAND_LINES_FS, /float cov = clamp\(\(1\.0 - abs\(vSide\)\) \/ aa, 0\.0, 1\.0\);/);
  assert.match(STRAND_LINES_FS, /smoothstep\(t - LINE_H, t \+ LINE_H, uSG\)/);
  // (the rim only with the stain on and the stain drawing it; the fibres always)
  assert.match(STRAND_LINES_FS, /\(rim \? uTri \* uRim : 1\.0\)/);
  // (a line narrower than MIN_HALF_PX is widened and its alpha scaled by true width over the widened one)
  assert.match(STRAND_LINES_VS, /float hw = aS\.y \* k, w = max\(hw, uMinHalf\);/);
  assert.match(STRAND_LINES_VS, /vC = vec3\(aC\.x \* \(hw \/ max\(w, 1e-9\)\), aC\.y, aC\.z\);/);
  assert.ok(MIN_HALF_PX >= 0.5 && MIN_HALF_PX <= 1);
  // (the canvas's y runs down, the plate's up: the normal and the place are flipped the same way)
  assert.match(STRAND_LINES_VS, /0\.5 - position\.y \/ uPlatePx/); assert.match(STRAND_LINES_VS, /vec2 n = vec2\(aN\.x, -aN\.y\);/);
});

test('the wiring: over the plate, under the vessels, the plate\'s own dissolve, dip, stain amount and stage; lines come from the worker, or are made on a page with none', () => {
  const l3 = readFileSync('src/scene/micro3d/lobule3d.ts', 'utf8'), wk = readFileSync('src/scene/lobule/plate-worker.ts', 'utf8'), fr = readFileSync('src/scene/parts/frame.ts', 'utf8');
  assert.match(l3, /m\.renderOrder = -1\.9/);
  assert.match(l3, /this\.marks\.renderOrder = -2/); assert.match(l3, /v\.renderOrder = -1;/);
  assert.match(l3, /lineMaterial\(\{ fade: this\.fade, opacity: this\.marksMat\.uniforms\.opacity!, uTri: this\.marksMat\.uniforms\.uTri!, uSG: this\.marksMat\.uniforms\.uSG! \}/);
  assert.match(l3, /if \(extra\?\.lines\) this\.installLines\(extra\.lines\)/);
  assert.match(l3, /this\.installLines\(packStrandLines\(strandLines\(this\.shape, PLATE_PX, sc, B, DISC_R\.cv \* PLATE_S\)\)\)/);
  assert.match(wk, /out\.lines = packStrandLines\(strandLines\(shape, PLATE_PX, sc, B, cvR \* PLATE_S\)\)/);
  assert.match(fr, /this\.lobule3d\.stepLines\(this\.rig\.camera, this\.rig\.viewWidth\)/);
});

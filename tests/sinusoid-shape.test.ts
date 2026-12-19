// The sinusoid's shape follows the state on the GPU (src/scene/micro3d/sinusoid-shape.ts): the shapes are built once at rest, and the vertex shader moves each vertex by its `dH` / `dD`
// (and, for the wall's shell, `dH2`..`dH5`) from the state's lumen, pinch and collagen. This file held no test at all until 13 Dec (the recs.md review: an empty file counts as a pass).
// What it holds: (1) the move the shader makes, worked out here from the vertex's own attributes with the shader's own formula, lands each vertex where a full build of the shapes at the
// SAME state puts it, for every shaped part, at states the app reaches; (2) at the rest state the move is nothing; (3) the shader text carries that formula and the uniform follows the state
// without a rebuild (the last is tests/micro-lazy.test.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import type { BufferAttribute } from 'three';
import { CelScene } from '../src/scene/scene.ts';
import { Sinusoid3D } from '../src/scene/micro3d/sinusoid3d.ts';
import { REST_SHAPE, SHAPE_VS_APPLY } from '../src/scene/micro3d/sinusoid-shape.ts';
import { UM } from '../src/scene/sinusoid/layout.ts';
import { INLET, inletGeom, stenosisAt, throatShare, venuleShare } from '../src/scene/sinusoid/inlet.ts';

interface State { lum: number; pinch: number; col: number; xs: number; inl?: number; inr?: number }
const HALF = (x: number, S: State): number => UM.lum * S.lum * (1 - S.pinch * Math.exp(-(((x - S.xs) / 11) ** 2))) + 0.15 * Math.sin(0.11 * x + 1.3);
const DISSE = (x: number, S: State): number => UM.disse * (1 + 0.25 * S.col) + 0.2 * Math.sin(0.07 * x);

/** A sinusoid whose shapes are ready: built at rest, with their moves. */
function ready(): any {
  const sc = new CelScene(), sin: any = new Sinusoid3D(sc.sinus, sc.shared);
  while (!sin.shapeReady) sin.prepareShapeStep();
  return sin;
}
/** What the vertex shader does to a vertex (SHAPE_VS_APPLY): position + dH * sdh + dD * sdd (+ dH2.. in sdh's powers), the anchored parts reading the lumen at their `ax`. */
function shaded(part: any, S: State): Float32Array {
  const g = part.geometry, pos = g.getAttribute('position') as BufferAttribute, out = new Float32Array(pos.count * 3);
  const at = (n: string): BufferAttribute | undefined => g.getAttribute(n) as BufferAttribute | undefined;
  const dH = at('dH')!, dD = at('dD')!, ax = at('ax'), hi = ['dH2', 'dH3', 'dH4', 'dH5'].map(at);
  for (let k = 0; k < pos.count; k++) {
    const sx = ax ? ax.getX(k) : pos.getX(k), gx = (sx - S.xs) / 11;
    let sdh = UM.lum * (S.lum * (1 - S.pinch * Math.exp(-gx * gx)) - 1), sdd = UM.disse * 0.25 * S.col;
    // (the inlet: the lumen becomes the venule's upstream of the junction and Disse takes up the difference)
    const I = { inl: S.inl ?? 0, inr: S.inr ?? 1 }, w = venuleShare(sx, I), rv = INLET.patent * (1 - (1 - throatShare(I)) * stenosisAt(sx)) - UM.lum, sIn = sdh + w * (rv - sdh);
    sdd += sdh - sIn; sdh = sIn;
    for (let c = 0; c < 3; c++) {
      let v = pos.getComponent(k, c) + dH.getComponent(k, c) * sdh + dD.getComponent(k, c) * sdd;
      if (hi[0]) for (let r = 0; r < 4; r++) v += hi[r]!.getComponent(k, c) * sdh ** (r + 2);
      out[k * 3 + c] = v;
    }
  }
  return out;
}
/** A full build of the shapes at a state: the host's geometry functions replaced by the state's, the shapes laid down once (what the page did before the shader followed the state). */
function builtAt(sin: any, S: State): Float32Array[] {
  sin.shapeG = inletGeom({ halfW: (x: number) => HALF(x, S), disseW: (x: number) => DISSE(x, S), wallIn: (x: number) => HALF(x, S) + UM.endo,
    hepIn: (x: number) => HALF(x, S) + UM.endo + DISSE(x, S) }, { inl: S.inl ?? 0, inr: S.inr ?? 1 });
  try { for (const _ of sin.shapeSteps()); } finally { sin.shapeG = null; sin.shapeBs.clear(); }
  return sin.shapedParts().map((p: any) => Float32Array.from(p.geometry.getAttribute('position').array));
}

test('at the rest state the shader moves nothing, and the rest is what the shapes are built at', () => {
  const sin = ready();
  const rest: State = { ...REST_SHAPE, xs: 0 };
  for (const p of sin.shapedParts()) {
    const pos = (p.geometry.getAttribute('position') as BufferAttribute).array as Float32Array, moved = shaded(p, rest);
    let worst = 0; for (let i = 0; i < pos.length; i++) worst = Math.max(worst, Math.abs(moved[i]! - pos[i]!));
    assert.ok(worst < 1e-5, `${p.toonMesh.name}: ${worst}`);
  }
});

test('the shader\'s move lands every shaped part where a full build at the same lumen, pinch and collagen puts it', () => {
  const sin = ready();
  // (the states the app reaches, scene/lobule/model.ts: pinch 0.22 * activation, so 0 to 0.22; the lumen zone.sin ** -0.12 * (1 + 0.5 * congestion), about 0.7 to 1.9; collagen 0 to 1. The wall's fifth-degree fit
  //  is made over -2 to +5 µm of half width from the rest (SHAPE_NODES), which these keep inside; the tolerance is a small part of a micrometre)
  const states: State[] = [
    { lum: 1.3, pinch: 0, col: 0, xs: 0 },
    { lum: 0.75, pinch: 0.22, col: 0.4, xs: 20 },
    { lum: 1.0, pinch: 0.22, col: 1, xs: -35 },
    { lum: 1.6, pinch: 0.15, col: 0.7, xs: 60 },
    { lum: 1.9, pinch: 0, col: 0.2, xs: 0 },
    // (PSVD: the inlet's venule at its narrowest (the framed tract, 0.45) and at the drawn floor, with the stellate cell's bulge beside the junction)
    { lum: 1, pinch: -0.3, col: 0, xs: -10, inl: 0, inr: 0.45 },
    { lum: 1, pinch: -0.3, col: 0, xs: -10, inl: 1, inr: 0.45 },
    { lum: 1, pinch: -0.3, col: 0.1, xs: -10, inl: 0.6, inr: 0.4 },
  ];
  const parts: any[] = sin.shapedParts();
  const predicted = states.map((S) => parts.map((p) => shaded(p, S)));
  const rest = parts.map((p) => Float32Array.from(p.geometry.getAttribute('position').array));
  const worstAll: string[] = [];
  states.forEach((S, si) => {
    const full = builtAt(sin, S);
    parts.forEach((p, pi) => {
      const a = predicted[si]![pi]!, b = full[pi]!;
      assert.equal(a.length, b.length, `${p.toonMesh.name}: the vertex count does not change with the state`);
      let worst = 0, moved = 0;
      for (let i = 0; i < a.length; i++) { worst = Math.max(worst, Math.abs(a[i]! - b[i]!)); moved = Math.max(moved, Math.abs(b[i]! - rest[pi]![i]!)); }
      worstAll.push(`${p.toonMesh.name} @${JSON.stringify(S)}: worst ${worst.toFixed(4)} of a move up to ${moved.toFixed(3)}`);
      assert.ok(moved > 0.01, `${p.toonMesh.name}: the state moves the part at all (${moved})`);
      // (found when this test was written, 13 Dec: the hepatocytes follow the lumen at ONE anchor x each, so under a pinch, which narrows the lumen over about 11 µm, their bevels drift from a full build by up to 0.8 µm
      //  of a 20 µm cell; with no pinch they are exact. Every other part is within 0.2 µm (the wall's fifth-degree fit is loosest at the far end of its range). Pinned as it stands: a change that makes any of this
      //  worse fails; making the cells exact under a pinch is a drawing change for Mohammad's look, not a test edit)
      const ceiling = p.toonMesh.name.endsWith('hepatocytes') ? (S.pinch !== 0 ? 1.0 : 0.08) : 0.2;
      assert.ok(worst < ceiling, `${p.toonMesh.name} @${JSON.stringify(S)}: the shader is ${worst.toFixed(4)} µm from a full build (ceiling ${ceiling})`);
    });
    // (the build wrote over the parts' positions: put the rest back for the next state)
    parts.forEach((p, pi) => { (p.geometry.getAttribute('position') as BufferAttribute).array.set(rest[pi]!); });
  });
  if (process.env.SHAPE_VERBOSE) console.log(worstAll.join('\n'));
});

test('the vertex shader carries the formula this test checks: the lumen and its pinch at the vertex\'s x, the collagen\'s Disse, the wall\'s polynomial', () => {
  const t = SHAPE_VS_APPLY.replace(/\s+/g, ' ');
  assert.match(t, /float gx = \(sx - uShape\.w\) \/ 11\.0;/);
  assert.match(t, /float sdh = 3\.0 \* \(uShape\.x \* \(1\.0 - uShape\.y \* exp\(-gx \* gx\)\) - 1\.0\);|float sdh = [\d.]+ \* \(uShape\.x \* \(1\.0 - uShape\.y \* exp\(-gx \* gx\)\) - 1\.0\);/);
  assert.match(t, /p \+= dH \* sdh \+ dD \* sdd;/);
  assert.match(t, /dH5 \* \(sdh \* sdh \* sdh \* sdh \* sdh\)/);
  assert.ok(Math.abs(UM.disse * 0.25 - Number(t.match(/float sdd = ([\d.]+) \* uShape\.z;/)![1])) < 1e-4, 'the collagen\'s share of the Disse width is the one the build reads (D = disse * (1 + 0.25 col))');
});

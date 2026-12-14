// The streams of the Blood origin and First pass lenses melt into each other in EVERY view that draws them (Mohammad, 4 Dec 2026: "why don't we do it everywhere including in the anatomy view and circuit";
// docs/approved/origin-blend.md). The lobule's vertices (TypeScript, lobule/ink.ts pickStream) and the anatomy view's and the Circuit's tubes and junction skins (GLSL, vessels/glsl-shared.ts lensOfAt, one function
// spliced into both the tube and the skin programs, Circuit skins included) are one rule with the two numbers of lenses/stream-melt.ts. A shader cannot run here, so this file holds the rule as a line-for-line
// port of the GLSL (meltPort) against pickStream, and the wiring as the text: the palette uniform is written in OKLab, nothing but streamMelt reads the lanes, no stripe edge is left.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { frameFor } from './b3-frames.ts';
import { block, driverText, shaderText } from './shader-text.ts';
import { LensField } from '../src/scene/lenses/field.ts';
import { LENS_OF_AT_GLSL } from '../src/scene/vessels/glsl-shared.ts';
import { VESSEL_FS } from '../src/scene/vessels/shaders.ts';
import { SKIN_FS } from '../src/scene/vessels/skin/shaders.ts';
import { STREAM_FLOOR, STREAM_SOFT_EDGE } from '../src/scene/lenses/stream-melt.ts';
import { fromOklab, toOklab, type Rgb } from '../src/scene/lenses/oklab.ts';
import { laneColours, pickStream } from '../src/scene/lobule/ink.ts';

/** streamMelt in glsl-shared.ts, line for line (float maths, the tanh form, a straight line in OKLab). */
function meltPort(cum: number[], f: number, lab: number[][]): Rgb {
  const sh = [cum[0]!, cum[1]! - cum[0]!, cum[2]! - cum[1]!, cum[3]! - cum[2]!, 1 - cum[3]!];
  let sum = 0;
  for (let i = 0; i < 5; i++) { sh[i] = Math.max(sh[i]!, 0); sum += sh[i]!; }
  if (sum < 1e-6) return fromOklab(lab[4] as never);
  for (let i = 0; i < 5; i++) sh[i]! /= sum;
  for (let i = 0; i < 5; i++) {
    const v = sh[i]!;
    if (v <= 0.004 || v >= STREAM_FLOOR) continue;
    let big = 0; for (let j = 1; j < 5; j++) if (sh[j]! > sh[big]!) big = j;
    const need = STREAM_FLOOR - v;
    if (sh[big]! - need >= STREAM_FLOOR) { sh[big]! -= need; sh[i] = STREAM_FLOOR; }
  }
  let first = 0, last = 4;
  for (let i = 0; i < 4; i++) if (first === i && !(sh[i]! > 1e-9)) first = i + 1;
  for (let i = 4; i > 0; i--) if (last === i && i > first && !(sh[i]! > 1e-9)) last = i - 1;
  const phi = (x: number) => 0.5 * (1 + Math.tanh(0.7978846 * (x + 0.044715 * x * x * x)));
  let lo = -1000, edge = 0, tot = 0, acc: number[] = [0, 0, 0];
  for (let i = 0; i < 5; i++) {
    edge += sh[i]!;
    if (i < first || i > last) continue;
    if (i === first) lo = -1000;
    const hi = i === last ? 1000 : edge, cov = phi((hi - f) / STREAM_SOFT_EDGE) - phi((lo - f) / STREAM_SOFT_EDGE);
    lo = hi;
    if (cov <= 1e-6) continue;
    const o = lab[i]!;
    if (tot === 0) { acc = o.slice(); tot = cov; continue; }
    const t = cov / (tot + cov); tot += cov;
    acc = acc.map((v, k) => v + (o[k]! - v) * t);
  }
  return fromOklab(acc as never);
}

const COLS = laneColours('origin'), LAB = COLS.map((c) => toOklab(c) as number[]);
const SETS: number[][] = [[0.58, 0.06, 0.2, 0.04, 0.12], [0.4, 0, 0.45, 0.05, 0.1], [0.5, 0.1, 0.24, 0.06, 0.1], [0.02, 0.9, 0.02, 0.02, 0.04], [0, 0, 0, 1, 0], [1, 0, 0, 0, 0], [0, 0, 0, 0, 1], [0.3, 0.3, 0.3, 0, 0.1]];
const cumOf = (w: number[]) => { const t = w.reduce((a, b) => a + b, 0); let r = 0; return [0, 1, 2, 3].map((i) => (r += w[i]! / t)); };

test('the GLSL rule and the lobule\'s are one rule: the same colour at every place across, for every blend of streams', () => {
  let worst = 0;
  for (const w of SETS) for (let i = 0; i <= 40; i++) {
    const a = -1 + i / 20, g = meltPort(cumOf(w), (a + 1) / 2, LAB), l = pickStream({ cols: COLS, w }, a, [0, 0, 0]);
    worst = Math.max(worst, Math.abs(g[0] - l[0]), Math.abs(g[1] - l[1]), Math.abs(g[2] - l[2]));
  }
  assert.ok(worst < 2 / 255, `the two differ by ${(worst * 255).toFixed(2)} / 255`);
});

test('the tubes and the junction skins of the anatomy view and the Circuit read the one shared lensOfAt, and the lanes only through streamMelt', () => {
  assert.ok(VESSEL_FS.includes(LENS_OF_AT_GLSL) && SKIN_FS.includes(LENS_OF_AT_GLSL), 'one function in both programs');
  const t = shaderText(LENS_OF_AT_GLSL);
  assert.ok(t.includes('return vec4(streamMelt(c, across * 0.5 + 0.5, pal), 1.0);'), 'the lane lens is streamMelt');
  assert.ok(!t.includes('smoothstep(c.'), 'no hard stripe edge is left in the lane lens');
  assert.ok(t.includes(STREAM_SOFT_EDGE.toFixed(2)) && t.includes(STREAM_FLOOR.toFixed(2)), 'the two numbers are the shared ones');
});

test('the lanes palette uniform holds the five streams in OKLab (what streamMelt reads), and stays so across a lens change', async () => {
  const h = await frameFor('healthy');
  const field = new LensField();
  field.setContext({ healthy: h.healthy, ref: Float32Array.from(h.healthy.P) });
  field.onFrame(h.frame as never);
  field.setLens('origin', 0, true); field.step(0);
  const want = laneColours('origin').map((c) => toOklab(c));
  for (let i = 0; i < 5; i++) {
    const v = field.shared.laneColB.value[i]!;
    assert.ok(Math.abs(v.x - want[i]![0]) < 1e-6 && Math.abs(v.y - want[i]![1]) < 1e-6 && Math.abs(v.z - want[i]![2]) < 1e-6, `stream ${i} is in OKLab`);
  }
});

// Neighbouring streams melt in a STRAIGHT LINE in OKLab, never round the hue circle (the design lead's ruling, 14 Dec, on Mohammad's capture: round the circle, the border between orange and
// violet passed through yellow, green, cyan and blue). Pinned twice: the text the driver links (both programs, the tube's and the skin's) mixes in OKLab and reads no hue, and every view's colour
// across a border of two streams lies on the OKLab segment between those two colours, so it can show no third colour.
test('the melt mixes the streams in OKLab and never interpolates hue: the text both vessel programs link', () => {
  for (const [name, fs] of [['VESSEL_FS', VESSEL_FS], ['SKIN_FS', SKIN_FS]] as const) {
    assert.ok(block(driverText(fs), 'vec3 streamMelt('), `${name} links streamMelt`);
    assert.match(block(driverText(fs), 'vec3 streamMelt('), /acc\s*=\s*mix\(\s*acc\s*,\s*o\s*,\s*t\s*\)/, `${name}: the next stream is mixed into what stands in OKLab`);
    assert.doesNotMatch(block(driverText(fs), 'vec3 streamMelt('), /\b(atan|cos|sin|acos|asin)\s*\(/, `${name}: the melt takes no hue angle`);
    assert.doesNotMatch(block(driverText(fs), 'vec3 streamMelt('), /length\s*\(\s*\w+\.yz\s*\)/, `${name}: the melt takes no chroma (OKLCh)`);
  }
});

test('a border between two streams shows only those two colours, in the shader port and the lobule alike (no hue walk through a third)', () => {
  // the distance of OKLab point p from the segment a..b
  const offSeg = (p: number[], a: number[], b: number[]) => {
    const d = b.map((v, k) => v - a[k]!), len2 = d.reduce((x, v) => x + v * v, 0);
    const u = Math.max(0, Math.min(1, d.reduce((x, v, k) => x + v * (p[k]! - a[k]!), 0) / len2));
    return Math.hypot(...p.map((v, k) => v - (a[k]! + d[k]! * u)));
  };
  let worst = 0, pairs = 0;
  for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) {
    if (x === y) continue;
    const w = [0, 0, 0, 0, 0]; w[x] = 0.5; w[y] = 0.5;
    const a = LAB[Math.min(x, y)]!, b = LAB[Math.max(x, y)]!;
    if (Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) < 1e-3) continue;
    pairs++;
    for (let i = 0; i <= 80; i++) {
      const across = -1 + i / 40;
      for (const rgb of [meltPort(cumOf(w), (across + 1) / 2, LAB), pickStream({ cols: COLS, w }, across, [0, 0, 0])]) {
        // back to OKLab from the sRGB the two return
        const lab = toOklab(rgb as Rgb) as number[];
        worst = Math.max(worst, offSeg(lab, a, b));
      }
    }
  }
  assert.ok(pairs >= 6, `at least six pairs of distinct streams were melted (${pairs})`);
  assert.ok(worst < 0.01, `a border strayed ${worst.toFixed(4)} off the line between its two colours in OKLab`);
});

test('the numbers are the approved ones', () => { assert.equal(STREAM_SOFT_EDGE, 0.09); assert.equal(STREAM_FLOOR, 0.12); });

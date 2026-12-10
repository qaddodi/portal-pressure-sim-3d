// The liver weep's glow measures its distance to the edge in runs of segments, and a pixel skips a run whose box lies further than the nearest segment found so far
// (10 Dec audit 2.1.2: every pixel of the glow measured all 63 segments). The nearest run is measured first; the nearest segment is always among those measured, so the distance is the full loop's, to the bit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GLOW_PTS, GLOW_RUN, GLOW_RUNS, glowRunBoxes } from '../src/scene/disease/weep.ts';

type P = [number, number];
const seg = (p: P, a: P, b: P): number => {
  const ab: P = [b[0] - a[0], b[1] - a[1]];
  const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / Math.max(ab[0] * ab[0] + ab[1] * ab[1], 1e-12)));
  return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t);
};
/** The shader's two loops, in the same order: the full one, and the one that skips runs by their box. */
const full = (E: P[], p: P): number => { let d = 1e9; for (let i = 0; i < GLOW_PTS - 1; i++) d = Math.min(d, seg(p, E[i]!, E[i + 1]!)); return d; };
const byRuns = (E: P[], B: number[][], p: P): { d: number; measured: number } => {
  let d = 1e9, measured = 0, first = 0;
  const boxD = B.map((b) => Math.hypot(Math.max(b[0]! - p[0], p[0] - b[2]!, 0), Math.max(b[1]! - p[1], p[1] - b[3]!, 0)));
  for (let r = 1; r < GLOW_RUNS; r++) if (boxD[r]! < boxD[first]!) first = r;
  for (let k = 0; k <= GLOW_RUNS; k++) {
    const r = k === 0 ? first : k - 1;
    if ((k > 0 && r === first) || boxD[r]! > d) continue;
    for (let j = 0; j < GLOW_RUN; j++) { const i = r * GLOW_RUN + j; if (i >= GLOW_PTS - 1) break; d = Math.min(d, seg(p, E[i]!, E[i + 1]!)); measured++; }
  }
  return { d, measured };
};

test('skipping runs by their box gives the full loop\'s distance at every pixel, and measures far fewer segments', () => {
  // a liver's lower edge in its own units: a wavy line across about 500 units, as along() lays the 64 points
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const E: P[] = Array.from({ length: GLOW_PTS }, (_, k) => [330 + k * 8 + rnd() * 3, 120 + 25 * Math.sin(k / 6) + rnd() * 4]);
  const B = glowRunBoxes(E);
  assert.equal(B.length, GLOW_RUNS);
  for (let i = 0; i < GLOW_PTS - 1; i++) {
    const b = B[Math.floor(i / GLOW_RUN)]!;
    for (const q of [E[i]!, E[i + 1]!]) assert.ok(q[0] > b[0]! && q[0] < b[2]! && q[1] > b[1]! && q[1] < b[3]!, `segment ${i} lies inside its run's box`);
  }
  let measured = 0, n = 0;
  for (let y = 60; y < 220; y += 3.7) for (let x = 300; x < 880; x += 4.3) {
    const p: P = [x, y], r = byRuns(E, B, p);
    assert.equal(r.d, full(E, p), `the same distance at (${x.toFixed(1)}, ${y.toFixed(1)})`);
    measured += r.measured; n++;
  }
  assert.ok(measured / n < (GLOW_PTS - 1) / 2, `fewer than half the segments are measured on average (${(measured / n).toFixed(1)} of ${GLOW_PTS - 1})`);
  console.log(`segments measured per pixel: ${(measured / n).toFixed(1)} of ${GLOW_PTS - 1}`);
});

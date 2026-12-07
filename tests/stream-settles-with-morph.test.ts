// Mohammad, 7 Dec: "for slide decks I feel like changes are happening actively as the slide flips and I can see arrows flowing fast and flipping directions as the thing settles."
// Cause (measured in node on the real engine, every consecutive pair of slides, probe: the figure morphs 1.2 to 2 s, then the chevrons' own 3 s mean (MEAN_TAU) and the 4 s reversal hold
// were still catching up: 6 to 14 s after a slide had landed the shown speeds were still moving, and a vessel that turns round stood still and turned late).
// The rule: while the engine is easing to a slide's state (frame.morphing) the streams follow it as it goes; the slide's landing is the end of the change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EDGES } from '../src/engine/hales/portal/topology.js';
import { Streams } from '../src/scene/blood/streams.ts';

const NE = (EDGES as unknown[]).length;
const mk = (q: (k: number) => number, t: number, morphing: boolean) => {
  const Q = Float64Array.from({ length: NE }, (_, k) => q(k));
  return { Q, Qf: Q, D: new Float64Array(NE).fill(3), t, morphing, jump: false };
};
/** Plays a change of every vessel's flow from `a` to `b` over `ms` the way the engine posts it (60 frames a second), then holds `b`; returns the seconds after landing that any shown speed was still moving. */
function run(a: number, b: number, ms: number, morph: boolean): { settle: number; endDir: number[]; pop: number } {
  const s = new Streams();
  s.setHealthy({ Q: new Float64Array(NE).fill(Math.abs(a) || 5) });
  let now = 0, t = 0;
  const frame = (q: number, m: boolean) => { s.onFrame(mk(() => q, t, m) as never); s.step(now); };
  for (; now < 12000; now += 16, t += 0.016) frame(a, false);   // (the opening patient, long settled)
  const v0 = Float64Array.from({ length: NE }, (_, k) => s.stream(k).vd);
  const t0 = now;
  let pop = 0, pv = v0;
  for (; now < t0 + ms; now += 16, t += 0.016) { const k = (now - t0) / ms, e = k * k * (3 - 2 * k); frame(a + (b - a) * e, morph); const row = Float64Array.from({ length: NE }, (_, k) => s.stream(k).vd); for (let k = 0; k < NE; k++) pop = Math.max(pop, Math.abs(row[k]! - pv[k]!) / (Math.abs(v0[k]!) + 10)); pv = row; }
  const landed = now;
  const trace: Float64Array[] = [];
  for (; now < landed + 14000; now += 16, t += 0.016) { frame(b, false); trace.push(Float64Array.from({ length: NE }, (_, k) => s.stream(k).vd)); }
  const fin = trace[trace.length - 1]!;
  let last = -1;
  trace.forEach((row, r) => { for (let k = 0; k < NE; k++) if (Math.abs(row[k]! - fin[k]!) > 0.05 * Math.abs(fin[k]!) + 0.02) last = r; });
  return { settle: (last + 1) * 0.016, endDir: Array.from({ length: NE }, (_, k) => Math.sign(s.stream(k).vd)), pop };
}

test('a slide\'s change of patient: the shown streams are at the slide\'s state within 2 s of its landing, for a faster flow, a slower one and one that turns round (every vessel)', () => {
  for (const [a, b] of [[4, 9], [9, 3], [6, -6], [-5, 5]] as const) {
    const r = run(a, b, 2000, true);
    assert.ok(r.pop < 0.08, `${a} to ${b}: a shown speed moved ${(r.pop * 100).toFixed(0)}% in one frame (it eases, never pops)`);
    assert.ok(r.settle <= 2, `${a} to ${b}: shown speeds still moving ${r.settle.toFixed(1)} s after landing`);
    assert.ok(r.endDir.every((d) => d === Math.sign(b)), `${a} to ${b}: every vessel ends pointing the way the slide's flow goes`);
  }
});

test('the old way: the same change with the engine not flagged as easing takes the mean\'s 3 s (the rule is the flag, nothing else changes)', () => {
  const r = run(4, 9, 2000, false);
  assert.ok(r.settle > 2, `unflagged: ${r.settle.toFixed(1)} s`);
});

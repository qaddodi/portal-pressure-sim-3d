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

// The page never reads a number off a blend of two patients: the host's morph never re-solves the network (healthy to cirr-decomp: the ascites rate read -792 mL/day between 0 and +142).
type Read = { hvpg: number; whvp: number; fhvp: number; pv: number; ivc: number; portalIn: number; vitals?: { co: number }; varix?: { d: number }; ascites?: { ratePerDay: number } };
const READ: Record<string, (m: Read) => number> = {
  hvpg: (m) => m.hvpg, whvp: (m) => m.whvp, fhvp: (m) => m.fhvp, pv: (m) => m.pv, ivc: (m) => m.ivc, portalIn: (m) => m.portalIn,
  co: (m) => m.vitals?.co ?? NaN, varixD: (m) => m.varix?.d ?? NaN, ascitesPerDay: (m) => m.ascites?.ratePerDay ?? NaN,
};
test('a real morph, healthy to cirr-decomp: every readable metric stays within the two patients; the figure\'s own metrics are the live blend', async () => {
  const { createCore } = await import('../src/engine/hales/host/worker-core.js');
  const { adoptFrame, latest, useEngine } = await import('../src/engine/store.ts');
  const { figureMetricsOf } = await import('../src/engine/figure-frame.ts');
  type Msg = { type: string; snap?: unknown; reqId?: number; metrics?: Record<string, unknown>; morphing?: boolean };
  const out: Msg[] = [];
  // (a posted frame is copied on its way to the page: the host reuses one metrics record in place, so each is cloned as it is posted)
  const core = createCore((m: Msg) => { out.push(m.type === 'frame' ? structuredClone(m) : m); });
  await core.handle({ type: 'init' });
  await core.handle({ type: 'run', running: false });
  const snapOf = async (id: string, reqId: number) => { await core.handle({ type: 'preset', id, reqId }); await core.handle({ type: 'snapshot', reqId: reqId + 100 }); return out.filter((m) => m.type === 'snapshot').pop()!.snap; };
  const A = await snapOf('healthy', 1), B = await snapOf('cirr-decomp', 2);
  await core.handle({ type: 'restore', snap: A });
  const from = out.length;
  await core.handle({ type: 'morph', snap: B, ms: 700 });
  await new Promise((ok) => setTimeout(ok, 1300));   // lint-ok raw-time: the host's own timers run in real time
  core.dispose();
  const frames = out.slice(from).filter((m) => m.type === 'frame');
  const morph = frames.filter((f) => f.morphing), calm = frames.filter((f) => !f.morphing);
  assert.ok(morph.length >= 10 && calm.length >= 1, `${morph.length} morph frames, ${calm.length} settled ones`);
  // (the restore's own frame, the first of the morph, is the jump: the patient the morph starts from)
  const a = frames[0]!.metrics as Read, b = calm[calm.length - 1]!.metrics as Read;
  const seen: Record<string, number[]> = {}, live: Record<string, number[]> = {};
  for (const f of frames) {
    adoptFrame(f as unknown as Parameters<typeof adoptFrame>[0]);
    const shown = latest.frame!;
    if (!f.morphing || f === frames[0]) continue;
    for (const [k, read] of Object.entries(READ)) {
      (seen[k] ??= []).push(read(shown.metrics as Read));
      (live[k] ??= []).push(read(figureMetricsOf(shown) as Read));
    }
    assert.equal(shown.figureMetrics, f.metrics, 'the live blend is kept for the figure');
  }
  for (const [k, read] of Object.entries(READ)) {
    const lo = Math.min(read(a), read(b)), hi = Math.max(read(a), read(b));
    assert.ok(seen[k]!.every((v) => v >= lo - 1e-9 && v <= hi + 1e-9), `${k}: a readable value left [${lo.toFixed(2)}, ${hi.toFixed(2)}]: ${seen[k]!.map((v) => v.toFixed(2)).join(' ')}`);
  }
  const asc = live.ascitesPerDay!, ends = [READ.ascitesPerDay!(a), READ.ascitesPerDay!(b)];
  assert.ok(Math.min(...asc) < Math.min(...ends) - 50, `the live blend does leave the range (that is the case: ${Math.min(...asc).toFixed(0)} mL/day between ${ends.map((v) => v.toFixed(0)).join(' and ')}), so it must not be what is read`);
  assert.deepEqual(seen.hvpg, seen.hvpg!.map(() => a.hvpg), 'the headline is held at the settled patient until landing');
  assert.equal(useEngine.getState().hvpg, b.hvpg, 'landed: the headline is the new patient\'s (the tile rolls once)');
  assert.equal(latest.frame!.figureMetrics, undefined, 'landed: no second field');
});

test('holdMorph: nothing settled yet reads live; a jump clears the hold; a settled frame is its own', async () => {
  const { holdMorph } = await import('../src/engine/figure-frame.ts');
  const settled = { hvpg: 5 }, blend = { hvpg: 9 };
  const mid = { morphing: true, jump: false, metrics: blend } as never, jump = { morphing: true, jump: true, metrics: blend } as never, rest = { morphing: false, jump: false, metrics: blend } as never;
  assert.equal(holdMorph(mid, null).shown, mid, 'boot: no settled frame yet, the live one');
  assert.equal(holdMorph(mid, null).calm, null, 'and the live blend is never kept as the settled one');
  const held = holdMorph(mid, settled as never);
  assert.equal(held.shown.metrics, settled);
  assert.equal(held.shown.figureMetrics, blend);
  assert.equal(holdMorph(jump, settled as never).shown, jump, 'a jump: a new patient, nothing blends across it');
  assert.equal(holdMorph(rest, settled as never).calm, blend, 'a settled frame becomes the one held');
});

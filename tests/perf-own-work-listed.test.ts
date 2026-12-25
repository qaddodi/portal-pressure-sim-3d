// iPhone ?perf at e2e625d7: 969 frames waited 20 ms or more on the GPU, and the slow list (the forty longest by the longer of work and gap) was all gaps, so the six long tasks of 51 to 79 ms
// "during frame:camera" had no frame line to name them. The clock now also keeps the twelve frames with the most work of their own, and ?perf lists those the gaps left off. The first frames
// (#4, 111 ms; #5, 206 ms gap) were drawn under the splash and say so.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClock, SLOW_WORK_KEEP, type Env } from '../src/clock/frame.ts';
import { perfReport } from '../src/ui/perf/report.ts';

function run(frames: { gap: number; work: number }[]) {
  let t = 1000, id = 0, cb: ((t: number) => void) | null = null, work = 0;
  const env: Env = { raf: (f) => { cb = f; return ++id; }, cancel: () => { cb = null; }, now: () => t };
  const c = createClock(env);
  c.on('render', () => { t += work; }, 0, { name: 'draw' });
  const h = c.hold('test');
  for (const f of frames) { t += f.gap; work = f.work; const f1 = cb as ((t: number) => void) | null; cb = null; f1?.(t); }
  h.release();
  return c.stats();
}

test('a frame with long work of its own stays on the list when a hundred long gaps would push it off', () => {
  const frames = Array.from({ length: 120 }, (_, i) => ({ gap: 150 + i, work: 4 }));
  frames.splice(60, 0, { gap: 40, work: 79 });   // (the 79 ms frame's own gap is short: by the longer of the two it ranks last)
  const s = run(frames);
  assert.ok(s.slow.some((f) => f.ms >= 79), 'the 79 ms frame is kept');
  assert.ok(s.slow.length <= 40 + SLOW_WORK_KEEP);
  const own = [...s.slow].filter((f) => f.ms >= 30);
  assert.equal(own.length, 1);
});

test('the report lists the frames of long own work the gaps crowded out, and marks the ones drawn before the lift', () => {
  const phases = { engine: 0, tween: 0, camera: 79, render: 4, tags: 1 };
  const mk = (n: number, at: number, ms: number, gap: number) => ({ frame: n, at, ms, gap, real: { at, gap }, phases, tags: ['scene'], bound: gap > 50 ? ('gpu/compositor' as const) : null });
  const gaps = Array.from({ length: 12 }, (_, i) => mk(100 + i, 5000 + i * 300, 6, 400 - i));
  const slow = [mk(4, 3300, 111, 0), ...gaps, mk(2201, 58000, 79, 38)];
  slow.sort((a, b) => Math.max(b.ms, b.gap) - Math.max(a.ms, a.gap));
  const txt = perfReport({ framesDrawn: 2286, windowFrames: 240, p50: 11, p95: 14, max: 56, slow, awake: false, holds: [] },
    { ua: 'x', dpr: 3, size: '440x894', look: 'black', hash: 'h', boot: { stamps: { lift: 3319 }, late: { total: 0, rows: [] }, longTasks: { measured: false, total: 0, rows: [] }, slots: [] } });
  assert.match(txt, /that the longest gaps left off the list above:\n\s+#4 .*work 111\.0 ms.*under the splash \(before the lift\)\n\s+#2201 .*work 79\.0 ms · gap 38\.0 ms/);
  assert.doesNotMatch(txt.split('\n').find((l) => l.includes('#2201')) ?? '', /under the splash/);
});

test('the report says what the model gave up on or capped, and nothing when it did neither', () => {
  const s = run([{ gap: 16, work: 4 }]);
  const ctx = { ua: 'test', dpr: 3, size: '402×874', look: 'soft', hash: 'h' };
  assert.ok(!perfReport(s, ctx).includes('model, this patient'));
  assert.ok(!perfReport(s, { ...ctx, model: { unsettled: 0, bellyCapped: 0, settle: { residual: 0 } } }).includes('model, this patient'));
  const said = perfReport(s, { ...ctx, model: { unsettled: 2, settle: { residual: 0.0069 }, bellyCapped: 1 } });
  assert.match(said, /model, this patient: 2 settles ended still moving \(the last one by 0\.0069 mmHg\) · the ascites was held at its cap in 1 day step$/m);
});

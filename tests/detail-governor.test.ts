import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { govern, newGovernor, WINDOW, MAX_DROP, HOLD_MS, MAX_HOLD_MS } from '../src/scene/detail-governor.ts';
import { createClock, AMBIENT_FPS, AMBIENT_FPS_PHONE, type Env, type FrameInfo } from '../src/clock/frame.ts';
import { figureDpr } from '../src/scene/quality.ts';

/** Run `n` frames of `dt` ms from page time `t`; returns the time after and the drop. */
function run(g: ReturnType<typeof newGovernor>, t: number, n: number, dt: number) { let d = g.drop; for (let i = 0; i < n; i++) { t += dt; d = govern(g, t, dt); } return { t, d }; }

test('steady 60 per second never lowers anything; a gap is a pause, not a slow frame', () => {
  const g = newGovernor(); let t = 0;
  ({ t } = run(g, t, WINDOW * 20, 16.7)); assert.equal(g.drop, 0);
  for (let i = 0; i < 100; i++) { t += 900; govern(g, t, 900); }   // (a frame after every half-second rest)
  assert.equal(g.drop, 0);
});

test('a window that is half slow takes one notch down, a second slow window another, and no more than the maximum', () => {
  const g = newGovernor(); let t = 0;
  ({ t } = run(g, t, WINDOW, 40)); assert.equal(g.drop, 1);
  ({ t } = run(g, t, WINDOW, 40)); assert.equal(g.drop, 2);
  ({ t } = run(g, t, WINDOW * 5, 40)); assert.equal(g.drop, MAX_DROP);
});

test('one slow frame in a calm run does nothing (a stall is not a trend)', () => {
  const g = newGovernor(); let t = 0;
  for (let i = 0; i < 10; i++) { ({ t } = run(g, t, WINDOW - 1, 16.7)); t += 90; govern(g, t, 90); }
  assert.equal(g.drop, 0);
});

test('a notch comes back only after the hold and a whole calm window; a drop right after a raise doubles the wait (no bouncing)', () => {
  const g = newGovernor(); let t = 0;
  ({ t } = run(g, t, WINDOW, 40)); assert.equal(g.drop, 1);
  ({ t } = run(g, t, WINDOW * 10, 16.7)); assert.equal(g.drop, 1, 'calm, but inside the hold');
  t += HOLD_MS; ({ t } = run(g, t, WINDOW, 16.7)); assert.equal(g.drop, 0, 'calm for the hold: given back');
  ({ t } = run(g, t, WINDOW, 40)); assert.equal(g.drop, 1, 'slow again at once');
  assert.equal(g.hold, HOLD_MS * 2, 'so the next wait is twice as long');
  for (let i = 0; i < 10; i++) { t += g.hold; ({ t } = run(g, t, WINDOW, 16.7)); ({ t } = run(g, t, WINDOW, 40)); }
  assert.equal(g.hold <= MAX_HOLD_MS, true);
});

test('the notch lowers the figure\'s pixel ratio below the ceiling the person chose, never above it, and never below 1', () => {
  const at = (detail: number, drop: number) => figureDpr(Math.max(0, detail - drop), true, false, 3);
  assert.equal(at(2, 0), 2); assert.equal(at(2, 1), 1.5); assert.equal(at(2, 2), 1);
  assert.equal(at(1, 2), 1); assert.equal(at(0, 2), 1);
});

test('Stage feeds it the clock\'s frames and applies a notch only at rest', () => {
  const src = readFileSync(new URL('../src/scene/Stage.tsx', import.meta.url), 'utf8');
  assert.match(src, /govern\(gov, /);
  assert.match(src, /figureDetail - /);
});

test('Auto detail is a setting (on by default, saved), a switch under the Figure detail steps, and Stage holds the chosen step when it is off', async () => {
  const { DEFAULTS, parseSettings } = await import('../src/state/settings.ts');
  assert.equal(DEFAULTS.autoDetail, true);
  assert.equal(parseSettings(JSON.stringify({ autoDetail: false })).autoDetail, false);
  assert.equal(parseSettings(null).autoDetail, true);
  const sheet = readFileSync(new URL('../src/ui/settings/SettingsSheet.tsx', import.meta.url), 'utf8');
  assert.match(sheet, /<FigureDetail \/>\s*<AutoDetail \/>/);   // (under Figure > More since the presets, R6)
  const stage = readFileSync(new URL('../src/scene/Stage.tsx', import.meta.url), 'utf8');
  assert.match(stage, /st\.autoDetail \? gov\.drop : 0/);
});

/**
 * The real clock on a display of `hz`, run for `seconds` of page time, with the real governor on its frames (what Stage does). The scene's own pattern: a system asks for the next ambient frame from inside its frame,
 * and the engine posts a full-rate frame every `engineMs`.
 */
function playing(hz: number, seconds: number, ambientFps: number, engineMs: number, work = 0.4) {
  let t = 1000; const q: { cb: ((t: number) => void) | null } = { cb: null };
  const env: Env = { raf: (c) => { q.cb = c; return 1; }, cancel: () => { q.cb = null; }, now: () => t };
  const c = createClock(env); c.setAmbientFps(ambientFps);
  const g = newGovernor(c.now()); let drawn = 0, paced = 0, nextEngine = t + engineMs;
  c.on('camera', () => { c.invalidate('flow-marks', { ambient: true }); });
  c.on('render', () => { t += work; });
  c.on('tags', (f: FrameInfo) => { drawn++; if (f.pace > 0) paced++; govern(g, f.time, f.dt, f.prevMs, f.pace); }, 90);
  const vsync = 1000 / hz, end = t + seconds * 1000;
  c.invalidate('start'); let v = t;
  while (t < end) {
    v += vsync; t = Math.max(t, v);
    if (t >= nextEngine) { c.invalidate('engine-frame'); nextEngine += engineMs; }
    const run = q.cb; q.cb = null; run?.(t);
  }
  return { g, drawn, paced, rate: drawn / seconds };
}

// PERF-01 / F-44: the clock's deliberate 30 (desktop) and 24 (phone) frames a second, with the engine's full-rate frames between, ran the governor down two notches in 1.7 s at 60 and 120 Hz.
for (const hz of [60, 120]) for (const [name, fps] of [['desktop 30', AMBIENT_FPS], ['phone 24', AMBIENT_FPS_PHONE]] as const) {
  test(`a figure that only plays at ${name} fps on a ${hz} Hz display for 120 s drops nothing (ambient pacing is a cadence, not slowness)`, () => {
    const r = playing(hz, 120, fps, 105);
    assert.ok(r.rate > fps * 0.8 && r.rate < fps * 1.5, `drawn ${r.rate.toFixed(1)} a second: the run really was paced`);
    assert.ok(r.paced > r.drawn * 0.5, 'most frames carried the clock\'s own pace');
    assert.equal(r.g.drop, 0);
  });
}

test('the same paced run with real slowness (every frame costs 40 ms of work) still drops, so the governor is not blind', () => {
  assert.equal(playing(60, 20, AMBIENT_FPS, 105, 40).g.drop, MAX_DROP);
});

test('paced frames that arrive late by whole slots (a struggling phone) still count as slow, on-time ones do not', () => {
  const g = newGovernor(); let t = 0;
  // 24 a second asked for, 41.7 ms slots, frames arriving every 100 ms (two slots late each time)
  for (let i = 0; i < WINDOW * 2; i++) { t += 100; govern(g, t, 100, 1, 1000 / AMBIENT_FPS_PHONE); }
  assert.equal(g.drop, MAX_DROP);
  const h = newGovernor(); t = 0;
  for (let i = 0; i < WINDOW * 20; i++) { t += i % 2 ? 33.3 : 50; govern(h, t, i % 2 ? 33.3 : 50, 1, 1000 / AMBIENT_FPS_PHONE); }
  assert.equal(h.drop, 0, 'a 24 a second cadence on a 60 Hz display (33 and 50 ms in turn) is on time');
});

test('a full-rate frame (pace 0) is judged as before, by its gap and by the work before it', () => {
  const g = newGovernor(); let t = 0;
  for (let i = 0; i < WINDOW; i++) { t += 16.7; govern(g, t, 16.7, 30, 0); }
  assert.equal(g.drop, 1, 'a 30 ms frame of work is slow even at a steady 60 a second');
});

test('the clock hands the governor the frame\'s pace: 0 for a full-rate frame, the interval for an ambient one, the floor in the lite figure', () => {
  let t = 1000; const q: { cb: ((t: number) => void) | null } = { cb: null };
  const c = createClock({ raf: (f) => { q.cb = f; return 1; }, cancel: () => undefined, now: () => t });
  const seen: FrameInfo[] = []; c.on('tags', (f) => { seen.push({ ...f }); });
  const tick = (ms: number) => { t += ms; const run = q.cb; q.cb = null; run?.(t); };
  c.invalidate('ordinary'); tick(16); c.invalidate('marks', { ambient: true }); tick(16); tick(40);
  assert.equal(seen[0]!.pace, 0); assert.equal(seen[0]!.prevMs, 0, 'first frame after waking: no work to report');
  assert.ok(seen[1]!.pace > 0 && seen[1]!.pace <= 1000 / AMBIENT_FPS + 1e-9);
});

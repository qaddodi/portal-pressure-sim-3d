import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { govern, newGovernor, WINDOW, MAX_DROP, HOLD_MS, MAX_HOLD_MS, CADENCE_KEEP_MS } from '../src/scene/detail-governor.ts';
import { createClock, AMBIENT_FPS, AMBIENT_FPS_PHONE, type Env, type FrameInfo } from '../src/clock/frame.ts';
import { figureDpr, MAX_BUFFER_PIXELS } from '../src/scene/quality.ts';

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

test('the notch lowers the figure\'s pixel ratio one rung of the screen\'s ladder below the ceiling the person chose, never above it, and never below 1', () => {
  const at = (device: number, detail: number, drop: number) => figureDpr(detail, true, false, device, false, 0, drop);
  // a 3x iPhone (rungs 1x, 1.5x): the ceiling, then the floor
  assert.equal(at(3, 2, 0), 1.5); assert.equal(at(3, 2, 1), 1); assert.equal(at(3, 2, 2), 1);
  assert.equal(at(3, 1, 2), 1); assert.equal(at(3, 0, 2), 1);
  // a 2x Mac (rungs 1x, 2x): Standard and Sharp are both 2x, so a notch from either must reach 1x (it never lands on the rung it left)
  assert.equal(at(2, 2, 1), 1); assert.equal(at(2, 1, 1), 1);
});

test('Stage feeds it the clock\'s frames and applies a notch only at rest', () => {
  const src = readFileSync(new URL('../src/scene/Stage.tsx', import.meta.url), 'utf8');
  assert.match(src, /govern\(gov, /);
  assert.match(src, /figureDpr\(st\.figureDetail, [^;]*, cuts\.ratioDrop\)/, 'past the three cuts, the notch is handed to figureDpr, which takes it down the ladder of this screen');
});

test('the notches cut different costs, least seen first: coarse organs, a quarter organ map, 2x MSAA, then the pixel ratio (review 19 Dec, B-1)', async () => {
  const { cutsFor, maxDrop, cutsWords, FULL } = await import('../src/scene/detail-cuts.ts');
  assert.deepEqual(cutsFor(0), FULL);
  assert.deepEqual(cutsFor(1), { coarse: true, mapDiv: 2, samples: 4, ratioDrop: 0 });
  assert.deepEqual(cutsFor(2), { coarse: true, mapDiv: 4, samples: 4, ratioDrop: 0 });
  assert.deepEqual(cutsFor(3), { coarse: true, mapDiv: 4, samples: 2, ratioDrop: 0 });
  assert.deepEqual(cutsFor(4), { coarse: true, mapDiv: 4, samples: 2, ratioDrop: 1 });
  // (a 3x iPhone on Standard has one rung under 1.5x: four notches worth taking, where it had one; on Soft, the floor, the three cuts alone)
  assert.equal(maxDrop(1), 4); assert.equal(maxDrop(0), 3); assert.equal(MAX_DROP, maxDrop(2));
  const g = newGovernor(); g.max = maxDrop(0); let t = 0;
  ({ t } = run(g, t, WINDOW * 8, 40)); assert.equal(g.drop, 3, 'never past the notches this screen has');
  g.max = 1; ({ t } = run(g, t, WINDOW, 40)); assert.equal(g.drop, 1, 'a screen that has fewer now takes the extra back');
  assert.equal(cutsWords(cutsFor(4)), 'detail governor: organs at their coarse level, organ map at 1/4, MSAA 2x, pixel ratio 1 rung down');
  assert.equal(cutsWords(FULL), 'detail governor: full detail');
});

test('the organ map and the multisampled target read the cuts in force', async () => {
  const { DETAIL_CUTS, setDetailCuts, cutsFor } = await import('../src/scene/detail-cuts.ts');
  const { mapSide } = await import('../src/scene/organ-veil/organ-map.ts');
  const { PostAA } = await import('../src/scene/post-aa.ts');
  const gl = { capabilities: { maxSamples: 8 } } as never, aa = new PostAA();
  try {
    assert.equal(mapSide(1000), 500); assert.equal(aa.samplesFor(gl), 4);
    assert.equal(setDetailCuts(cutsFor(3)), true); assert.equal(setDetailCuts(cutsFor(3)), false, 'the same cuts change nothing');
    assert.equal(mapSide(1000), 250); assert.equal(aa.samplesFor(gl), 2);
  } finally { setDetailCuts(cutsFor(0)); }
  assert.equal(DETAIL_CUTS.samples, 4);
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
  // the phone's ambient rate asked for, frames arriving every 2.2 slots (about two slots late each time)
  const slot = 1000 / AMBIENT_FPS_PHONE, late = slot * 2.2;
  for (let i = 0; i < WINDOW * (MAX_DROP + 1); i++) { t += late; govern(g, t, late, 1, slot); }
  assert.equal(g.drop, MAX_DROP);
  const h = newGovernor(); t = 0;
  // (on a 60 Hz display a slot lands on whole 16.7 ms ticks: round up to the next, as the display does)
  for (let i = 0; i < WINDOW * 20; i++) { const gap = Math.ceil(slot / (1000 / 60) - 1e-9) * (1000 / 60); t += gap; govern(h, t, gap, 1, slot); }
  assert.equal(h.drop, 0, 'the phone cadence on a 60 Hz display is on time');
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

// RESP-13: a display capped at 30 a second (an iPhone in Low Power Mode) has a 33 ms gap that is its rate, not slowness.
test('a steady 33 ms cadence from the first frame (a display capped at 30) is its rate: nothing is dropped, in 10 minutes', () => {
  const g = newGovernor(); let t = 0;
  for (let i = 0; i < 18_000; i++) { t += 33.3 + (i % 3 - 1) * 0.8; govern(g, t, 33.3 + (i % 3 - 1) * 0.8, 1, 0); }
  assert.equal(g.drop, 0);
  assert.ok(Math.abs(g.cadence - 33.3) < 1.5, 'measured, not assumed');
});

test('a capped display that stutters (a quarter of its frames come a tick late) still drops: the cadence excuses the rate, not the load', () => {
  const g = newGovernor(); let t = 0;
  for (let i = 0; i < WINDOW * (MAX_DROP + 2); i++) { const dt = i % 2 ? 33.3 : 66.6; t += dt; govern(g, t, dt, 1, 0); }
  assert.equal(g.drop, MAX_DROP);
});

test('a display that gave 60 a second and then slows to 33 ms is slow until the memory of the fast cadence runs out, then it is its rate and the notches come back', () => {
  const g = newGovernor(); let t = 0;
  ({ t } = run(g, t, WINDOW * 2, 16.7)); assert.equal(g.drop, 0);
  ({ t } = run(g, t, WINDOW * (MAX_DROP + 1), 33.3)); assert.equal(g.drop, MAX_DROP, 'a slowdown the display had not shown before');
  t += CADENCE_KEEP_MS; ({ t } = run(g, t, WINDOW * 2, 33.3));
  t += HOLD_MS; ({ t } = run(g, t, WINDOW * 3, 33.3));
  assert.ok(g.drop < MAX_DROP, 'a cadence that has stood for the memory is the display\'s: calm gives the notches back');
});

test('a steady 40 ms (25 a second) is never taken as a display cadence: it is slow wherever it comes from', () => {
  const g = newGovernor(); let t = 0;
  ({ t } = run(g, t, WINDOW * (MAX_DROP + 2), 40)); assert.equal(g.drop, MAX_DROP);
});

test('a figure that plays on a display capped at 30 a second (60 Hz display in Low Power Mode) for 120 s drops nothing, desktop and phone ambient pacing', () => {
  for (const fps of [AMBIENT_FPS, AMBIENT_FPS_PHONE]) assert.equal(playing(30, 120, fps, 105).g.drop, 0, `ambient ${fps}`);
});

test('the pixel budget: a window under it keeps the ratio the person chose; a bigger one gets the largest rung of the ladder that fits; never under 1 and never over the choice', () => {
  const px = (w: number, h: number) => w * h;
  const at = (detail: number, w: number, h: number, dpr: number) => figureDpr(detail, true, false, dpr, false, px(w, h));
  assert.equal(at(2, 1920, 1080, 2), 2, 'full HD at 2x passes whole');
  assert.equal(at(1, 1440, 900, 2), 2, 'Standard on a 2x Mac is 2x, and a 1440 x 900 window is inside the budget');
  assert.equal(at(2, 390, 844, 3), 1.5);
  const wide = at(1, 3440, 1440, 2);
  assert.equal(wide, 1, `3440 x 1440 on a 2x screen is cut to the rung under what fits (${wide})`);
  assert.ok(px(3440, 1440) * wide * wide <= MAX_BUFFER_PIXELS + 1, 'and the buffer is inside the budget');
  const k = at(2, 3840, 2160, 2);
  assert.ok(px(3840, 2160) * k * k <= MAX_BUFFER_PIXELS + 1 && k >= 1);
  assert.equal(at(2, 7680, 4320, 2), 1, 'never under 1');
  assert.equal(figureDpr(2, true, false, 2), 2, 'no area given: no budget');
  const stage = readFileSync(new URL('../src/scene/Stage.tsx', import.meta.url), 'utf8');
  assert.equal((stage.match(/figureDpr\(/g) ?? []).length, (stage.match(/stagePixels\(\)/g) ?? []).length, 'every Stage call of figureDpr passes the stage area');
});

test('idle frames that come on time never give a notch back: only full-rate frames prove the figure is calm (his iPhone, 19 Dec: moves at 15.6 fps, the ratio still 1.5x)', () => {
  const g = newGovernor(); let t = 0;
  ({ t } = run(g, t, WINDOW * 2, 64)); assert.equal(g.drop, 2, 'a move at 15 a second takes notches');
  const slot = 1000 / AMBIENT_FPS_PHONE;
  for (let i = 0; i < 20 * 60 * AMBIENT_FPS_PHONE; i++) { t += slot; govern(g, t, slot, 4, slot); }   // (twenty minutes of the figure idling, every frame on its slot)
  assert.equal(g.drop, 2, 'idling says nothing about a move: the notches stay for the next gesture');
  t += HOLD_MS; ({ t } = run(g, t, WINDOW, 16.7)); assert.equal(g.drop, 1, 'a move that runs at the display\'s rate gives one back');
});

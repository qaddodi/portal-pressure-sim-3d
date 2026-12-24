// ?perf's meter (spike plan, 10 Dec, section E). The readout printed the 40 slowest frames and five names on each, so a session with forty different causes showed the top few, and the
// spikes were found one at a time. These check the four new instruments on stand-ins, no browser:
//   1. the budget ledger holds every frame after the lift to the frame budget and lists every part that broke its cap, with its worst frame (clock/ledger.ts, clock/budget.ts);
//   2. the background slot counts every step over the step cap, by what the job said it was doing (clock/idle.ts);
//   3. the chip meter times each drawn frame by a fence, says on a slow frame whether the chip had finished the frame before, and counts what a frame made on the chip (clock/gpu-meter.ts);
//   4. the calibration number is a fixed kernel and a line (clock/calibrate.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClock, type Env } from '../src/clock/frame.ts';
import { createLedger } from '../src/clock/ledger.ts';
import { OWN_WORK, rowOf, STEP_CAP_MS } from '../src/clock/budget.ts';
import { createQuiet, type QuietEnv } from '../src/clock/idle.ts';
import { createdWords, createGpuMeter, NEVER_MS } from '../src/clock/gpu-meter.ts';
import { frameBegin, frameEnd, setFrameHook, slowFrameStats, type InfoLike } from '../src/clock/render-stats.ts';
import { splitFrames } from '../src/clock/frame-split.ts';
import { calibrationLine, historyLine, kernel } from '../src/clock/calibrate.ts';
import { chipLines, ledgerLines, perfReport, stepLines } from '../src/ui/perf/report.ts';

/** A clock on a hand-turned timeline, with a camera-phase system that notes the figure's parts (as Stage does) and costs what `cost` says this frame. */
function clockWith(cost: () => { shapes: number; disease: number; draw: number }) {
  let t = 1000, cb: ((t: number) => void) | null = null, id = 0;
  const env: Env = { raf: (f) => { cb = f; return ++id; }, cancel: () => { cb = null; }, now: () => t };
  const c = createClock(env);
  let k = { shapes: 0, disease: 0, draw: 0 };
  c.on('camera', () => {
    k = cost();
    t += k.shapes + k.disease;
    c.noteParts('camera', 'scene', [['shapes', k.shapes], ['disease', k.disease], ['micro lobule 3d update', k.shapes / 2]]);
  }, 0, { name: 'scene' });
  c.on('render', () => { t += k.draw; }, 0, { name: 'r3f' });
  const step = (gap = 16) => { t += gap; const f = cb; cb = null; f?.(t); };
  return { c, step, get t() { return t; } };
}

test('the ledger charges only frames after the lift, every part over its cap, and keeps the worst frame with who asked and where the time went', () => {
  let n = 0, lift: number | undefined;
  const k = clockWith(() => { n++; return n === 30 ? { shapes: 9, disease: 1, draw: 3 } : n === 60 ? { shapes: 1, disease: 1, draw: 7.5 } : { shapes: 0.4, disease: 0.4, draw: 2 }; });
  const ledger = createLedger({ from: () => lift });
  k.c.setLedger(ledger);
  const h = k.c.hold('patient-glide');
  for (let i = 0; i < 10; i++) k.step();   // (under the splash: no lift yet, nothing counted)
  assert.equal(ledger.counted, 0);
  lift = k.t;
  for (let i = 0; i < 80; i++) k.step();
  h.release();
  assert.equal(ledger.counted, 80);
  const rows = ledger.rows(), by = new Map(rows.map((r) => [r.key, r]));
  assert.equal(by.get('camera: scene shapes')?.over, 1, 'one of the figure\'s systems over its 3 ms cap');
  assert.equal(by.get('camera: scene shapes')?.worst, 9);
  assert.deepEqual(by.get('camera: scene shapes')?.worstTags, ['patient-glide']);
  assert.ok(by.get('camera: scene shapes')!.worstTop.some(([key]) => key === 'camera: scene disease'), 'the worst frame names its other costs');
  assert.equal(by.get('camera')?.over, 1, 'the camera phase over its 4 ms cap');
  assert.equal(by.get('render: r3f')?.over, 1, 'the draw over its 6 ms cap');
  assert.ok(!by.has('camera: scene micro lobule 3d update'), 'a nested part is inside its owner, not held on its own');
  assert.equal(by.get('own work')?.over, 1, 'the 13 ms frame is over the 12 ms cap on the app\'s own work');
  assert.equal(ledger.overOwn, 1);
  const txt = ledgerLines({ counted: ledger.counted, overOwn: ledger.overOwn, rows });
  assert.match(txt.join('\n'), /budget ledger \(phone ms; 80 frames since the lift or Reset, 1 over the 12 ms cap/);
  assert.match(txt.join('\n'), /camera: scene shapes \(any one of the figure's systems, cap 3\): 1 frame over, worst 9\.0 ms at #\d+ · asked by patient-glide · spent on /);
  k.c.resetStats();
  assert.equal(ledger.counted, 0, 'Reset empties the ledger');
  assert.deepEqual(ledger.rows(), []);
});

test('the walk\'s ledger halves every cap (node runs about twice a phone), from the same table', () => {
  const l = createLedger({ speedup: 2 });
  l.frame(1, 0, 7, { engine: 0, tween: 0, camera: 2.5, render: 4, tags: 0 }, new Map([['camera: scene shapes', 1.6]]), ['x']);
  const keys = l.rows().map((r) => r.key).sort();
  assert.deepEqual(keys, ['camera', 'camera: scene shapes', 'own work'].sort());
  assert.equal(l.overOwn, 1, `7 ms of own work in node is over ${OWN_WORK.cap / 2}`);
  assert.equal(rowOf('camera: scene'), null, 'the scene as one system is the camera phase, not one of its systems');
});

test('every background step over the cap is counted and named by what the job was doing, and ?perf lists them by job', () => {
  let t = 0;
  const posts: (() => void)[] = [];
  const env: QuietEnv = {
    now: () => t, held: () => 0, onCalm: () => () => undefined,
    after: (fn) => { posts.push(fn); return 0; }, cancel: () => undefined, post: (fn) => posts.push(fn),
    input: { last: () => -1e9, down: () => false },
  };
  const q = createQuiet(env);
  const costs = [3, 22, 2, 11, 30], names = ['catheter TIPS', 'tamponade line', 'organ mask', 'catheter BRTO', 'tamponade line'];
  let i = 0, what = '';
  q.whenQuiet(() => { what = names[i]!; t += costs[i]!; i++; return i >= costs.length; }, { tag: 'prepare', budgetMs: 0, label: () => what });
  for (let g = 0; g < 100 && posts.length; g++) posts.shift()!();
  const st = q.stats()[0]!;
  assert.equal(st.overSteps, 3, `three steps over ${STEP_CAP_MS} ms`);
  assert.deepEqual(st.overBy, { 'tamponade line': 30, 'catheter BRTO': 11 });
  const txt = stepLines(q.stats()).join('\n');
  assert.match(txt, /prepare: 3 steps over · tamponade line 30\.0 ms, catheter BRTO 11\.0 ms/);
  assert.match(stepLines([]).join('\n'), /background steps over 8 ms: none/);
});

/** A WebGL2 stand-in: fences signal when the test says the chip is done; draws, framebuffers and programs are plain objects. */
function fakeGl() {
  const signals = new Set<object>();
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3, UNSIGNALED: 4, READ_FRAMEBUFFER: 5, FRAMEBUFFER: 6,
    fenceSync: () => ({}), deleteSync: () => undefined,
    getSyncParameter: (s: object) => (signals.has(s) ? 3 : 4),
    createFramebuffer: (): object => ({}), renderbufferStorageMultisample: (..._a: unknown[]): void => undefined, createTexture: (): object => ({}),
    linkProgram: (..._a: unknown[]): void => undefined, createVertexArray: (): object => ({}), useProgram: (..._a: unknown[]): void => undefined,
    bindFramebuffer: (..._a: unknown[]): void => undefined, drawElements: (..._a: unknown[]): void => undefined,
  };
  return { gl, signals };
}
const info = (): InfoLike => ({ render: { calls: 10, triangles: 100, lines: 0, points: 0 }, memory: { geometries: 1, textures: 1 }, programs: [], reset() { /* */ } });

test('the chip meter: a fence after each drawn frame, read without waiting; a slow frame says whether the chip had finished the frame before, and what it made', () => {
  const { gl, signals } = fakeGl();
  let now = 0;
  const timers: (() => void)[] = [];
  let lastFence: object | null = null;
  const made: object[] = [];
  const fenceSync = gl.fenceSync;
  gl.fenceSync = () => { lastFence = fenceSync(); made.push(lastFence); return lastFence; };
  const m = createGpuMeter(gl, { now: () => now, timer: (fn) => timers.push(fn), pageNow: () => now, from: () => 0 });
  let before: ReturnType<typeof m.begin>;
  setFrameHook({ begin: () => { before = m.begin(); }, end: () => ({ chipBefore: before, created: m.end() }) });
  try {
    // frame 1: makes a target with 4x room and draws one program into it the first time
    frameBegin(info());
    const fb = gl.createFramebuffer(), prog = {};
    gl.renderbufferStorageMultisample(0, 4, 0, 1320, 2682);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.useProgram(prog); gl.drawElements(); gl.drawElements();
    frameEnd({ ...info(), programs: [{ program: prog, name: 'micro toon' }] });
    assert.deepEqual(slowFrameStats()!.created?.names, ['micro toon'], 'a first draw is named from three\'s own program list');
    const f1 = lastFence!;
    // the chip takes 9 ms: the polls before then see it unsignalled, the one after sees it signalled
    now += 4; timers.shift()?.();
    now += 4; timers.shift()?.();
    for (const f of made) signals.add(f);   // (the frame's start fence and its end fence)
    void f1;
    now += 2; timers.shift()?.();
    assert.equal(timers.length, 0, 'polling stops once every fence is read');
    // frame 2: the same draw again (no first draw); the chip is slow with it, and frame 3 begins before it is done
    now += 6;
    frameBegin(info());
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.useProgram(prog); gl.drawElements();
    frameEnd(info());
    const r2 = slowFrameStats()!;
    assert.deepEqual(r2.chipBefore, { done: true, ms: 10 }, 'the chip finished frame 1 in about 10 ms (to the poll)');
    assert.equal(r2.created?.firstDraws, 0);
    assert.equal(r2.createdBefore?.firstDraws, 1, 'the frame before made one first draw');
    assert.deepEqual(r2.createdBefore?.rooms, ['1320 x 2682 (4 samples)']);
    now += 120;
    frameBegin(info());
    frameEnd(info());
    const r3 = slowFrameStats()!;
    assert.equal(r3.chipBefore?.done, false, 'frame 2 was still on the chip when frame 3 began');
    assert.equal(r3.chipBefore?.ms, 120);
    const txt = perfReport({ framesDrawn: 3, windowFrames: 3, p50: 1, p95: 1, max: 1, awake: false, holds: [],
      slow: [{ frame: 3, at: now, ms: 2, gap: 120, phases: { engine: 0, tween: 0, camera: 0, render: 2, tags: 0 }, tags: ['orbit'], bound: 'gpu/compositor', gl: r3 }] },
    { ua: 'x', dpr: 3, size: '440×956', look: 'black', hash: 'h', chip: m.stats() });
    assert.match(txt, /#3 .*the frame before was still on the chip 120\.0 ms after it was sent/);
    assert.match(createdWords(r2.createdBefore), /1 first draw \(micro toon\)/, 'and a slow frame\'s line says which');
    assert.match(txt, /the chip, timed by a fence after each drawn frame \(read every 2 ms\): 1 frames, median 10\.0 ms/);
    assert.match(txt, /made on the chip inside drawn frames since the lift or Reset: 1 framebuffer, room 1320 x 2682 \(4 samples\), 1 first draw/);
    // a fence that never signals is dropped after NEVER_MS and counted
    now += NEVER_MS + 1; while (timers.length) timers.shift()!();
    assert.ok(m.stats().never >= 1);
  } finally { setFrameHook(null); }
});

test('with no fence (WebGL1) the meter still counts what frames make and says the chip is not timed', () => {
  const { gl } = fakeGl();
  const gl1 = { ...gl, fenceSync: undefined };
  const m = createGpuMeter(gl1, { now: () => 0, timer: () => undefined, pageNow: () => 0, from: () => 0 });
  m.begin(); gl1.createFramebuffer(); m.end();
  assert.match(chipLines(m.stats()).join('\n'), /no fence on this context.*\nmade on the chip inside drawn frames since the lift or Reset: 1 framebuffer/);
});

test('the calibration kernel is fixed work and its line names the device\'s factor against node', () => {
  assert.equal(kernel(), kernel(), 'the same answer every run');
  assert.match(calibrationLine(null), /has not run yet/);
  assert.match(calibrationLine(1.76), /takes 1\.76 ms here, 0\.88 in node: node's ms times 2\.0 is this device's/);
});

test('a report opened or copied reads the processor at that moment, whether or not the quiet background had a turn', async () => {
  const { calibrateNow, calibrationHistory, calibrationMs } = await import('../src/clock/calibrate.ts');
  let t = 0;
  const before = calibrationHistory().length;
  assert.equal(calibrateNow(() => (t += 4)), calibrationMs());
  assert.equal(calibrationHistory().length, before + 1);
  assert.ok(calibrationMs()! > 0 && calibrationMs()! <= 8, `time over runs: ${calibrationMs()}`);
});

test('the chip meter splits a frame by pass: the wait before its first command, each pass, and the end; plain frames carry two fences and give the whole', () => {
  const { gl, signals } = fakeGl();
  let now = 0;
  const timers: (() => void)[] = [];
  const made: object[] = [];
  gl.fenceSync = () => { const f = {}; made.push(f); return f; };
  const m = createGpuMeter(gl, { now: () => now, timer: (fn) => timers.push(fn), pageNow: () => now, from: () => 0 });
  // reads the chip's progress: at each step the fences made so far up to `upTo` are signalled, then one poll runs
  const tick = (upTo: number, dt: number): void => { now += dt; for (let i = 0; i < upTo; i++) signals.add(made[i]!); timers.shift()?.(); };
  // frame A (marked): the chip reaches it after 10 ms, then veil map 2, organs 5, vessels 4, the rest 3
  m.begin(); now += 1; m.mark('organ veil map'); now += 1; m.mark('organs pass'); now += 1; m.mark('vessels pass'); now += 1; m.end();
  assert.equal(made.length, 5, 'start, three marks, end');
  tick(1, 10); tick(2, 2); tick(3, 5); tick(4, 4); tick(5, 3);
  while (timers.length) timers.shift()!();
  // frame B (plain): two fences only, a whole frame of 20 ms
  made.length = 0;
  now += 100; m.begin(); now += 3; m.mark('organ veil map'); m.end();
  assert.equal(made.length, 2, 'a plain frame carries its start and its end and nothing between: marks are ignored');
  tick(2, 17);
  while (timers.length) timers.shift()!();
  const s = m.stats();
  assert.deepEqual(s.split.map((p) => p.name), ["before this frame's draws", 'organ veil map', 'organs pass', 'vessels pass', 'glow, blur and resolve']);
  // (the first part runs from the frame's start, 4 ms of the page's own time and 10 ms more before the chip reached it)
  assert.deepEqual(s.split.map((p) => p.median), [14, 2, 5, 4, 3]);
  assert.equal(s.whole.plain.n, 1); assert.equal(s.whole.marked.n, 1); assert.equal(s.whole.marked.median, 28);
  assert.equal(s.whole.plain.median, 20, 'a plain frame: from its start to the end fence seen signalled');
  assert.equal(s.fences, 2, 'the old whole-frame fence count is one per frame, as before');
  const txt = chipLines(s).join('\n');
  assert.match(txt, /the chip's whole frame from its first command to its last, median \/ p95 ms: 1 plain frames 20\.0 \/ 20\.0, 1 marked frames/);
  assert.match(txt, /by part of the marked frames, median \/ p95 ms: before this frame's draws .* · organ veil map 2\.0 \/ 2\.0 · organs pass 5\.0 \/ 5\.0 · vessels pass 4\.0 \/ 4\.0 · glow, blur and resolve 3\.0 \/ 3\.0/);
  m.reset();
  assert.equal(m.stats().split.length, 0);
});

test('a browser that signals a frame\'s fences together is told in the readout: the first part holds the whole frame and the others read 0', () => {
  const { gl, signals } = fakeGl();
  let now = 0;
  const timers: (() => void)[] = [];
  const made: object[] = [];
  gl.fenceSync = () => { const f = {}; made.push(f); return f; };
  const m = createGpuMeter(gl, { now: () => now, timer: (fn) => timers.push(fn), pageNow: () => now, from: () => 0 });
  for (let i = 0; i < 6; i++) {
    made.length = 0;
    m.begin(); now += 1; m.mark('organs pass'); now += 1; m.mark('vessels pass'); now += 1; m.end();
    now += 70; for (const f of made) signals.add(f);   // (all five fences are seen signalled in one poll, 70 ms on)
    timers.shift()?.();
    while (timers.length) timers.shift()!();
    now += 10;
  }
  const s = m.stats();
  assert.ok(s.together.of >= 2 && s.together.n === s.together.of, `every marked frame was read in one poll (${s.together.n} of ${s.together.of})`);
  assert.deepEqual(s.split.map((p) => p.median).slice(1), [0, 0, 0], 'the parts after the first read 0');
  assert.match(chipLines(s).join('\n'), /marked frames whose fences all read signalled in one poll: \d+ of \d+ \(this browser signals a frame's fences together/);
  m.reset();
  assert.deepEqual(m.stats().together, { n: 0, of: 0 });
});

// The median that mixed two kinds of frame (19 Dec review B-7): a phone's ambient frames (paced by the clock at 15 a second) and its slow motion frames shared one figure.
function mixedRun() {
  let t = 0, cb: ((n: number) => void) | null = null, cost = 4;
  const c = createClock({ raf: (f) => { cb = f; return 1; }, cancel: () => undefined, now: () => t });
  c.setAmbientFps(15);
  c.on('render', () => { t += cost; c.invalidate('flow', { ambient: true }); }, 0, { name: 'fake' });
  const display = (seconds: number) => { for (const end = t + seconds * 1000; t < end;) { t += 1000 / 60; cb?.(t); } };
  const h0 = c.hold('start'); display(0.2); h0.release();
  display(8); cost = 30;                       // eight seconds of flow marks, then a camera move of slow frames
  const h = c.hold('camera'); display(2); h.release();
  return c.stats();
}
test('?perf splits the frames the clock paces itself from the ones at the display\'s rate, so neither median hides the other', () => {
  const s = mixedRun(), sp = s.split;
  assert.ok(sp.idle.n > 100 && sp.moving.n > 20, `both kinds seen: ${sp.idle.n} idle, ${sp.moving.n} moving`);
  assert.ok(sp.idle.fps! > 13 && sp.idle.fps! < 17, `idle frames run at the ambient 15 a second: ${sp.idle.fps}`);
  assert.ok(sp.moving.fps! < 25 && sp.moving.fps! > 15, `moving frames at their own, slower rate: ${sp.moving.fps}`);
  assert.ok(sp.moving.p50 >= 30 && sp.idle.p50 <= 4.5, `work medians apart: moving ${sp.moving.p50}, idle ${sp.idle.p50}`);
  assert.ok(s.p50 < sp.moving.p50, 'the one old median sat between the two and described neither');
  const txt = perfReport(s, { ua: 'x', dpr: 3, size: '440×956', look: 'light', hash: 'h' });
  assert.match(txt, /moving frames \(.*\): \d+ frames, work median 30\.0 ms, .*fps \(frame to frame median/);
  assert.match(txt, /idle frames \(only flow marks.*\): \d+ frames, work median 4\.0 ms, .* 1[45]\.\d fps .*set to 15 a second/);
});
test('the split counts no gap the clock did not choose: not across a switch of kind, not the first frame after waking', () => {
  const rows = (kinds: number[]) => ({ w: Float32Array.from(kinds.map(() => 1)), g: Float32Array.from(kinds.map(() => 50)), k: Uint8Array.from(kinds) });
  const { w, g, k } = rows([1, 1, 1, 0, 0, 1, 1, 1, 1, 1]);
  g[0] = 0;
  const sp = splitFrames(w, g, k, 0, 10);
  assert.equal(sp.idle.n, 8); assert.equal(sp.moving.n, 2);
  assert.equal(sp.idle.gaps, 6, 'idle gaps: frames 1 and 2, and 6 to 9 (frame 0 woke, frame 5 follows a moving frame)');
  assert.equal(sp.moving.gaps, 1); assert.equal(sp.moving.fps, null, 'under 4 gaps gives no rate');
  assert.equal(splitFrames(w, g, k, 0, 0).idle.n, 0);
  const by = rows([0, 4, 0, 4, 0, 0]); by.g.set([0, 17, 50, 17, 50, 17]);
  assert.deepEqual(splitFrames(by.w, by.g, by.k, 0, 6).moving.after, { figure: { n: 3, p50: 17 }, cards: { n: 2, p50: 50 } }, 'each gap is the frame before it\'s');
});

test('a pause the clock chose is not a slow frame: full asks 20 times a second between flow marks do not read as a 20 fps phone (his report at 450fdad6)', () => {
  let t = 0, cb: ((n: number) => void) | null = null, ask = false;
  const c = createClock({ raf: (f) => { cb = f; return 1; }, cancel: () => undefined, now: () => t }), paces: number[] = [];
  c.setAmbientFps(15);
  c.on('render', (f) => { paces.push(f.pace); t += 6; c.invalidate('flow', { ambient: true }); }, 0, { name: 'fake' });
  const tick = () => { t += 1000 / 60 - (t % (1000 / 60)); if (ask) { c.invalidate('reading'); ask = false; } cb?.(t); };
  const h0 = c.hold('start'); for (let i = 0; i < 12; i++) tick(); h0.release();
  c.resetStats(); paces.length = 0;
  for (let i = 1; i <= 240; i++) { ask = i % 3 === 0; tick(); }
  const waited = c.stats().split.moving;
  assert.ok(waited.n > 60, `the asked frames are moving ones: ${waited.n}`);
  assert.equal(waited.gaps, 0, 'every one came after ticks the clock let go');
  assert.equal(waited.paused, waited.n);
  assert.match(perfReport(c.stats(), { ua: 'x', dpr: 3, size: '440×956', look: 'light', hash: 'h' }), /moving frames .*; \d+ more came after a pause the clock chose/);
  assert.ok(paces.every((p) => p > 0), 'and the upload pacing is told the wait was chosen');
  const h = c.hold('camera'); for (let i = 0; i < 60; i++) tick(); h.release();
  const held = c.stats().split.moving;
  assert.ok(held.gaps > 50 && held.fps! > 55, `a held move still reads its true rate: ${held.fps}`);
});

test('?perf says when in a session the figure slowed: its frames\' waits by ten seconds, pauses the clock chose left out', () => {
  let t = 0, cb: ((n: number) => void) | null = null, cost = 4;
  const c = createClock({ raf: (f) => { cb = f; return 1; }, cancel: () => undefined, now: () => t });
  c.on('render', () => { t += cost; }, 0, { name: 'fake' });
  const h = c.hold('orbit'), step = (ms: number, until: number) => { while (t < until) { t += ms - cost; cb?.(t); } };
  step(1000 / 60, 20_000); step(70, 40_000); h.release();
  const rows = c.stats().drift!;
  assert.deepEqual(rows.map((r) => r.fromS), [0, 10, 20, 30, 40].slice(0, rows.length));
  assert.ok(Math.abs(rows[1]!.ms - 1000 / 60) < 1 && Math.abs(rows[3]!.ms - 70) < 1, `fast, then slow: ${rows.map((r) => r.ms.toFixed(0))}`);
  assert.match(perfReport(c.stats(), { ua: 'x', dpr: 3, size: '440×956', look: 'black', hash: 'h' }), /figure frames through the session .*10 s 16\.7 \(\d+\)/);
  c.resetStats();
  assert.equal(c.stats().drift!.length, 0);
});

test('the Bench turns the figure past the coarse organs\' tilt, and times each step over a whole cycle of the chip meter', async () => {
  const { swayAt, MEASURE_MS, STEPS } = await import('../src/ui/perf/bench.ts');
  const { TILT_MAX, HYST } = await import('../src/scene/organs/lod.ts');
  const { CYCLE_MS } = await import('../src/clock/gpu-meter.ts');
  for (let i = 0; i <= 100; i++) assert.ok(swayAt(i / 10) > TILT_MAX * (1 + HYST) && swayAt(i / 10) < 25 * Math.PI / 180, `${i / 10} s`);
  assert.ok(Math.abs(swayAt(0) - swayAt(0.5)) > 0.01, 'it moves');
  assert.ok(MEASURE_MS >= CYCLE_MS);
  // (a warm-up first, then each thing taken off between two runs as set; smoothing twice, and once only a new surface)
  assert.deepEqual(STEPS.map((x) => (x.settle ? 'w' : x.patch || x.unsampled || x.lod || x.fresh ? 'x' : 'a')).join(''), 'waxaxaxaxaxa');
});

test('the Bench reads each step\'s average rate with the chip and triangles, and judges a step against the runs as set on both sides', async () => {
  const { readStep, verdicts } = await import('../src/ui/perf/bench.ts');
  const t = 'renderer, last frame: 158 draw calls · 1212640 triangles · 0 lines\n'
    + 'the chip, timed by a fence after each drawn frame (read every 2 ms): 74 frames, median 35.0 ms, p95 57.0, worst 85.0; 0 never signalled';
  assert.equal(readStep(t, 22.24), '22.2 fps on average, chip 35.0 ms, 1212640 triangles');
  assert.equal(readStep(t, 22.24, '880x1788 4 samples'), '22.2 fps on average, chip 35.0 ms, 1212640 triangles, 880x1788 4 samples');
  assert.equal(readStep('', 0), '0.0 fps on average, chip not read');
  // (a phone slowing all the way through: 30 with no smoothing against 22 and 18 as set)
  const v = verdicts([40, 22, 30, 18, 60, 58, 58, 57]);
  assert.match(v[0]!, /edge smoothing[^:]*: \+50% frames a second$/);
  assert.match(v[1]!, /new drawing surface[^:]*: \+58% or more frames a second \(its speed moved a lot/);
  assert.match(v[2]!, /full speed around it/);
  assert.deepEqual(verdicts([40, 22]), [], 'nothing judged until the run after it is in');
});

test('the Bench says which step it is on and how long is left, so a copy is not taken part way', async () => {
  const { stepLine, benchStatus, benchRunning, BENCH_MS, WARM_MS, SETTLE_MS, MEASURE_MS, STEPS } = await import('../src/ui/perf/bench.ts');
  assert.equal(BENCH_MS, WARM_MS + MEASURE_MS + (STEPS.length - 1) * (SETTLE_MS + MEASURE_MS));
  assert.equal(stepLine(0, BENCH_MS), 'step 1 of 12, warming up, 2:42 left');
  assert.equal(stepLine(2, 69_100), 'step 3 of 12, no edge smoothing, 1:10 left');
  assert.equal(stepLine(11, -500), 'step 12 of 12, as set, 0:01 left');
  assert.equal(benchRunning(), false);
  assert.equal(benchStatus(), '', 'nothing before the first run');
});

test('a warm phone and a heavy view read apart: chip time by view, first minute against latest, the load, and the calibration again through the session (his reports, 22 Dec)', () => {
  const { gl, signals } = fakeGl();
  let now = 0, view = 'body';
  const timers: (() => void)[] = [], made: object[] = [];
  const fenceSync = gl.fenceSync;
  gl.fenceSync = () => { const s = fenceSync(); made.push(s); return s; };
  const m = createGpuMeter(gl, { now: () => now, timer: (fn) => timers.push(fn), pageNow: () => now, from: () => 0, view: () => view });
  const frame = (at: number, chipMs: number): void => {
    now = at; m.begin(); m.end();
    now = at + chipMs; for (const f of made) signals.add(f);
    while (timers.length) timers.shift()!();
  };
  for (let i = 0; i < 10; i++) frame(i * 100, 10);
  view = 'lobule'; for (let i = 0; i < 10; i++) frame(2000 + i * 100, 30);
  view = 'body'; for (let i = 0; i < 10; i++) frame(200_000 + i * 100, 60);
  const s = m.stats();
  assert.deepEqual(s.views, [{ view: 'body', frames: 20, first: 10, latest: 60 }, { view: 'lobule', frames: 10, first: 30, latest: 30 }]);
  assert.ok(Math.abs(s.load!.busy - 0.01) < 0.002, `600 ms of chip in the last 60 s (${s.load!.busy})`);
  const txt = chipLines(s).join('\n');
  assert.match(txt, /chip time by view[^\n]*body 10\.0 → 60\.0 \(20 frames\) · lobule 30\.0 → 30\.0 \(10 frames\)/);
  assert.match(txt, /over the last minute: [\d.]+ frames a second drawn, the chip busy with them 1% of the time/);
  m.reset();
  assert.deepEqual(m.stats().views, []);
  assert.equal(historyLine([[6, 0.28]]), '', 'one reading says nothing about warming');
  assert.match(historyLine([[6, 0.28], [186, 0.39]]), /calibration through the session \(ms at seconds\): 0\.28 at 6, 0\.39 at 186 /);
});

test('the meter rests without a fence and sets the two side by side, with what its own calls took (looking may slow the page it measures, 22 Dec)', () => {
  const { gl } = fakeGl();
  let now = 0, fences = 0, paced = false;
  gl.fenceSync = () => { fences++; now += 3; return {}; };   // (a round trip: 3 ms)
  const m = createGpuMeter(gl, { now: () => now, timer: () => undefined, pageNow: () => now, from: () => 0, paced: () => paced });
  const frame = (looks: boolean, gap: number) => { now += gap; m.begin(looks); m.end(); };
  for (let i = 0; i < 6; i++) frame(true, 60);
  const made = fences;
  for (let i = 0; i < 6; i++) frame(false, 17);
  assert.equal(fences, made, 'resting: no fence');
  paced = true; frame(false, 66); frame(false, 66); paced = false;
  const s = m.stats().self!;
  assert.deepEqual(s.off, { n: 5, median: 17 }, 'a paced gap is the clock\'s own, not the meter\'s');
  assert.equal(s.on.n, 5);
  assert.ok(s.on.median > 60 && s.calls >= 6, `${s.on.median} ${s.calls}`);
  assert.match(chipLines(m.stats()).join('\n'), /does the meter slow the page\?.*while it rests 17/);
});

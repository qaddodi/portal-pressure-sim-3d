// The audit's renderer and stall instruments (code review 21 Nov, #4 #5 #6 #9 #10): pure, so Node reads them in a second.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boundBy, readStats, frameBegin, frameEnd, renderStats, memoryClimb, slowFrameStats, watchUploads, type InfoLike } from '../src/clock/render-stats.ts';
import { createClock } from '../src/clock/frame.ts';
import { fadeEpisodes, fadeFindings, stallWindows } from '../src/ui/debug/audit/judge.ts';
import { judgeStep, runAudit, type Reads, type Step } from '../src/ui/debug/audit/run.ts';
import { renderText, groupFindings, lags, transitionOf, type Bundle, type RowGpu } from '../src/ui/debug/audit/report.ts';
import { estimateSteps, pace, combine, growCaptureTotal } from '../src/ui/debug/audit/progress.ts';
import { addressFor, childSrc, SPEEDS } from '../src/ui/debug/audit/outer.ts';
import { describeEl } from '../src/ui/debug/audit/scan.ts';
import { speedOf, sampleRealMs, scaledDelay, speedAnimations, MAX_SPEED } from '../src/ui/debug/audit/speed.ts';
import { perfReport } from '../src/ui/perf/report.ts';
import type { Sample } from '../src/ui/debug/watch/motion-rules.ts';

const info = (): InfoLike & { resets: number } => ({ render: { calls: 120, triangles: 90000, lines: 4, points: 0 }, memory: { geometries: 55, textures: 9 }, programs: [1, 2, 3], autoReset: true, resets: 0, reset() { this.resets++; this.render.calls = 0; } });
const gpu = (over: Partial<RowGpu> = {}): RowGpu => ({ calls: 100, triangles: 5e5, programs: 30, geometries: 80, textures: 12, skinRebuilds: 0, boundCpu: 0, boundGpu: 0, slow: [], ...over });
const card = (alphas: number[]): Sample[] => alphas.map((a, i) => ({ t: i * 33, K: [['teach', 16, 100, 300, 200, a]], W: [1], L: [], c: null }));

test('gl.info: read per whole frame (autoReset off, reset by hand), never the last draw call only', () => {
  const i = info(); frameBegin(i);
  assert.equal(i.autoReset, false); assert.equal(i.resets, 1);
  i.render.calls = 77; frameEnd(i);
  assert.deepEqual(renderStats(), { calls: 77, triangles: 90000, lines: 4, points: 0, programs: 3, geometries: 55, textures: 9, newTextures: 0 });
  assert.equal(readStats({ ...i, programs: null }).programs, 0);
});

test('bound by: a long wait outside the frames is the GPU or compositor; long work is the scripts; a quiet frame is neither', () => {
  // (the second number is the wait no frame's work filled: the gap less the frame before's work and the clock's own cadence)
  assert.equal(boundBy(3, 40), 'gpu/compositor'); assert.equal(boundBy(25, 1), 'cpu'); assert.equal(boundBy(12, 4), null); assert.equal(boundBy(2, 16), null);
  // iPhone ?perf at 6572469e, 6 Dec, frame #3058: 10 ms of work after a 579 ms gap read "waited on cpu"; the gap was the GPU's copy of a picture the frame before had sent
  assert.equal(boundBy(10, 569), 'gpu/compositor');
  // both long: the longer one names it
  assert.equal(boundBy(60, 30), 'cpu'); assert.equal(boundBy(30, 60), 'gpu/compositor');
});

test('a slow frame names what the drawn frame BEFORE it sent to the GPU (the copy is that gap), and nothing when it sent nothing', () => {
  const i = info();
  frameBegin(i); frameEnd(i);
  assert.equal(slowFrameStats()?.sentBefore, undefined, 'nothing was sent');
  const cx: Record<string, (...a: unknown[]) => unknown> = { texImage2D: () => undefined, texSubImage2D: () => undefined, texStorage2D: () => undefined, bufferData: () => undefined, linkProgram: () => undefined };
  watchUploads(cx);
  frameBegin(i); cx.texImage2D!(0x0de1, 0, 0x1908, 0x1908, 0x1401, { width: 2560, height: 2560, constructor: { name: 'ImageBitmap' } }); frameEnd(i);
  frameBegin(i); frameEnd(i);
  assert.deepEqual(slowFrameStats()?.sentBefore, ['2560 x 2560 bitmap'], 'the frame after the one that sent names it');
  const slow = [{ frame: 9, at: 0, ms: 10, gap: 579, phases: { engine: 0, tween: 0, camera: 4, render: 2, tags: 0 }, tags: ['scene'], bound: 'gpu/compositor' as const, gl: slowFrameStats() }];
  const txt = perfReport({ framesDrawn: 10, windowFrames: 10, p50: 1, p95: 2, max: 4, slow, awake: false, holds: [] }, { ua: 'x', dpr: 2, size: '1x1', look: 'light', hash: 'h' });
  assert.ok(txt.includes('the frame before sent: 2560 x 2560 bitmap'), 'and ?perf prints it');
  frameBegin(i); frameEnd(i);
  assert.equal(slowFrameStats()?.sentBefore, undefined, 'one frame later it is gone');
});

test('the clock tags each slow frame with what it waited on, counts the two, and asks the probe for the renderer numbers', () => {
  let t = 0, cb: ((n: number) => void) | null = null;
  const c = createClock({ raf: (f) => { cb = f; return 1; }, cancel: () => undefined, now: () => t });
  c.setProbe(() => ({ calls: 9 }));
  const h = c.hold('x');
  t = 100; cb!(t);                    // first frame
  t = 160; cb!(t);                    // 60 ms gap, work 0: gpu/compositor
  const s = c.stats();
  assert.equal(s.boundGpu, 1); assert.equal(s.boundCpu, 0);
  assert.equal(s.slow[0]!.bound, 'gpu/compositor'); assert.deepEqual(s.slow[0]!.gl, { calls: 9 });
  c.resetStats(); assert.equal(c.stats().boundGpu, 0); h.release();
});

test('?perf shows the renderer line, the skin rebuilds and what slow frames waited on', () => {
  const slow = [{ frame: 3, at: 1, ms: 4, gap: 60, phases: { engine: 0, tween: 0, camera: 0, render: 4, tags: 0 }, tags: ['patient-glide'], bound: 'gpu/compositor' as const, gl: { calls: 50, triangles: 1000 } }];
  const txt = perfReport({ framesDrawn: 10, windowFrames: 10, p50: 1, p95: 2, max: 4, slow, awake: false, holds: [], boundCpu: 0, boundGpu: 1 }, { ua: 'x', dpr: 2, size: '1x1', look: 'light', hash: 'h', gl: readStats(info()), skin: { rebuilds: 3, worstMs: 12 } });
  assert.match(txt, /renderer, last frame: 120 draw calls · 90000 triangles/); assert.match(txt, /junction skins: 3 rebuilds/);
  assert.match(txt, /GPU or compositor 1/); assert.match(txt, /waited on gpu\/compositor · 50 calls/);
});

test('leak check: counts that climb past the baseline are a finding, steady counts are not, short runs say nothing', () => {
  const steady = Array.from({ length: 20 }, () => ({ geometries: 80, textures: 12 }));
  assert.equal(memoryClimb(steady), null);
  const leak = steady.map((r, i) => ({ geometries: 80 + i * 5, textures: 12 }));
  assert.ok(memoryClimb(leak)!.geometries > 30);
  assert.equal(memoryClimb(steady.slice(0, 3)), null);
  // views built the first time they are shown stay built: a step up that does not go on climbing is not a leak (the iPhone run: 126 geometries at step 27, 189 at step 165, 255 at the end)
  const lazy = Array.from({ length: 100 }, (_, i) => ({ geometries: 60 + (i > 5 ? 60 : 0) + (i > 40 ? 60 : 0) + (i > 70 ? 8 : 0), textures: 12 }));
  assert.equal(memoryClimb(lazy), null);
  const flags = async () => {
    const steps: Step[] = Array.from({ length: 8 }, (_, i) => ({ group: 'g', id: `s${i}`, label: `s${i}`, run: () => undefined }));
    let n = 0;
    const d = await runAudit(steps, { size: { id: 't', w: 1, h: 1, dpr: 1 }, mark: () => 0, settle: async () => ({ settled: true, ms: 0 }), now: () => 0, quietMs: 0, read: () => ({ samples: [], gaps: [], work: { p95: 0, max: 0 }, layout: null, problems: [], console: [], hidden: false, gpu: gpu({ geometries: 80 + 20 * n++ }) }) });
    return d.rows[7]!.flags.map((f) => f.kind);
  };
  return flags().then((k) => assert.ok(k.includes('gpu-memory-climb')));
});

test('fade under stall (#9): a snap with a stall at the same time is a warning that names the stall, not a missing ease', () => {
  const snap = fadeEpisodes(card([0, 0, 1, 1]));
  assert.equal(fadeFindings(snap)[0]!.kind, 'fade-instant');   // (no stall: still a failure)
  const st = stallWindows(card([0, 0, 1, 1]), [{ t: 90, ms: 120 }]);
  const f = fadeFindings(snap, st);
  assert.equal(f[0]!.kind, 'fade-under-stall'); assert.equal(f[0]!.sev, 'warn'); assert.match(f[0]!.what, /stalled 120 ms/);
  const far = stallWindows(card([0, 0, 1, 1]), [{ t: 5000, ms: 120 }]);
  assert.equal(fadeFindings(snap, far)[0]!.kind, 'fade-instant');   // (a stall elsewhere does not excuse it)
  const holes: Sample[] = [{ t: 0, K: [['teach', 0, 0, 9, 9, 0]], W: [1], L: [], c: null }, { t: 20, K: [['teach', 0, 0, 9, 9, 1]], W: [1], L: [], c: null }, { t: 300, K: [['teach', 0, 0, 9, 9, 1]], W: [1], L: [], c: null }];
  assert.equal(stallWindows(holes).length, 1);   // (a hole in the sampler's own rows is a stall too)
});

test('judgeStep: a slow step names its slowest frame; GPU-bound slow frames at low fps raise gpu-bound', () => {
  const reads: Reads = { samples: card([1, 1]), gaps: Array.from({ length: 20 }, () => 60), work: { p95: 3, max: 4 }, layout: null, problems: [], console: [], hidden: false,
    gpu: gpu({ boundGpu: 12, boundCpu: 1, slow: [{ ms: 3, gap: 90, bound: 'gpu/compositor', tags: ['card-in', 'camera'] }] }) };
  const row = judgeStep({ group: 'Talk', id: 'x', label: 'x', run: () => undefined }, 'x', reads, 500, true);
  assert.ok(row.flags.some((f) => f.kind === 'gpu-bound'));
  assert.match(row.flags.find((f) => f.kind === 'stall')!.where, /waited on gpu\/compositor, asked by card-in\/camera/);
  assert.equal(row.gpu!.boundGpu, 12);
});

test('report: GPU-bound section, renderer line and per-step gl column; a speed run drops the frame-based findings and says so', () => {
  const reads: Reads = { samples: card([1, 1]), gaps: Array.from({ length: 20 }, () => 60), work: { p95: 3, max: 4 }, layout: null, problems: [], console: [], hidden: false, gpu: gpu({ boundGpu: 12, boundCpu: 1 }) };
  const row = judgeStep({ group: 'Talk', id: 'x', label: 'outline (opening the talk)', run: () => undefined }, 'outline (opening the talk)', reads, 500, true);
  const b: Bundle = { build: 'b', device: 'd', at: 'now', depth: 'quick', framed: false, parts: [{ size: { id: 'iphone', w: 390, h: 844, dpr: 3 }, ms: 1000, depth: 'quick', stopped: false, rows: [row], console: [], notes: [] }], failed: [] };
  const t = renderText(b);
  assert.match(t, /WAITED ON THE GPU OR THE COMPOSITOR/); assert.match(t, /gpu\/compositor 12, cpu 1/); assert.match(t, /TALK OPENS/); assert.match(t, /noglass=1/);
  assert.match(t, /iphone RENDERER/); assert.match(t, /gl 100 calls 500000 tris/);
  assert.ok(groupFindings(b).some((g) => g.kind === 'gpu-bound'));
  const fast = { ...b, speed: 4 };
  assert.ok(!groupFindings(fast).some((g) => ['gpu-bound', 'low-fps'].includes(g.kind)));
  assert.ok(groupFindings(fast).some((g) => g.kind === 'stall'));   // (a real-time frame gap is valid at any speed)
  assert.match(renderText(fast), /SPEED RUN x4/);
});

test('speed (#10): parsed and capped; CSS animations are sped up once', () => {
  assert.equal(speedOf(null), 1); assert.equal(speedOf('abc'), 1); assert.equal(speedOf('0.5'), 1); assert.equal(speedOf('4'), 4); assert.equal(speedOf('50'), MAX_SPEED); assert.equal(speedOf('10'), 10);
  const anims = [{ playbackRate: 1, calls: 0, updatePlaybackRate(r: number) { this.playbackRate = r; this.calls++; } }, { playbackRate: 4, calls: 0, updatePlaybackRate() { this.calls++; } }];
  speedAnimations({ getAnimations: () => anims }, 4); speedAnimations({ getAnimations: () => anims }, 4);
  assert.deepEqual(anims.map((x) => x.calls), [1, 0]);
});

test('speed 10: the sampler never ticks faster than 8 ms, and above 4x the frame-limited findings are dropped and named', () => {
  assert.equal(sampleRealMs(33, 1), 33); assert.equal(sampleRealMs(33, 2), 16.5); assert.equal(sampleRealMs(33, 10), 50); assert.equal(sampleRealMs(33, 20), 50);   // (never a layout read every few ms: that starved the page at 20x)
  assert.equal(scaledDelay(950, 10), 95); assert.equal(scaledDelay(50, 20), 16); assert.equal(scaledDelay(8, 20), 8); assert.equal(scaledDelay(0, 20), 0);   // (a short poll never becomes a hot loop)
  const row = judgeStep({ group: 'g', id: 'x', label: 'x', run: () => undefined }, 'x', { samples: card([0, 0, 1, 1]), gaps: [], work: { p95: 0, max: 0 }, layout: null, problems: [], console: [], hidden: false }, 100, true);
  const b = (speed: number): Bundle => ({ build: 'b', device: 'd', at: 'n', depth: 'quick', framed: false, speed, parts: [{ size: { id: 'iphone', w: 1, h: 1, dpr: 1 }, ms: 1, depth: 'quick', stopped: false, rows: [row], console: [], notes: [] }], failed: [] });
  assert.ok(groupFindings(b(2)).some((x) => x.kind === 'fade-instant'));
  assert.ok(!groupFindings(b(10)).some((x) => x.kind === 'fade-instant'));
  assert.match(renderText(b(10)), /ABOVE 2x/); assert.doesNotMatch(renderText(b(2)), /ABOVE 2x/);
});

test('LAGS: steps under 30 fps or with a gap over 100 ms, worst first, with the talk, stop and the transition; at the top of the report', () => {
  const mk = (label: string, group: string, fps: number, worst: number, gaps = 15): ReturnType<typeof judgeStep> => judgeStep({ group, id: label, label, run: () => undefined }, label, { samples: card([1, 1]), gaps: Array.from({ length: gaps }, (_, i) => (i === 0 ? worst : 1000 / fps)), work: { p95: 3, max: 4 }, layout: null, problems: [], console: [], hidden: false, gpu: gpu({ slow: [{ ms: 5, gap: worst, bound: 'gpu/compositor', tags: ['card-in'] }] }) }, 100, true);
  const rows = [mk('stop 6 of 20', 'HVPG', 60, 20), mk('stop 7 of 20', 'HVPG', 16, 135), mk('leave the talk', 'HVPG', 55, 160), mk('stop 8 of 20', 'HVPG', 59, 18)];
  const b: Bundle = { build: 'b', device: 'd', at: 'n', depth: 'full', framed: false, parts: [{ size: { id: 'iphone', w: 1, h: 1, dpr: 1 }, ms: 1, depth: 'full', stopped: false, rows, console: [], notes: [] }], failed: [] };
  const l = lags(b);
  assert.equal(l.length, 2); assert.match(l[0]!.where, /stop 7 of 20/); assert.match(l[0]!.transition, /from stop 6 to stop 7/); assert.match(l[0]!.cause, /gpu\/compositor/);   // (16 fps with a 135 ms gap outranks a lone 160 ms gap at 55 fps)
  assert.match(l[1]!.where, /leave the talk/); assert.match(l[1]!.transition, /LEAVING/);
  assert.equal(transitionOf(rows, 0), 'ENTERING stop 6');
  const t = renderText(b); assert.ok(t.indexOf('LAGS') < t.indexOf('FAILING') || !t.includes('FAILING')); assert.ok(t.indexOf('LAGS') < t.indexOf('FINDINGS BY KIND') || !t.includes('FINDINGS BY KIND'));
  assert.match(renderText({ ...b, parallel: true }), /LAGS[^\n]*\nnot available/);
});

test('zero stalls: any frame gap over 50 ms fails (never a warning), is counted in the headline and listed under LAGS; a speed run leaves it out', () => {
  const one = judgeStep({ group: 'HVPG', id: 'a', label: 'stop 3 of 9', run: () => undefined }, 'stop 3 of 9', { samples: card([1, 1]), gaps: [16, 16, 16, 16, 60, 16], work: { p95: 3, max: 4 }, layout: null, problems: [], console: [], hidden: false }, 100, true);
  assert.equal(one.flags.find((f) => f.kind === 'stall')!.sev, 'fail');
  const b: Bundle = { build: 'b', device: 'd', at: 'n', depth: 'full', framed: false, parts: [{ size: { id: 'iphone', w: 1, h: 1, dpr: 1 }, ms: 1, depth: 'full', stopped: false, rows: [one], console: [], notes: [] }], failed: [] };
  assert.equal(lags(b).length, 1);
  assert.match(renderText(b), /STALLS: 1 frame gap over 50 ms in 1 step/);
  assert.match(renderText({ ...b, speed: 4 }), /STALLS: 1 frame gap over 50 ms in 1 step.*real time at speed x4/);
  assert.equal(lags({ ...b, speed: 20 }).length, 1); assert.ok(lags({ ...b, speed: 20 })[0]!.serious); assert.match(renderText({ ...b, speed: 20 }), /SERIOUS LAG: /); assert.ok(!lags(b)[0]!.serious);   // (a stall is still a lag at 20x)
  assert.match(renderText({ ...b, parallel: true }), /STALLS: not measured/);
});

test('progress: the step total is counted up front, the percentage stays under 100 until done, the ETA comes from the pace, and sizes combine', () => {
  const a = { sheets: 6, presets: 8, decks: [10, 20] };
  assert.equal(estimateSteps('full', a), 4 + 6 + 1 + (5 + 6) + (1 + 11 + 1) + (1 + 21 + 1) + 1);
  assert.equal(estimateSteps('quick', a), 4 + 2 + 1 + 5 + (1 + 4 + 1) * 2 + 1);
  assert.equal(pace(0, 100, 0, 0).pct, 0);
  const p = pace(30, 120, 0, 60000);   // 30 steps in a minute: 90 left is 3 minutes
  assert.equal(p.pct, 25); assert.match(p.text, /step 30 of about 120 · 25% · about 3 min left/);
  assert.equal(pace(130, 120, 0, 1).total, 131); assert.equal(pace(130, 120, 0, 1).pct, 99);   // (a run longer than the estimate grows the total and never shows 100 early)
  assert.equal(pace(130, 120, 0, 1, true).pct, 100);
  assert.deepEqual(combine(3, new Map([['a', { n: 10, total: 100 }]])), { n: 10, total: 300 });
});

test('the banner: each speed has a hint, the address follows the choices, and the frames get speed and glass without the URL being edited', () => {
  assert.deepEqual(SPEEDS.map((x) => x.n), [1, 2, 10, 20]); assert.ok(SPEEDS.every((x) => x.hint.length > 20));
  assert.equal(addressFor('?audit&look=dark&speed=4', { sizes: ['iphone', 'mac'], depth: 'quick', speed: 10, noglass: true, parallel: false }), '?audit&sizes=iphone,mac&depth=quick&speed=10&noglass=1&look=dark');
  assert.equal(addressFor('?audit', { sizes: ['mac'], depth: 'full', speed: 1, noglass: false, parallel: true, auto: true }), '?audit=frames&sizes=mac&depth=full&parallel=1');
  assert.equal(childSrc('/p/', '?audit&speed=2&noglass=1&look=dark', 'quick', { speed: 20, noglass: true }), '/p/?audit=run&depth=quick&speed=20&noglass=1&look=dark');
  assert.equal(childSrc('/p/', '?audit&speed=2', 'full'), '/p/?audit=run&depth=full');
});

test('a generic pop names the element: selector, its words, three parents and the card', () => {
  const el = (tag: string, cls: string, text: string, parent: unknown = null, card?: string) => { const e: Record<string, unknown> = { tagName: tag.toUpperCase(), id: '', className: cls, textContent: text, parentElement: parent, getAttribute: () => null, closest: () => (card ? { getAttribute: () => card } : null) }; return e as unknown as Element; };
  const card = el('section', 'dk-card', '', el('div', 'stage', ''), 'teach'), data = el('div', 'pz-data', '', card, 'teach'), metric = el('div', 'metric inert', '', data, 'teach'), span = el('span', 'val big', '2.3  mmHg', metric, 'teach');
  const d = describeEl(span);
  assert.match(d, /^span\.val\.big "2\.3 mmHg" in div\.metric\.inert < div\.pz-data < section\.dk-card \[card teach\]$/);
  assert.match(describeEl(el('span', 'x', '')), /\(no words\)/);
});

// ── the sequential pass (external review, finding 9) ──
import { sequence, newProof, type Driver, type Where } from '../src/ui/debug/audit/sequence.ts';
import { sequenceOn } from '../src/ui/debug/audit/progress.ts';
import { estimateSteps as estSteps } from '../src/ui/debug/audit/progress.ts';

/** A fake talk: `beats[i]` presses inside stop i, `bug` makes it misbehave. */
function fakeTalk(beats: number[], bug: { stuckAt?: number; backWrong?: number; noHeadingAt?: number } = {}): Driver & { log: string[] } {
  let stop = 0, beat = 0, ended = false; const log: string[] = [];
  const w = (): Where => ({ stop, beat, page: 0, ended });
  return {
    log, total: beats.length,
    now: w,
    press(m) {
      log.push(m);
      if (m === 'next') { if (bug.stuckAt === stop && beat === beats[stop]! - 1) return; if (beat < beats[stop]! - 1) beat++; else if (stop < beats.length - 1) { stop++; beat = 0; } else ended = true; }
      else if (beat > 0) beat--; else if (stop > 0) { stop = bug.backWrong === stop ? Math.max(0, stop - 2) : stop - 1; beat = bug.backWrong === stop + 1 ? 0 : beats[stop]! - 1; }
    },
    headings: () => (bug.noHeadingAt === stop ? [] : [`H${stop}`]), targets: () => 3, selectors: async () => 1,
    nameOf: (k) => ({ kind: 'slide', name: `Slide ${k}` }), go: (k) => { stop = k; beat = 0; },
  };
}
const walk = async (d: ReturnType<typeof fakeTalk>, edges = true) => { const p = newProof('T'); const steps = []; for await (const s of sequence(d, 'T', { edges }, p)) { await s.run(); steps.push(s); } return { p, steps }; };

test('sequential pass: every stop is stood on by Next presses, with Back and Next at each edge, and intended/reached/skipped is said', async () => {
  const { p, steps } = await walk(fakeTalk([1, 3, 1, 2]));
  assert.equal(p.intended, 4); assert.deepEqual(p.reached, [0, 1, 2, 3]); assert.deepEqual(p.skipped, []);
  assert.deepEqual(p.backFailed, []); assert.equal(p.stuckAt, null);
  assert.ok(steps.some((s) => /Back at the edge of stop 2/.test(s.label))); assert.equal(p.selectorsClicked, 4);
  assert.ok(steps.every((s) => !s.flags?.some((f) => f.sev === 'fail')));
});

test('sequential pass: a Next that does nothing, a Back that lands wrong and a slide with no heading are findings, and what was never reached is SKIPPED', async () => {
  const stuck = await walk(fakeTalk([1, 2, 1, 1], { stuckAt: 1 }));
  assert.equal(stuck.p.stuckAt, 2); assert.deepEqual(stuck.p.skipped, [3, 4]);
  assert.ok(stuck.steps.some((s) => s.flags?.some((f) => f.kind === 'next-stuck')));
  const back = await walk(fakeTalk([1, 1, 1, 1], { backWrong: 2 }));
  assert.deepEqual(back.p.backFailed, [3]); assert.ok(back.steps.some((s) => s.flags?.some((f) => f.kind === 'back-edge')));
  const nohead = await walk(fakeTalk([1, 1, 1], { noHeadingAt: 1 }));
  assert.deepEqual(nohead.p.noHeading, [2]);
  const fast = await walk(fakeTalk([1, 1, 1]), false); assert.ok(!fast.steps.some((s) => /Back at/.test(s.label)));
});

test('sequential pass: the report says intended, reached and skipped per talk and size, and stamps the deployment SHA', () => {
  const proof = { ...newProof('HVPG'), intended: 15, reached: [0, 1, 2], skipped: [4, 5], presses: 20, backFailed: [3], stuckAt: 4 };
  const b: Bundle = { build: 'b', sha: '95029606abc', device: 'd', at: 'n', depth: 'full', framed: true, parts: [{ size: { id: 'iphone', w: 1, h: 1, dpr: 1 }, ms: 1, depth: 'full', stopped: true, rows: [], console: [], notes: [], sequence: [proof] }], failed: [] };
  const t = renderText(b);
  assert.match(t, /deployment SHA: 95029606abc/); assert.match(t, /SEQUENTIAL PASS iphone .*partial/);
  assert.match(t, /HVPG: intended 15, reached 3, skipped 2 \(stop 4, 5\)/); assert.match(t, /NEXT STUCK at stop 4/); assert.match(t, /Back failed at stop 3/);
  assert.ok(estSteps('full', { sheets: 2, presets: 4, decks: [10], sequence: true }) > estSteps('full', { sheets: 2, presets: 4, decks: [10] }));
});

test('walk every press: on for Full, off for Quick, the person can flip it, the address carries it and the progress total shows its effect', () => {
  assert.equal(sequenceOn(null, 'full'), true); assert.equal(sequenceOn(null, 'quick'), false); assert.equal(sequenceOn('1', 'quick'), true); assert.equal(sequenceOn('0', 'full'), false);
  const a = { sheets: 6, presets: 8, decks: [10, 20] };
  const off = estSteps('full', a), on = estSteps('full', { ...a, sequence: true });
  assert.ok(on > off * 1.5);   // (the toggle shows up in the total the bar counts to)
  assert.equal(addressFor('?audit', { sizes: ['mac'], depth: 'quick', speed: 1, noglass: false, parallel: false, sequence: true }), '?audit&sizes=mac&depth=quick&sequence=1');
  assert.equal(childSrc('/p/', '?audit&sequence=0', 'full', { sequence: true }), '/p/?audit=run&depth=full&sequence=1');
  assert.equal(childSrc('/p/', '?audit', 'full'), '/p/?audit=run&depth=full');
});

test('capture progress: a random sample of 5 stays "of 5" however many stops its talks have; a whole-talk run grows by the stops', () => {
  let t = 5; for (const stops of [14, 30, 29]) t = growCaptureTotal(t, stops, true);
  assert.equal(t, 5); assert.match(pace(3, t, 0, 60000).text, /^step 3 of about 5 · 60% · about 40 s left/);
  assert.equal(growCaptureTotal(20, 14, false), 34);
});

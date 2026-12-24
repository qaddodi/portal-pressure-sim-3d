// The figure rests (review D1, D2): a paused Anatomy asks for no frames, a playing one asks only for ambient ones, and ?perf names whatever still moves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { organsReady, setOrganData } from '../src/scene/organs/meshes.ts';
import { CelScene } from '../src/scene/scene.ts';
import { bodyTargets } from '../src/scene/disease/targets.ts';
import { fixedSource } from '../src/scene/model-source.ts';
import { presetState } from './b4-presets.ts';
import { perfReport } from '../src/ui/perf/report.ts';
import { liverLaying } from '../src/shared/figure-pending.ts';
import { MICRO_AMBIENT_FPS } from '../src/clock/frame.ts';

async function sceneOf(running: boolean) {
  const p = await presetState('cirr-decomp');
  const s = new CelScene({ source: fixedSource({ ...p.frame, running } as never, p.params, { P: p.healthyP, Q: p.frame.Q as never }) });
  s.disease.organs.setBody(bodyTargets(p.frame, p.params, p.healthyP), true);
  const b = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
  setOrganData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  await organsReady; await new Promise((r) => setTimeout(r, 0));
  s.dataChanged();
  return s;
}
/** Runs 60 fps frames for `sec` page seconds; returns how many asked for another, how many of those were ambient only, and the systems named in the last 5 s. */
function run(s: CelScene, sec: number) {
  // (the scarred liver is laid a few ms of real time a frame: a loaded runner needs more frames than a fast one, so it is laid before rest is judged)
  let now = 1000, asked = 0, ambient = 0; const named = new Set<string>();
  for (let i = 0; i < 20_000 && (i === 0 || liverLaying()); i++) s.update(now += 0.001);
  assert.equal(liverLaying(), false, 'the liver is laid');
  for (let i = 0; i < sec * 60; i++) {
    now += 1000 / 60;
    const m = s.update(now);
    if (i >= (sec - 5) * 60 && m) { asked++; if (s.ambientOnly) ambient++; for (const id of s.movingSystems) named.add(id); }
  }
  return { asked, ambient, named: [...named] };
}

test('Anatomy paused: after the eases settle, no system asks for a frame (the bleed jet no longer restarts its drain every frame)', async () => {
  const s = await sceneOf(false);
  const r = run(s, 15);   // (the first seconds are the figure's own settling: the dust swirl and the flow's Pause ease)
  assert.equal(r.asked, 0, `still asking for frames: ${r.named.join(', ')}`);
  s.dispose();
});

test('Anatomy playing with nobody touching it: every frame asked for is ambient (flow marks, cells, the pool ripple), never an eased change', async () => {
  const s = await sceneOf(true);
  const r = run(s, 15);
  assert.ok(r.asked > 0, 'the marks go round');
  assert.equal(r.ambient, r.asked, `not ambient: ${r.named.join(', ')}`);
  assert.ok(r.named.every((id) => ['flow', 'disease'].includes(id)), r.named.join(', '));
  assert.ok(r.named.includes('disease'), 'the decompensated liver weeps and its pool ripples');
  assert.equal(s.disease.overOnly, true, 'both are drawn over the organs, so their picture stands (his iPhone: every organ was redrawn for the drops)');
  s.dispose();
});

test('a bleed that never started has no tail to drain: its set() settles at once and stays settled', async () => {
  const s = await sceneOf(false);
  const bleed = s.disease.bleed;
  const idle = { active: false, site: 'VAR', rate: 50, total: 0 } as never;
  for (let i = 0; i < 5; i++) assert.equal(bleed.set(idle, 0.016), false, `frame ${i}`);
  s.dispose();
});

test('?perf names the moving systems and the ambient rate', () => {
  const base = { framesDrawn: 10, windowFrames: 10, p50: 1, p95: 2, max: 3, slow: [], awake: true, holds: [], ambientFps: 30, deferred: 4 };
  const ctx = { ua: 'x', dpr: 1, size: '1x1', look: 'light', hash: 'h' };
  const a = perfReport(base, { ...ctx, scene: { moving: ['disease', 'flow'], ambientOnly: false } });
  assert.match(a, /scene still moving: disease, flow\n/);
  assert.match(a, /run at 30 a second; 4 display ticks/);
  assert.match(perfReport(base, { ...ctx, scene: { moving: ['flow'], ambientOnly: true } }), /flow \(ambient only/);
  assert.match(perfReport(base, { ...ctx, scene: { moving: [], ambientOnly: false } }), /scene still moving: nothing/);
});

// His 12 Dec b057eeac run: Variceal bleed 8 and 18 waited 2 x 400 ms for a figure that never rested, "disease: organs ripple". The stomach pool's ripple going round is ambient, as the ascites
// surface's is; only an eased change in the organs is not.
test('a bleed\'s stomach pool ripple alone is ambient motion; an ease in the organs is not', async () => {
  const s = await sceneOf(false);
  run(s, 15);
  const org = s.disease.organs as unknown as { update(now: number, dt?: number): boolean; whyMoving: string };
  const real = org.update.bind(org);
  const as = (why: string) => { org.update = (now, dt) => { real(now, dt); org.whyMoving = why; return true; }; };
  as('ripple');
  assert.equal(s.update(20000), true, 'the ripple asks for frames');
  assert.deepEqual([...s.movingSystems], ['disease']);
  assert.equal(s.ambientOnly, true, 'the pool ripple alone is ambient');
  assert.equal(s.disease.overOnly, false, 'the stomach is in the organ pass: its ripple is drawn with it');
  as('eases+ripple');
  s.update(20017);
  assert.equal(s.ambientOnly, false, 'an ease beside it is a change');
  s.dispose();
});

// His 24 Dec 51ee67ef report, on the variceal bleed talk: the running jet counted as a change, so every frame of a bleeding slide was asked at the display's rate for as long as it was up.
test('a running bleed jet is a loop: ambient, at the micro pace, never a change', async () => {
  const s = await sceneOf(true);
  run(s, 15);
  const bleed = s.disease.bleed;
  const real = bleed.set.bind(bleed);
  bleed.set = (_b, dt, instant, fill, ripple) => real({ active: true, site: 'VAR', rate: 90, total: 600 }, dt, instant, fill, ripple);
  const r = run(s, 15);
  assert.ok(r.asked > 0, 'the jet runs');
  assert.equal(r.ambient, r.asked, `not ambient: ${r.named.join(', ')}`);
  assert.equal(bleed.loopOnly, true, 'the jet is what runs');
  assert.equal(s.ambientFps, MICRO_AMBIENT_FPS, 'at the micro pace, so its drops do not step');
  assert.equal(s.disease.overOnly, false, 'its opening in the stomach is drawn with the organs');
  s.dispose();
});

// Mohammad, 10 Dec 2026, on the Tests card's Endoscopy view of a bleeding large varix: "the bleed animation doesn't work here". The jet, its drops, the rivulet and the pool's sway
// were drawn at the model's time (frame.t), but the worker posts a frame only when a reading moves (at most 10 a second, once a second at rest) and none at all while the model is
// paused or a slide holds its moment, so the picture stood still between posts and froze on a held slide. The bleed now flows on the display clock (OverlayMotion.seconds, run on
// the clock's motionDt), as the figure's own jet does (scene/disease/bleed.ts), in both views of the scope (the esophagus and the retroflexed stomach).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createClock, DOM } from '../src/clock/frame.ts';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { OverlayMotion } from '../src/ui/tests/endo/motion.ts';
import { scopeFrame, type OverlayState } from '../src/ui/tests/endo/frame.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('a paused model with a varix bleeding posts no frame, so its time cannot drive the picture', async () => {
  const out: Array<{ type: string; [k: string]: unknown }> = [];
  const core = createCore((m: never) => out.push(m));
  await core.handle({ type: 'init' });
  await core.handle({ type: 'preset', id: 'cirr-decomp', reqId: 1 });
  await core.handle({ type: 'run', running: true });
  await core.handle({ type: 'action', action: { kind: 'rupture', site: 'VAR', tear: 0.6 } });
  await new Promise((r) => setTimeout(r, 200));
  await core.handle({ type: 'run', running: false });
  const n0 = out.length;
  await new Promise((r) => setTimeout(r, 600));
  core.dispose();
  const last = out.filter((m) => m.type === 'frame').at(-1) as { bleed?: { active?: boolean } };
  assert.equal(last.bleed?.active, true, 'the varix bleeds');
  assert.equal(out.slice(n0).filter((m) => m.type === 'frame').length, 0, 'nothing is posted while paused');
});

/** The scope's tick as the views run it, on a real clock driven by hand, with one engine frame that never changes (a paused model, a held slide, a heartbeat). */
function scopeOnClock(still: boolean) {
  let t = 1000, cb: ((t: number) => void) | null = null;
  const clock = createClock({ raf: (f) => { cb = f; return 1; }, cancel: () => { cb = null; }, now: () => t });
  const over = new OverlayMotion(), pal = paletteOf('dark'), pics: string[] = [];
  const f = { t: 42, bleed: { active: true, site: 'VAR', total: 400 } };
  clock.on('tween', (fr) => {
    over.step(fr.time, { balloon: false, shut: false, bleedNow: f.bleed.active, total: f.bleed.total, still, dt: fr.motionDt });
    const ov: OverlayState = { balloon: over.bal, jet: over.jet, pool: over.pool, rate: 60, hr: 90, seconds: still ? 0.3 : over.seconds, tearGrow: 0 };
    pics.push(JSON.stringify(scopeFrame({ over: ov }, 320, pal).shapes));
  }, 0, { name: 'test' });
  const hold = clock.hold('endo-scope', DOM);
  const tick = (ms: number) => { t += ms; const g = cb; cb = null; g?.(t); };
  return { over, pics, f, hold, tick };
}

test('the bleed flows frame to frame on the display clock while the model posts nothing', () => {
  const s = scopeOnClock(false);
  for (let i = 0; i < 120; i++) s.tick(16);   // (two seconds: the jet has eased in)
  const tail = s.pics.slice(-30);
  assert.ok(s.over.jet > 0.99, 'the jet is in');
  assert.ok(s.over.seconds > 1.5 && s.over.seconds < 2.1, `the bleed's time is the page's (${s.over.seconds.toFixed(2)} s in 2 s)`);
  for (let i = 1; i < tail.length; i++) assert.notEqual(tail[i], tail[i - 1], `frame ${i}: the picture moves though the model's time stood at ${s.f.t}`);
  // a stalled frame counts at most the clock's hitch of motion: the flow pauses where it stood, never jumps
  const before = s.over.seconds; s.tick(2000);
  assert.ok(s.over.seconds - before <= 0.051, 'a 2 s stall moves the flow no more than one hitch');
  // the bleed stops: the jet eases out and its time is put back for the next one
  s.f.bleed.active = false;
  for (let i = 0; i < 200; i++) s.tick(16);
  assert.equal(s.over.jet, 0); assert.equal(s.over.seconds, 0);
  s.hold.release();
});

test('Reduce Motion: the bleed stands still', () => {
  const s = scopeOnClock(true);
  for (let i = 0; i < 40; i++) s.tick(16);
  const tail = s.pics.slice(-10);
  assert.ok(tail.every((p) => p === tail[0]), 'one picture, held');
  s.hold.release();
});

test('both scope views draw the bleed at its own flowing time, never at the model\'s', () => {
  for (const f of ['EndoPane.tsx', 'GastricView.tsx']) {
    const s = src(`src/ui/tests/endo/${f}`);
    assert.ok(!/seconds:[^,]*f\?\.t\b/.test(s), `${f}: the bleed is not drawn at frame.t`);
    assert.ok(/seconds: still\(\) \? 0\.3 : o\.seconds/.test(s), `${f}: the bleed is drawn at OverlayMotion.seconds`);
    assert.ok(/tick\(fr\.time, fr\.motionDt\)/.test(s), `${f}: the tick takes the clock's motion`);
  }
});

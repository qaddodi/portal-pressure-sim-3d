// An ambient ask may name its own pace (review 16 Dec, GPU-01): the Lobule's and the Sinusoid's traffic runs at MICRO_AMBIENT_FPS even where the clock's ambient pace is a phone's 15 for the flow marks,
// and never at the display's rate. An ask that names no pace keeps the clock's own, and an ordinary ask or a hold still draws every display tick.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClock, MICRO_AMBIENT_FPS, AMBIENT_FPS_PHONE, type Env } from '../src/clock/frame.ts';

function fake() {
  let t = 1000, id = 0;
  const q = new Map<number, (t: number) => void>();
  const env: Env = { raf: (cb) => { q.set(++id, cb); return id; }, cancel: (i) => { q.delete(i); }, now: () => t };
  const tick = (ms = 1000 / 60) => { t += ms; const cbs = [...q.values()]; q.clear(); cbs.forEach((cb) => cb(t)); };
  return { env, tick };
}
/** The frames a clock draws in `ms` of 60 Hz display ticks when its camera phase asks, in the scene's own pattern (an ask made from inside the frame), with `o` for the ask. */
function framesIn(ms: number, ambientFps: number, o: { ambient?: boolean; fps?: number }): number {
  const f = fake(), c = createClock(f.env); let n = 0;
  c.setAmbientFps(ambientFps);
  c.on('camera', () => { c.invalidate('scene', o); }, 0);
  c.on('render', () => { n++; });
  c.invalidate('start', o);
  for (let t = 0; t < ms; t += 1000 / 60) f.tick();
  return n;
}

test('an ambient ask that names 30 a second draws about 30 a second on a phone whose own ambient pace is 15, and no more on a laptop', () => {
  assert.equal(MICRO_AMBIENT_FPS, 30);
  const near = (n: number, want: number): void => assert.ok(Math.abs(n - want) <= 3, `${n} frames, wanted about ${want}`);
  near(framesIn(2000, AMBIENT_FPS_PHONE, { ambient: true }), 30);                          // the flow marks on a phone: 15 a second
  near(framesIn(2000, AMBIENT_FPS_PHONE, { ambient: true, fps: MICRO_AMBIENT_FPS }), 60);  // the micro traffic on a phone: 30 a second
  near(framesIn(2000, 30, { ambient: true, fps: MICRO_AMBIENT_FPS }), 60);                 // a laptop: the same 30
  near(framesIn(2000, 30, { ambient: true, fps: 120 }), 120);                              // a pace asked can only be faster than the clock's, never the display's rate for ever (60 Hz here: every tick)
});

test('a pace named by an ask is no cap on an ordinary ask: that still draws every display tick', () => {
  const n = framesIn(1000, AMBIENT_FPS_PHONE, { ambient: false, fps: MICRO_AMBIENT_FPS });
  assert.ok(n >= 58, `${n}`);
});

test('the named pace is forgotten when its asker stops: the next ambient ask without one is back at the clock\'s own', () => {
  const f = fake(), c = createClock(f.env); let n = 0, o: { ambient: boolean; fps?: number } = { ambient: true, fps: 30 };
  c.setAmbientFps(AMBIENT_FPS_PHONE);
  c.on('camera', () => { c.invalidate('scene', o); }, 0);
  c.on('render', () => { n++; });
  c.invalidate('start', o);
  for (let t = 0; t < 1000; t += 1000 / 60) f.tick();
  o = { ambient: true };
  for (let t = 0; t < 500; t += 1000 / 60) f.tick();   // (settles)
  n = 0;
  for (let t = 0; t < 2000; t += 1000 / 60) f.tick();
  assert.ok(Math.abs(n - 30) <= 3, `${n} frames in 2 s`);
});

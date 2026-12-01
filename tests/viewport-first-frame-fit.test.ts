// Anatomy opened tiny, high up in a big empty stage after a reload (1 Dec). The figure is fitted in the room cut from the size the shell measured; a measure from an early moment of the
// load (the window still settling) left the camera fitted to a small room while the canvas was its real size. The shell now looks at the screen again at every moment it can change
// (viewport-watch.ts), and a different size is a screen change that refits the zoom. This pins both halves: the watch looks again, and the refit lands the figure as a cold load would.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector3 } from 'three';

(globalThis as { document?: unknown }).document = { documentElement: { dataset: {} as Record<string, string> } };
const { CameraRig } = await import('../src/scene/camera/rig.ts');
const { SHOTS } = await import('../src/scene/camera/shots.ts');
const { freeRoom } = await import('../src/ui/shell/room.ts');
const { watchViewport, remeasureViewport, RELOOK_MS } = await import('../src/ui/shell/viewport-watch.ts');

const safe = { top: 0, right: 0, bottom: 0, left: 0 };
const room = (h: number) => freeRoom({ w: 1365, h, safe }, 'desktop' as never);

/** The figure's box on screen, px: width, height and the middle. */
function box(rig: InstanceType<typeof CameraRig>) {
  const t = SHOTS.play.target, h = SHOTS.play.half;
  const a = rig.project(new Vector3(t[0] - h[0], t[1] - h[1], t[2])), b = rig.project(new Vector3(t[0] + h[0], t[1] + h[1], t[2]));
  return { w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y), cy: (a.y + b.y) / 2 };
}
const settle = (rig: InstanceType<typeof CameraRig>) => { let t = 100; for (let i = 0; i < 300; i++) rig.update((t += 16)); };
const fitted = (stale: number, real: number, refit: boolean) => {
  const rig = new CameraRig('play'); rig.resize(1365, real);
  rig.goTo('play', room(stale), 0, 0); settle(rig);
  rig.setRoom(room(real), 2000, undefined, false, refit); settle(rig);
  return box(rig);
};

test('a screen measured small at the first look is refitted when the real size arrives: the figure is what a cold load shows, in the middle of its room', () => {
  const cold = fitted(1080, 1080, false), after = fitted(560, 1080, true);
  assert.ok(Math.abs(after.h - cold.h) < 1 && Math.abs(after.cy - cold.cy) < 1, `refitted ${JSON.stringify(after)} against cold ${JSON.stringify(cold)}`);
});

test('the zoom is kept when only the room moves (the old failure: a small first room left the zoom small for good)', () => {
  const cold = fitted(1080, 1080, false), stuck = fitted(560, 1080, false);
  assert.ok(stuck.h < cold.h * 0.7, 'a room change alone must keep the zoom, so only a screen change (a new measure) can put it right');
});

function env() {
  const handlers = new Map<string, Set<() => void>>(), waits: { fn: () => void; ms: number; live: boolean }[] = [];
  const target = { addEventListener: (e: string, f: () => void) => { (handlers.get(e) ?? handlers.set(e, new Set()).get(e)!).add(f); }, removeEventListener: (e: string, f: () => void) => { handlers.get(e)?.delete(f); } };
  let boxFn: (() => void) | null = null, fontsDone!: () => void;
  const fonts = new Promise<void>((r) => { fontsDone = r; });
  const e = { win: target as never, visual: target as never, box: (fn: () => void) => { boxFn = fn; return () => { boxFn = null; }; }, fonts, later: (fn: () => void, ms: number) => { const w = { fn, ms, live: true }; waits.push(w); return () => { w.live = false; }; } };
  return { e, handlers, waits, fire: (ev: string) => handlers.get(ev)?.forEach((f) => f()), box: () => boxFn?.(), fontsDone };
}

test('the watch looks again at every moment the screen can have changed, and once more later', async () => {
  const w = env(); let n = 0;
  const off = watchViewport(() => { n++; }, w.e);
  assert.equal(n, 1, 'one look at once');
  for (const ev of ['resize', 'orientationchange', 'pageshow', 'load']) { const before: number = n; w.fire(ev); assert.equal(n, before + 1, ev); }
  let before: number = n; w.box(); assert.equal(n, before + 1, 'the layout box changed');
  before = n; w.fontsDone(); await Promise.resolve(); await Promise.resolve(); assert.equal(n, before + 1, 'fonts ready');
  assert.deepEqual(w.waits.map((x) => x.ms), [...RELOOK_MS]);
  for (const x of w.waits) { const was: number = n; x.fn(); assert.equal(n, was + 1, `look after ${x.ms} ms`); }
  before = n; remeasureViewport(); assert.equal(n, before + 1, 'the canvas changed size');
  off();
  before = n; w.fire('resize'); w.box(); remeasureViewport(); assert.equal(n, before, 'nothing listens once the watch is removed');
  assert.ok(w.waits.every((x) => !x.live), 'the later looks are cancelled');
});

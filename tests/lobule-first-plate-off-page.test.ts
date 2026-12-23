// The freeze after load (Mohammad, 1 Dec: "After the app loads 7 seconds in it gets stuck for 20-25 seconds"): the micro views' priming laid the Lobule's first plate in a slice of the page's
// own thread, and with it the collagen, the strands' colours and times, and the collagen's arrival times (collagen-tau.ts): about 10 s of CPU on a laptop, 20 s and more on a phone.
// On a page with a plate worker, the first plate is the worker's like every later one: no step of the priming paints, the priming stands down until the plate is in, then primes.
// Node only: a fake worker client and a fake page canvas (so the page's own painters WOULD run, and be slow, if they were called).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timeOf, stopwatch } from './timing.ts';

const { CelScene } = await import('../src/scene/scene.ts');
const { PLATE_PX } = await import('../src/scene/lobule/plate.ts');
const { Lobule3D } = await import('../src/scene/micro3d/lobule3d.ts');
// (one scene for the file: its build is the slow part)
const scene = new CelScene() as unknown as InstanceType<typeof CelScene> & Priv;

type Done = (b: unknown, extra?: Record<string, unknown>) => void;
interface Ask { times?: boolean; strands?: boolean }
type Lob = { paints: number; plateIn: boolean; onPlateIn: (() => void) | null; plates: unknown; canvas: unknown; tex: unknown };
type Priv = { micro: { sinus: { shapeReady: boolean } } | null; microPrimed2: boolean; microStep(): boolean; microPrimedNow: boolean; buildMicro(): { lobule: unknown }; buildMicroIdle(u?: boolean): void };

/** A page canvas whose context does nothing, slowly enough to matter only through the arrival times the page would compute beside it. */
const fakeCanvas = (): unknown => {
  const ctx: unknown = new Proxy({}, { get: (_o, k) => (k === 'canvas' ? { width: PLATE_PX, height: PLATE_PX } : () => ({ addColorStop() {} })), set: () => true });
  return { width: PLATE_PX, height: PLATE_PX, getContext: () => ctx };
};
const bitmap = (): unknown => ({ width: PLATE_PX, height: PLATE_PX, close() {} });

test('with a plate worker the priming never paints the Lobule on the page, stands down for the worker\'s first plate, and no step is long', () => {
  const s = scene;
  const lob = s.buildMicro().lobule as unknown as Lob;
  const asks: { a: Ask; done: Done }[] = [];
  lob.plates = { available: true, ask: (a: Ask, done: Done) => { asks.push({ a, done }); }, dispose() {} };
  lob.canvas = fakeCanvas();
  let resumed = 0;
  s.buildMicroIdle = () => { resumed++; };   // (the slot is driven by hand)
  let longest = 0, guard = 0, parked = false;
  while (!parked && guard++ < 200000) longest = Math.max(longest, timeOf(() => { parked = s.microStep(); }));
  assert.ok(parked, 'the priming stood down');
  assert.equal(s.microPrimedNow, false, 'not primed without the first plate');
  // (the worker paints the plate for seconds on a slow machine: the sinusoid's shapes and pieces are made meanwhile, never after it, the page idle for the wait)
  assert.ok(s.micro?.sinus.shapeReady && s.microPrimed2, 'the sinusoid was made while the plate was awaited');
  assert.equal(lob.paints, 0, 'nothing was painted on the page');
  assert.equal(asks.length, 1, 'the first plate was asked of the worker');
  assert.equal(asks[0]!.a.times, true, 'with the arrival times');
  assert.equal(asks[0]!.a.strands, true, 'and the strands');
  // (a step here is the tiles' and the sinusoid's own slices; the first plate alone was 10 s on this thread)
  stopwatch(longest < 1500, `the longest step of the priming took ${Math.round(longest)} ms`);
  asks[0]!.done(bitmap(), { strands: bitmap(), strandTimes: bitmap() });
  assert.equal(resumed, 1, 'the plate coming back takes the priming up again');
  guard = 0; while (!s.microStep() && guard++ < 2000) { /* the rest */ }
  assert.ok(lob.plateIn, 'the plate is laid in');
  assert.ok(s.microPrimedNow, 'and the views are primed');
  assert.equal(lob.paints, 0, 'still nothing painted on the page');
});

test('a worker that fails on the first plate hands it back to the page, which paints it (as with no worker)', () => {
  const lob = new Lobule3D(scene.lobule, scene.shared, true) as unknown as Lob & { update(on: boolean, u: number, n: number, r: number, f: boolean): boolean };
  let dead = false, asks = 0, back = 0;
  lob.plates = { get available() { return !dead; }, ask: (_a: Ask, done: Done) => { asks++; dead = true; done(null); }, dispose() {} };
  lob.onPlateIn = () => { back++; };
  lob.update(true, 0, 0, 1, true);
  assert.equal(asks, 1, 'asked of the worker');
  assert.equal(back, 1, 'the failure takes the priming up again');
  assert.equal(lob.plateIn, false);
  lob.update(true, 0, 0, 1, true);
  assert.ok(lob.plateIn, 'the page painted it');
  assert.equal(lob.paints, 1, 'once');
});

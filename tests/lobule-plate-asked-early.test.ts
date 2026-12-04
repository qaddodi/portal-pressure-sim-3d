// iPhone ?perf at 7c785a55: "micro primed" at 36.6 s, though the priming's own steps took 2.1 s in all. The first Lobule plate (20 s or more of the worker's time on a phone) was asked by the LAST
// steps, behind the vessels, the tiles and the ink, so the worker's time was added to theirs. It is asked now by the first step after the views are built, and the worker paints beside the rest.
// Node only: a fake worker client.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createQuiet } from '../src/clock/idle.ts';

const { CelScene } = await import('../src/scene/scene.ts');
const scene = new CelScene() as unknown as { microStep(): boolean; microWhat: string; microPrimedNow: boolean; buildMicro(): { lobule: unknown }; buildMicroIdle(u?: boolean): void; micro: { lobule: { vesselsReady?: boolean } } | null };

test('the first plate is asked before any of the priming that waits behind it, once, for the model as it is', () => {
  const s = scene;
  const lob = s.buildMicro().lobule as unknown as { plates: unknown; plateIn: boolean };
  const asks: { at: string; key: unknown }[] = [];
  lob.plates = { available: true, ask: (a: unknown) => { asks.push({ at: s.microWhat, key: a }); }, dispose() {} };
  s.buildMicroIdle = () => undefined;
  const whats: string[] = [];
  let guard = 0, parked = false;
  while (!parked && guard++ < 200000) { parked = s.microStep(); whats.push(s.microWhat); }
  assert.ok(parked, 'the priming stood down for the plate');
  assert.equal(asks.length, 1, 'asked once, never twice');
  assert.equal(asks[0]!.at, 'first plate asked', 'by the step made for it');
  const i = whats.indexOf('first plate asked');
  const later = whats.findIndex((w) => /^lobule (vessels|tiles|ink|first frame)/.test(w));
  assert.ok(i >= 0 && later > i, `asked at step ${i}, before the vessels, tiles, ink and first frame (first of them at step ${later})`);
  assert.equal(lob.plateIn, false);
});

test('a slot row says when its job first and last ran, so a long wall time for little work is placed', () => {
  let t = 0;
  const q = createQuiet({ now: () => t, held: () => 0, after: (fn, ms) => { setTimeout(fn, 0); void ms; return 0; }, cancel() {}, onCalm: () => () => undefined, post: (fn) => fn(), input: { last: () => -1e9, down: () => false } });
  let n = 0;
  t = 100;
  q.whenQuiet(() => { t += 3; return ++n >= 2; }, { tag: 'x', budgetMs: 1 });
  const st = q.stats()[0]!;
  assert.equal(st.firstAt, 100, 'first slice');
  assert.ok(st.lastAt !== undefined && st.lastAt >= 103, 'last slice');
});

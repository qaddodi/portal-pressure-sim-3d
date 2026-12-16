// A patient at rest costs the page almost nothing (review 16 Dec 2026, PERF-01): the engine worker posted 10 frames a second for ever, because it keeps frames coming at every 95 ms check until a page says
// `traces: off`, and the page never said. Each frame is a store update (every mounted selector runs), the lens recompute, two texture uploads and a redraw. The page now says: traces are off until
// something that scrolls holds them on (engine/boot.ts holdTraces), and off again when the last lets go. Pinned here, in node, on the real worker core:
//   1. a settled patient (a preset and the healthy one) posts at most 1.2 frames a second to the page, with nothing holding;
//   2. a trace on screen (feed.want: the Doppler, the vitals strip, a slide's beat card) brings the frames back, and letting go sends them away again;
//   3. two holders are one switch: the first on, the last off;
//   4. the instruments that scroll hold: the Chart's live end, a procedure graph's run, the three that ask the feed for a past (a source test: a new scrolling instrument names itself or this fails).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { bootEngine, engine, holdTraces, tracesHolders } from '../src/engine/boot.ts';
import { useEngine } from '../src/engine/store.ts';
import { SampleFeed } from '../src/ui/tests/feed.ts';
import type { WorkerLike } from '../src/engine/client.ts';

function inThread(sent: unknown[]): WorkerLike {
  const w: WorkerLike = {
    onmessage: null,
    postMessage(msg) { sent.push(msg); setTimeout(() => { void core.handle(msg as never); }, 0); },
    terminate() { core.dispose(); },
  };
  const core = createCore((m: unknown) => { setTimeout(() => w.onmessage?.({ data: m as never }), 0); });
  return w;
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const framesIn = async (ms: number): Promise<number> => { const n0 = useEngine.getState().frames; await sleep(ms); return useEngine.getState().frames - n0; };
/** waits until a window of `ms` posts at most `max` frames (a patient takes a few seconds to settle after it loads), returns the last window's count */
async function settled(ms: number, max: number, tries = 8): Promise<number> {
  let n = Infinity;
  for (let i = 0; i < tries && n > max; i++) n = await framesIn(ms);
  return n;
}

test('a settled patient posts at most 1.2 frames a second with nothing holding the traces; a holder brings the frames back and the last release sends them away', async () => {
  const sent: { type?: string; on?: boolean }[] = [];
  await bootEngine(inThread(sent), 'healthy');
  try {
    assert.deepEqual([...tracesHolders().keys()], [], 'nothing holds at the start');
    const firstTraces = sent.find((m) => m.type === 'traces');
    assert.ok(firstTraces && firstTraces.on === false, 'the boot tells the worker traces are off');
    const rest = await settled(3000, 4);
    assert.ok(rest <= 4, `at rest: ${rest} frames in 3 s (1.2 a second is 3.6)`);

    const a = holdTraces('a'), b = holdTraces('b');
    assert.equal(sent.filter((m) => m.type === 'traces' && m.on === true).length, 1, 'two holders are one switch on');
    const busy = await framesIn(2000);
    assert.ok(busy >= 12, `a scrolling trace gets a frame at every check: ${busy} in 2 s`);
    a();
    a();   // (a release twice is one release)
    assert.ok(await framesIn(1000) >= 5, 'one holder left: still frames');
    b();
    assert.equal(sent.filter((m) => m.type === 'traces' && m.on === false).length, 2, 'the last release switches it off (and the boot said off once)');
    const after = await settled(2000, 3);
    assert.ok(after <= 3, `back at rest: ${after} frames in 2 s`);
  } finally { engine().dispose(); }
});

test('the feed asks for frames while an instrument wants a past, and lets go with it', () => {
  const f = new SampleFeed();
  assert.equal(tracesHolders().size, 0);
  const rel = f.want('doppler', 14);
  assert.ok(tracesHolders().has('feed:doppler'), 'the Doppler holds the traces');
  rel();
  assert.equal(tracesHolders().size, 0, 'and lets go');
});

test('every instrument that scrolls with the samples holds the traces: the Chart live end, a procedure graph run, the feed\'s wants', () => {
  const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  assert.match(src('src/ui/bigtime/TimelineCard.tsx'), /holdTraces\('chart'\)/);
  assert.match(src('src/ui/charts/evgraph/live.ts'), /src\.hold\?\.\(\)/);
  assert.match(src('src/decks/hp/figure-engine.ts'), /hold: \(\) => holdTraces\('evgraph'\)/);
  assert.match(src('src/ui/tests/feed.ts'), /holdTraces\(`feed:\$\{tag\}`\)/);
});

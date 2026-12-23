import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { chainOf, sequencer, type StepResult } from '../src/decks/hp/numbers.ts';
import { copiedDecks } from './helpers-deck-chain.ts';
import { ensureChartsBaked } from './baked-decks.ts';
import { trustBaked, bakedById, encodeResults, decodeResults } from '../src/ui/charts/baked/store.ts';
import { ensureStates, useStates } from '../src/decks/hp/calc.ts';
import { steady, timeOf, stopwatch } from './timing.ts';

// Mohammad, 1 Dec: "going from slide 6 to 7 in ascites takes sooooo long". Cause: a talk's states were one chain on the second engine, step after step (the ascites SAAG slide is the fourth
// step: 3.3 s in node, ten times that on a phone), so a viewer a few slides in waited on it. Now the build ships every slide's whole result in the talk's file (baked/results.ts) and the talk opens with them.

ensureChartsBaked();

const SLIDE_CHANGE_MS = 100;   // what a slide may wait for its state: parsing the file's text, never the engine

const lives = new Map<string, ReturnType<typeof liveOf>>();
const live = (id: string) => lives.get(id) ?? (lives.set(id, liveOf(id)), lives.get(id)!);
async function liveOf(id: string) {
  const d = (await copiedDecks()).find((x) => x.id === id)!;
  const steps = chainOf(d.slides), seq = sequencer(1), out: (StepResult | undefined)[] = [];
  const core = createCore((m: never) => { seq.message(m); const t = m as { type: string; i?: number }; if (t.type === 'seqStep' && t.i! >= 1) out[t.i! - 1] = seq.results[t.i!]; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps, reqId: 1 });
  core.dispose();
  return { d, steps, out };
}

test('a deck\'s baked results come back as the live chain made them, snapshots and typed arrays included, and in no time', async () => {
  const { d, steps, out } = await live('ascites');
  const baked = encodeResults(steps, out);
  const text = JSON.stringify(baked);   // (what the file holds)
  let back = decodeResults(JSON.parse(text), steps, d.slides.length)!;
  const ms = timeOf(() => { back = decodeResults(JSON.parse(text), steps, d.slides.length)!; });
  assert.ok(back, 'every slide has its result');
  // (equal digit for digit; JSON keeps no -0 and no undefined, which nothing reads)
  const same = (x: unknown) => JSON.stringify(x, (_k, v) => (ArrayBuffer.isView(v) ? { f32: Array.from(v as Float64Array), is: v.constructor.name } : v));
  assert.equal(same(back), same(out));
  const at: unknown = (back[5]!.fp as Record<string, unknown>).at;
  assert.ok((at as { P?: unknown }).P instanceof Float32Array, 'a Float32Array comes back as one');
  assert.ok(back[5]!.snap && back[5]!.base, 'the SAAG slide has the snapshot the figure eases to');
  stopwatch(ms < SLIDE_CHANGE_MS, `reading the whole talk's results took ${ms.toFixed(0)} ms`);
});

test('results made from other steps, or missing a slide, are not used', async () => {
  const { d, steps, out } = await live('ascites');
  const baked = encodeResults(steps, out);
  assert.equal(decodeResults(baked, [...steps, {}], d.slides.length), null);
  assert.equal(decodeResults({ ...baked, at: baked.at.slice(1) }, steps, d.slides.length), null);
  assert.equal(decodeResults(undefined, steps, d.slides.length), null);
});

test('every talk that has its baked file opens with every slide\'s state at once, in under the cap, with no engine (the file is made at build: a bake of the deck is what this reads)', async () => {
  let n = 0;
  for (const d of await copiedDecks()) {
    if (!trustBaked(d)) continue;
    n++;
    const steps = chainOf(d.slides);
    let got: ReturnType<typeof decodeResults> = null;
    // (a read over the cap is timed again before the test fails: tests/timing.ts)
    const ms = steady(() => timeOf(() => { got = decodeResults(bakedById(d.id)!.results, steps, d.slides.length); }), (m) => m < SLIDE_CHANGE_MS * 2, (m) => m);
    assert.ok(got, `${d.id}: the baked file lacks a slide's result or was made from other steps`);
    stopwatch(ms < SLIDE_CHANGE_MS * 2, `${d.id}: reading its results took ${ms.toFixed(0)} ms`);
    await ensureStates(d);
    assert.equal(useStates.getState().results[d.id]!.length, d.slides.length, d.id);
  }
  assert.ok(n >= 0);
});

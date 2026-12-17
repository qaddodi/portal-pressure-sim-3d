// The healthy 40 s bedside rest is baked (scripts/gen-rest.mjs, src/engine/rest-baked.json) and handed to the worker at its start (src/engine/rest.ts), so no worker start runs 2,000 steps of a healthy
// model (1.5 to 2 s on a phone, twice with the second engine: review 16 Dec, PERF-05). Pinned: a start from the bake runs 2,000 steps fewer, posts the same healthyProfile answer as the live run, and the
// baked data IS the pinned engine's live run (a pin move without `npm run repin` fails here, as tests/pin-stamps.test.ts says it should).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Engine } from '../src/engine/hales/portal/engine.js';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { handRest } from '../src/engine/rest.ts';
import { steady } from './timing.ts';

const baked = JSON.parse(readFileSync(new URL('../src/engine/rest-baked.json', import.meta.url), 'utf8'));
// (this file runs in a process of its own: nothing has made the rest yet when the first test starts)
test('a worker start from the baked rest runs no step of the 40 s, and answers healthyProfile from the bake', async () => {
  let steps = 0;
  const step = Engine.prototype.step;
  Engine.prototype.step = function (this: unknown, ...a: unknown[]) { steps++; return (step as (...x: unknown[]) => unknown).apply(this, a); };
  try {
    handRest();
    const out: Record<string, unknown>[] = [];
    const t = performance.now();
    const core = createCore((m: Record<string, unknown>) => { out.push(m); });
    const ms = performance.now() - t;
    const atStart = steps;
    await core.handle({ type: 'healthyProfile', reqId: 1 });
    core.dispose();
    assert.ok(atStart < 1000, `the start ran ${atStart} steps (a live start runs about 2,750: the 40 s rest is 2,000 of them)`);
    assert.equal(steps, atStart, 'healthyProfile runs no step');
    const h = out.find((m) => m.type === 'healthy') as { P: number[]; Q: number[]; D: number[]; metrics: unknown };
    assert.deepStrictEqual(h.P, baked.reading.P);
    assert.deepStrictEqual(h.metrics, baked.reading.metrics);
    // (a start over its budget is measured again, fresh, and the best judged: a CPU taken by a neighbour is not the code's time, tests/timing.ts)
    const best = steady(() => { const t2 = performance.now(), c2 = createCore(() => {}); const m = performance.now() - t2; c2.dispose(); return m; }, (m) => m < 400, (m) => m, 3);
    assert.ok(Math.min(ms, best) < 400, `createCore took ${ms.toFixed(0)} ms (best of three ${best.toFixed(0)}) from the bake`);
  } finally { Engine.prototype.step = step; }
});

test('the baked rest is the pinned engine\'s live run, to the last digit (through JSON)', async () => {
  const live = await import(new URL('../src/engine/hales/portal/bedside-rest.js', import.meta.url).href + '?live') as { bedsideRestData(): unknown };
  assert.deepStrictEqual(baked, JSON.parse(JSON.stringify(live.bedsideRestData())), 'src/engine/rest-baked.json is not the live rest: run `npm run repin` (or `node scripts/gen-rest.mjs`) and commit it');
});

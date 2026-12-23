// The healthy 40 s bedside rest is baked (scripts/gen-rest.mjs, src/engine/rest-baked.json) and handed to the worker at its start (src/engine/rest.ts), so no worker start runs 2,000 steps of a healthy
// model (1.5 to 2 s on a phone, twice with the second engine: review 16 Dec, PERF-05). Pinned: a start from the bake runs 2,000 steps fewer, posts the same healthyProfile answer as the live run, and the
// baked data IS the pinned engine's live run (a pin move without `npm run repin` fails here, as tests/pin-stamps.test.ts says it should).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Engine } from '../src/engine/hales/portal/engine.js';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { handRest } from '../src/engine/rest.ts';
import { steady, stopwatch } from './timing.ts';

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
    stopwatch(Math.min(ms, best) < 400, `createCore took ${ms.toFixed(0)} ms (best of three ${best.toFixed(0)}) from the bake`);
  } finally { Engine.prototype.step = step; }
});

test('the baked rest is the pinned engine\'s live run, to the last digit (through JSON)', async () => {
  const live = await import(new URL('../src/engine/hales/portal/bedside-rest.js', import.meta.url).href + '?live') as { bedsideRestData(): unknown };
  assert.deepStrictEqual(baked, JSON.parse(JSON.stringify(live.bedsideRestData())), 'src/engine/rest-baked.json is not the live rest: run `npm run repin` (or `node scripts/gen-rest.mjs`) and commit it');
});

test('a patient restored from a snapshot lives days in a worker that started from the bake (the kidney references the 40 s run made: Budd-Chiari slider, 18 Dec)', () => {
  // (a process of its own: any other load of a patient builds the references too)
  const code = `import { handRest } from ${JSON.stringify(new URL('../src/engine/rest.ts', import.meta.url).href)};
    import { Engine } from ${JSON.stringify(new URL('../src/engine/hales/portal/engine.js', import.meta.url).href)};
    handRest(); const e = new Engine(); e.restore(JSON.parse(process.argv[1]));
    const g = e.advanceDaySteps(1, { noRupture: true, silent: true }); for (let n = g.next(); !n.done; n = g.next());`;
  execFileSync(process.execPath, ['--experimental-strip-types', '--input-type=module', '-e', code, JSON.stringify(baked.snap)], { stdio: 'pipe', maxBuffer: 1 << 26 });
});

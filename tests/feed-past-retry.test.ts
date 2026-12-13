// A pane that asks for its past while the engine cannot give it (a restored state still being laid in, another ask in flight) used to be answered empty ONCE; a model at rest sends no frame to ask
// again on, so a Doppler that opened on a held patient stood at "Acquiring…" for good (the audit's capture of three Doppler slides, 13 Dec). `backfillRetry` asks again until it is answered.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bootEngine } from '../src/engine/boot.ts';
import type { WorkerLike } from '../src/engine/client.ts';
import { SampleFeed, CHANNELS } from '../src/ui/tests/feed.ts';

let refuse = 0;
const asked: number[] = [];
function past(secs: number): Record<string, number[]> {
  const o: Record<string, number[]> = { t: [] }; for (const k of CHANNELS) o[k] = [];
  for (let t = 3.02 - secs; t < 3.02 + 1e-9; t += 0.01) { o.t!.push(+t.toFixed(4)); for (const k of CHANNELS) o[k]!.push(k === 'ph' ? (t / 0.8) % 1 : 12); }
  return o;
}
const worker: WorkerLike = {
  onmessage: null,
  postMessage(msg) {
    const m = msg as { type: string; reqId: number; secs?: number };
    const reply = (x: unknown) => setTimeout(() => worker.onmessage?.({ data: { reqId: m.reqId, ...(x as object) } as never }), 0);
    if (m.type === 'preset') reply({ type: 'presetLoaded', params: {} });
    else if (m.type === 'healthyProfile') reply({ type: 'healthy', P: [], Q: [], metrics: {} });
    else if (m.type === 'history') { asked.push(m.secs!); reply({ type: 'history', samples: refuse-- > 0 ? null : past(m.secs!), t: 3.02 }); }
  },
};

test('a refused past is asked again until the engine gives it, and a record that already holds it asks nothing', async () => {
  await bootEngine(worker, 'csph');
  const f = new SampleFeed();
  refuse = 3; asked.length = 0;
  assert.equal(await f.backfillRetry(7, 20, 5), true);
  assert.equal(asked.length, 4, 'three refusals, then the past');
  assert.ok(f.last - f.t[0]! > 6.9, 'the record spans the ask');
  asked.length = 0;
  assert.equal(await f.backfillRetry(7, 20, 5), true);
  assert.equal(asked.length, 0, 'a record that holds the past is not asked for it');
});

test('it gives up after its tries, and when the record began again (a new patient asks for itself)', async () => {
  await bootEngine(worker, 'csph');
  const f = new SampleFeed();
  refuse = 1000; asked.length = 0;
  assert.equal(await f.backfillRetry(7, 4, 5), false);
  assert.equal(asked.length, 4);
  asked.length = 0;
  const p = f.backfillRetry(7, 50, 5);
  setTimeout(() => f.clear(), 12);
  assert.equal(await p, false);
  assert.ok(asked.length < 6, `stopped when the record began again (${asked.length} asks)`);
  refuse = 0;
});

test('the record says what the engine answered to its past, for the capture log (a strip that never fills names its cause)', async () => {
  await bootEngine(worker, 'csph');
  const f = new SampleFeed();
  assert.match(f.pastFacts(), /0 samples over 0 s, time one offset, past not asked, last answer none/);
  refuse = 1;
  await f.backfill(7);
  assert.match(f.pastFacts(), /last answer empty/);
  await f.backfill(7);
  assert.match(f.pastFacts(), /last answer landed/);
  assert.match(f.pastFacts(), /\d+ samples over 6\.9|\d+ samples over 7 s/);
  refuse = 0;
});

// A pane that asks for its past while the engine cannot give it (a restored state still being laid in, another ask in flight) used to be answered empty ONCE; a model at rest sends no frame to ask
// again on, so a Doppler that opened on a held patient stood at "Acquiring…" for good (the audit's capture of three Doppler slides, 13 Dec). `backfillRetry` asks again until it is answered.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bootEngine } from '../src/engine/boot.ts';
import type { WorkerLike } from '../src/engine/client.ts';
import { SampleFeed, CHANNELS } from '../src/ui/tests/feed.ts';

let refuse = 0, lag = 0;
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
    const reply = (x: unknown) => setTimeout(() => worker.onmessage?.({ data: { reqId: m.reqId, ...(x as object) } as never }), m.type === 'history' ? lag : 0);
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

// His capture of d34fa43a (13 Dec): Two inflows 9 stood at "Acquiring…" for 12.4 s, "0 samples over 0 s, past not asked, last answer empty". The past was asked only from a frame that brought samples; a model
// at rest (the slide's state put back, paused) sends one frame that begins the record again and carries none, and nothing asked after it.
const rest = { jump: true, clock: 'hemo', morphing: false, samples: null } as never;
const settle = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

test('a frame with no sample that begins the record again on a model at rest asks for the past', async () => {
  await bootEngine(worker, 'csph');
  const f = new SampleFeed();
  refuse = 0; lag = 0; asked.length = 0;
  f.want('doppler', 7);
  f.adopt(rest);
  await settle(40);
  assert.equal(asked.length, 1, 'the past was asked for on the frame that carried no sample');
  assert.ok(f.last - f.t[0]! > 6.9, 'the record holds it');
  assert.match(f.pastFacts(), /last answer landed/);
});

test('an instrument that opens after the record began asks for its past at once (no frame is coming on a model at rest)', async () => {
  await bootEngine(worker, 'csph');
  const f = new SampleFeed();
  refuse = 0; lag = 0; asked.length = 0;
  f.adopt(rest);
  await settle(20);
  assert.equal(asked.length, 0, 'nothing wants a past yet');
  f.want('doppler', 7);
  await settle(40);
  assert.equal(asked.length, 1);
  assert.ok(f.t.length > 0);
});

test('a record that began again while an ask was in flight is asked for again when that ask ends', async () => {
  await bootEngine(worker, 'csph');
  const f = new SampleFeed();
  refuse = 0; lag = 30; asked.length = 0;
  f.want('doppler', 7);
  f.adopt(rest);                 // ask 1, in flight for 30 ms
  await settle(5);
  f.adopt(rest);                 // the record begins again: the frame finds an ask under way and asks nothing
  await settle(120);
  assert.equal(asked.length, 2, 'the second record asked for itself once the first ask ended');
  assert.ok(f.last - f.t[0]! > 6.9);
  lag = 0;
});

test('the last frame was a morph (the slide\'s state put back): no frame comes after it, the watchdog asks for the past', async () => {
  await bootEngine(worker, 'csph');
  const f = new SampleFeed();
  refuse = 0; lag = 0; asked.length = 0;
  const release = f.want('doppler', 7);
  f.adopt({ jump: true, clock: 'hemo', morphing: true, samples: null } as never);
  assert.equal(asked.length, 0, 'a frame asks nothing while the model eases');
  await settle(260);
  assert.ok(asked.length >= 1, 'the watchdog asked on its own');
  assert.ok(f.t.length > 0 && f.last - f.t[0]! > 6.9, 'the record holds the past');
  release();
});

test('the watchdog stops when the instrument goes, and asks at most five times for a record the engine cannot fill', async () => {
  await bootEngine(worker, 'csph');
  const f = new SampleFeed();
  refuse = 1000; lag = 0; asked.length = 0;
  const release = f.want('doppler', 7);
  f.adopt({ jump: true, clock: 'hemo', morphing: true, samples: null } as never);
  release();
  await settle(150);
  assert.equal(asked.length, 0, 'nothing wants a past: nothing asked');
  refuse = 0;
});

test('a card that leaves after the next one came in does not take the next one\'s want with it (Variceal bleed 2 and 16: "past not asked" for 15 s)', async () => {
  await bootEngine(worker, 'csph');
  const f = new SampleFeed();
  refuse = 0; lag = 0; asked.length = 0;
  const leaving = f.want('beat-card', 16);
  const entering = f.want('beat-card', 16);   // (the new slide's card mounts before the old one's cleanup runs)
  leaving();
  f.adopt(rest);
  await settle(80);
  assert.ok(asked.length >= 1, 'the entering card\'s past is asked for');
  assert.ok(f.t.length > 0 && f.last - f.t[0]! > 15, 'the record holds it');
  entering();
  asked.length = 0;
  f.adopt(rest);
  await settle(40);
  assert.equal(asked.length, 0, 'nothing is wanted once the last card has gone');
});

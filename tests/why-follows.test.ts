// Bug hunt 4 Dec, S-3: Why? asked the worker once, when opened, and kept that answer under a live readout after a drug, a slider or another patient. While open it now follows the patient:
// a change fades the answer and asks again once the patient has held still.
import type { Params } from '../src/shared/params-type.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bootEngine } from '../src/engine/boot.ts';
import type { WorkerLike } from '../src/engine/client.ts';
import { setParams, useEngine, adoptFrame } from '../src/engine/store.ts';
import { openWhy, useWhy, WHY_REASK_MS } from '../src/ui/why/store.ts';
import { useShell } from '../src/ui/shell/store.ts';

let hvpg = 10, asks = 0, lag = 0;
const worker: WorkerLike = {
  onmessage: null,
  postMessage(msg) {
    const m = msg as { type: string; reqId: number };
    const reply = (x: unknown) => setTimeout(() => worker.onmessage?.({ data: { reqId: m.reqId, ...(x as object) } as never }), m.type === 'explain' ? lag : 0);
    if (m.type === 'preset') reply({ type: 'presetLoaded', params: {} });
    else if (m.type === 'healthyProfile') reply({ type: 'healthy', P: [], Q: [], metrics: {} });
    else if (m.type === 'explain') { asks++; reply({ result: { metric: 'hvpg', label: 'HVPG', unit: 'mmHg', total: hvpg, sentence: `HVPG is ${hvpg}.`, parts: [] } }); }
  },
};
const wait = (ms = 30) => new Promise((r) => setTimeout(r, ms));
const frame = (v: number) => ({ P: [], Pf: [], Q: [], Qf: [], D: [], metrics: { hvpg: v } }) as never;

test('S-3: an open Why? follows the patient: a change fades the answer, and the new answer lands once the patient holds still; closed, it asks nothing', async () => {
  await bootEngine(worker, 'csph');
  adoptFrame(frame(10));
  await openWhy('hvpg');
  await wait();
  assert.equal(useWhy.getState().result?.total, 10);
  assert.equal(asks, 1);
  // a drug: the settings change and the number moves
  hvpg = 14.2;
  setParams({ carvedilol: 1 } as object as Params);
  adoptFrame(frame(14.2));
  assert.equal(useWhy.getState().stale, true, 'the old answer is faded at once');
  assert.equal(useWhy.getState().result?.total, 10, 'and stays until the new one lands');
  await wait(WHY_REASK_MS + 80);
  assert.equal(useWhy.getState().result?.total, 14.2, 'the answer is the live number\'s');
  assert.equal(useWhy.getState().stale, false);
  assert.equal(asks, 2, 'asked once for the change, not once a frame');
  // another patient
  hvpg = 4;
  useEngine.setState({ presetId: 'healthy' });
  await wait(WHY_REASK_MS + 80);
  assert.equal(useWhy.getState().result?.total, 4);
  // closed: nothing more is asked
  useShell.getState().closePanel('why');
  const n = asks;
  setParams({ carvedilol: 0 } as object as Params); adoptFrame(frame(7));
  await wait(WHY_REASK_MS + 80);
  assert.equal(asks, n);
});

test('E-6: switching the metric while a re-ask is pending drops that re-ask, so the new metric\'s answer is the one that lands (19 Dec review)', async () => {
  useShell.getState().closePanel('why');
  hvpg = 10;
  await openWhy('hvpg');
  await wait();
  // the patient moves: a re-ask of 'hvpg' is now waiting out WHY_REASK_MS
  setParams({ carvedilol: 1 } as object as Params);
  adoptFrame(frame(11));
  // the person asks about another number before it fires, and the worker is slower than the wait
  lag = WHY_REASK_MS + 60;
  void openWhy('other');
  await wait(2 * WHY_REASK_MS + 200);
  lag = 0;
  assert.equal(useWhy.getState().metric, 'other');
  assert.equal(useWhy.getState().state, 'ready', 'not "Calculating" for ever');
  useShell.getState().closePanel('why');
});

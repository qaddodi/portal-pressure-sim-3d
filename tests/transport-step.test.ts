// The play bar's step (app review I-19, 3 Dec 2026): one press moves the model one fixed step of the clock the play bar runs and leaves it paused, whatever the
// speed and however slow the page. It used to run the model for 60 ms of page time, so the step grew with the speed and shrank on a slow device; now it is the
// engine's own `step` (STEP_HEMO_S model seconds at the bedside). The real host, through the app's own client and transport.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bootEngine } from '../src/engine/boot.ts';
import { live } from '../src/engine/store.ts';
import { play, setSpeed, step } from '../src/ui/shell/transport.ts';
import { createAppCore } from './helpers/app-worker.ts';
import { STEP_HEMO_S } from '../src/engine/hales/host/worker-core.js';
import type { WorkerLike } from '../src/engine/client.ts';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

test('a step is STEP_HEMO_S of model time at every speed, and leaves the model paused', async () => {
  const w: WorkerLike = {
    onmessage: null,
    postMessage(msg) { setTimeout(() => { void core.handle(msg as never); }, 0); },
    terminate() { core.dispose(); },
  };
  const core = createAppCore((m: unknown) => { setTimeout(() => w.onmessage?.({ data: m as never }), 0); });
  const e = core.engine as () => { t: number };
  try {
    await bootEngine(w, 'healthy');
    await wait(200);
    for (const speed of [0.25, 1, 4]) {
      setSpeed(speed, false); play(true);
      await wait(150);
      const t0 = e().t;
      step();
      await wait(150);
      const moved = e().t - t0;
      // (the step pauses first: anything the clock ran between the read and the step's arrival is the one tick at most, at this speed)
      assert.equal(live.frame?.running, false, `${speed}x: paused after the step`);
      const t1 = e().t;
      step();
      await wait(150);
      assert.ok(Math.abs(e().t - t1 - STEP_HEMO_S) < 1e-6, `${speed}x: a step from paused moves exactly ${STEP_HEMO_S} s (moved ${(e().t - t1).toFixed(4)})`);
      assert.ok(moved >= STEP_HEMO_S - 1e-6, `${speed}x: a step from running moves at least the step`);
    }
  } finally { w.terminate?.(); }
});

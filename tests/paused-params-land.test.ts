// A parameter change made while the model is paused must reach the figure (13 Dec, the audit capture of TIPS complete 2, "No stent"): the cards said 16.6 mmHg and no stent while the figure still drew the
// 8 mm stent and its "TIPS 8 mm" label. ROOT CAUSE: the worker eases a live change over MODEL time (engine.easeParams) and a paused model takes no steps, so the eased change never landed: node, the engine's
// stent width 8.00 after 1.5 s paused (its params still `on`), 0.00 after the same wait running. The play bar's pause and the snapshot's pinned moment are both a paused model. `sendParams` (the one
// way the page changes parameters, rule raw-setparams) now settles a change made while the model is paused.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { bootEngine, engine } from '../src/engine/boot.ts';
import { sendParams, modelPaused } from '../src/engine/params-send.ts';
import { live, patient } from '../src/engine/store.ts';
import { stentOpen } from '../src/engine/hales/portal/stent-ease.js';
import { indexOf } from '../src/engine/vessel-data.ts';
import './device-clock.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import { StentDevice } from '../src/scene/devices/stent/stent-device.ts';
import type { WorkerLike } from '../src/engine/client.ts';

function inThread(): WorkerLike {
  const w: WorkerLike = {
    onmessage: null,
    postMessage(msg) { setTimeout(() => { void core.handle(msg as never); }, 0); },
    terminate() { core.dispose(); },
  };
  const core = createCore((m: unknown) => { setTimeout(() => w.onmessage?.({ data: m as never }), 0); });
  return w;
}
const k = indexOf('TIPS');
const until = async (ok: () => boolean, ms = 4000): Promise<boolean> => { const t0 = Date.now(); while (!ok()) { if (Date.now() - t0 > ms) return false; await new Promise((r) => setTimeout(r, 15)); } return true; };
const tipsOpen = (): boolean => stentOpen(live.frame as never, k);

test('a "No stent" change lands in the engine\'s frame and the figure\'s stent goes, on a paused model and on a running one', async () => {
  await bootEngine(inThread(), 'healthy');
  const stent = new StentDevice('TIPS', createShared());
  try {
    for (const paused of [true, false]) {
      // (the stent in, then the model paused or running, then what the page's Compare button sends: eased, not settled)
      sendParams({ tips: { on: true, d: 8 } }, { settle: true });
      assert.ok(await until(() => tipsOpen()), 'the stent is in');
      stent.sync(live.frame as never, patient.params as never, true);
      assert.equal(stent.goal, 1, 'the figure draws the stent');
      engine().send({ type: 'run', running: !paused });
      assert.ok(await until(() => live.frame?.running === !paused), `the model is ${paused ? 'paused' : 'running'}`);
      assert.equal(modelPaused(), paused);
      sendParams({ tips: { on: false } }, { settle: false, ease: 700 });
      assert.ok(await until(() => !tipsOpen()), `${paused ? 'paused' : 'running'}: the frame's stent width falls under 3 mm (D ${live.frame?.D[k]})`);
      assert.equal((patient.params as { tips: { on: boolean } }).tips.on, false);
      stent.sync(live.frame as never, patient.params as never, true);
      assert.equal(stent.goal, 0, `${paused ? 'paused' : 'running'}: the figure draws no TIPS stent`);
    }
  } finally { engine().dispose(); }
});

test('modelPaused reads the live model only: no frame is not paused', () => {
  const was = live.frame; live.frame = null;
  try { assert.equal(modelPaused(), false); } finally { live.frame = was; }
});

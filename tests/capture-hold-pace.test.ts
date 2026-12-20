// The capture keeps a held control (Hold to strain) down for the model's seconds, not for four real ones: the model runs at a faster pace meanwhile (host-press.ts HOLD_PACE).
// That is only the same model if the worker's steps are the same size at that pace as at the page's own pace of one (worker-core.js hemoStep: one size at every pace since 19 Dec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOLD_PACE } from '../src/debug/snapshot/hold-pace.ts';

test('the held model\'s pace takes steps of the size the page\'s own pace takes (the pulse and the bedside clock)', async () => {
  const core: Record<string, unknown> = await import('../src/engine/hales/host/worker-core.js');
  const hemoStep = core.hemoStep as (pulse: boolean, speed?: number) => number;
  assert.ok(HOLD_PACE > 1, 'faster than one: the wait is shorter');
  for (const pulse of [true, false]) assert.equal(hemoStep(pulse, HOLD_PACE), hemoStep(pulse, 1), `pulse ${pulse}`);
});

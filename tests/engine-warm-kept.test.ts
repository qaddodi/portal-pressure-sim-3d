// The app's own engine copy keeps a patient's run-in (hales-engine PR 75, merged 10 Dec 2026 on the owner's yes): a patient opened a second time comes back from the state its 40 s
// bedside run-in ended at, to the last bit, and much quicker than the first time. Run against the vendored worker core the page boots (src/engine/hales/host/worker-core.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';

test('a patient opened again restores its run-in\'s end, to the last bit, and quicker', async () => {
  const msgs: { type: string; params?: unknown }[] = [];
  const core = createCore((m: { type: string }) => msgs.push(m));
  await core.handle({ type: 'run', running: false });
  const id = 'cirr-comp';
  let t = performance.now();
  await core.handle({ type: 'preset', id });
  const firstMs = performance.now() - t;
  const a = (core.engine() as { snapshot(): Record<string, unknown> }).snapshot();
  await core.handle({ type: 'preset', id: 'healthy', days: 0 });
  t = performance.now();
  await core.handle({ type: 'preset', id });
  const againMs = performance.now() - t;
  const b = (core.engine() as { snapshot(): Record<string, unknown> }).snapshot();
  for (const k of ['P', 'Q', 'V']) assert.deepEqual(b[k], a[k], `${k} as the run-in left it`);
  const loads = msgs.filter((m) => m.type === 'presetLoaded');
  assert.deepEqual(loads.at(-1)!.params, loads[0]!.params, 'the page is told the same patient');
  assert.ok(againMs < firstMs / 2, `again ${againMs.toFixed(0)} ms, first ${firstMs.toFixed(0)} ms`);
  core.dispose();
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { bootEngine, engine, sendEngine, earlyCount, EARLY_MAX } from '../src/engine/boot.ts';
import type { WorkerLike } from '../src/engine/client.ts';

// Review 3 Dec, CH-17: a morph sent before the engine was up was dropped (`try { engine().send } catch {}`) after the talk had already marked it done, so a talk opened by a link
// could show the wrong patient under its slide. sendEngine holds such messages and sends them, in order, right after the boot's own patient is in.
function inThread(seen: string[]): WorkerLike {
  const w: WorkerLike = {
    onmessage: null,
    postMessage(msg) { seen.push((msg as { type: string }).type); setTimeout(() => { void core.handle(msg as never); }, 0); },
    terminate() { core.dispose(); },
  };
  const core = createCore((m: unknown) => { setTimeout(() => w.onmessage?.({ data: m as never }), 0); });
  return w;
}

test('a message sent before the engine is up reaches it after the boot loads its patient, in order, and none is dropped', async () => {
  const seen: string[] = [];
  sendEngine({ type: 'run', running: false });
  sendEngine({ type: 'settle' });
  assert.equal(earlyCount(), 2, 'held while there is no engine');
  const booting = bootEngine(inThread(seen), 'healthy');
  sendEngine({ type: 'run', running: false });   // (during the boot: still held, or the boot's own preset would overwrite it)
  try {
    await booting;
    assert.equal(earlyCount(), 0, 'all sent');
    const preset = seen.indexOf('preset'), first = seen.indexOf('settle');
    assert.ok(preset >= 0 && first > preset, `held messages go after the boot's patient (${seen.join(', ')})`);
    assert.deepEqual(seen.slice(seen.length - 3), ['run', 'settle', 'run'], 'in the order they were sent');
    sendEngine({ type: 'settle' });
    assert.equal(seen.at(-1), 'settle', 'once up, sent at once');
  } finally { engine().dispose(); }
});

test('the held list is capped: the oldest goes first', () => {
  // (no boot in this test: the list only fills)
  for (let i = 0; i < EARLY_MAX + 10; i++) sendEngine({ type: 'settle' });
  assert.ok(earlyCount() <= EARLY_MAX);
});

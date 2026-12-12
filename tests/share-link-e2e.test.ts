// A shared link on the real page code (12 Dec 2026 outside review, H1, H2, H3): the engine's own core runs on this thread, the link goes through the real address handler, the real stores and the
// real patient loader. (tests/eng-review-12dec.test.ts holds the same rules one piece at a time; this is the whole path.)
//  H2: a link whose patient has to be saved first, then a patient chosen by hand before it lands: the hand's choice is on screen, and the link's settings, view and camera never land
//  H1: at 12 saved patients, a link for a patient this device does not hold opens nothing and leaves the saved list byte for byte as it was
import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, String(v)); }, removeItem: (k: string) => { mem.delete(k); } };

const { bootEngine } = await import('../src/engine/boot.ts');
const { useEngine } = await import('../src/engine/store.ts');
const { createCore } = await import('../src/engine/hales/host/worker-core.js');
const { loadPatient } = await import('../src/ui/patients/index.ts');
const { useShell } = await import('../src/ui/shell/store.ts');
const { openSharedFromAddress } = await import('../src/ui/shell/share-wire.ts');
const { encodeShare } = await import('../src/ui/deck/from2d/share-link.js');
const { saveYours, readYours } = await import('../src/ui/readings/copied/yours-store.copied.js');
const { yoursRecord, YOURS_MAX } = await import('../src/engine/hales/portal/yours.js');
const { SHARE_WORDS } = await import('../src/ui/shell/share.ts');
import type { WorkerLike } from '../src/engine/client.ts';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
function engine(): WorkerLike {
  const w: WorkerLike = { onmessage: null, onerror: null, postMessage(msg) { setTimeout(() => { void core.handle(msg as never); }, 0); }, terminate() { core.dispose(); } };
  const core = createCore((m: unknown) => { setTimeout(() => w.onmessage?.({ data: m as never }), 0); });
  return w;
}
const RECIPE = { f: 'sinus', p: { sinus: 0.97 } };
const linkTo = (o: object): string => `#s=${encodeShare({ v: 1, ...o })}`;

test('H2 end to end: a link that has to save its patient first does not replace a patient chosen by hand meanwhile', async () => {
  mem.clear();
  await bootEngine(engine(), 'healthy');
  assert.equal(await loadPatient('healthy', { as: 'quiet' }), true);
  const rec = yoursRecord(RECIPE.f, RECIPE.p, {}, 0)!;
  const link = openSharedFromAddress(linkTo({ preset: rec.id, y: { v: 1, ...RECIPE }, params: { cirrhosis: 0.3 }, view: 'circuit' }));
  const hand = loadPatient('cirr-decomp-tips');   // chosen by hand while the link is still saving its patient
  assert.equal(await hand, true);
  await link; await wait(300);
  assert.equal(useEngine.getState().presetId, 'cirr-decomp-tips', 'the patient chosen last is the one on screen');
  assert.equal(useShell.getState().patientId, 'cirr-decomp-tips');
  assert.notEqual(useShell.getState().view, 'circuit', 'the older link\'s view never landed');
});

test('H1 end to end: a full list is left as it was by a link for a patient this device does not hold', async () => {
  mem.clear();
  for (let i = 0; i < YOURS_MAX; i++) saveYours('sinus', { sinus: 0.1 + i * 0.07 }, { hvpg: 8 + i });
  const before = [...mem.entries()].join('|'), oldest = readYours().at(-1);
  await bootEngine(engine(), 'healthy');
  assert.equal(await loadPatient('healthy', { as: 'quiet' }), true);
  const rec = yoursRecord(RECIPE.f, RECIPE.p, {}, 0)!;
  await openSharedFromAddress(linkTo({ preset: rec.id, y: { v: 1, ...RECIPE }, params: { cirrhosis: 0.3 } }));
  await wait(200);
  assert.equal([...mem.entries()].join('|'), before, 'storage is byte for byte as it was');
  assert.ok(readYours().some((r: { id: string }) => r.id === oldest.id));
  assert.equal(useEngine.getState().presetId, 'healthy', 'nothing opened');
  assert.equal(useShell.getState().toast?.text, SHARE_WORDS.listFull);
});

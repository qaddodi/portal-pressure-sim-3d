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
const { createAppCore } = await import('./helpers/app-worker.ts');
const { loadPatient } = await import('../src/ui/patients/index.ts');
const { useShell } = await import('../src/ui/shell/store.ts');
const { openSharedFromAddress } = await import('../src/ui/shell/share-wire.ts');
const { encodeShare } = await import('../src/ui/deck/kit/share-link.js');
const { saveYours, readYours } = await import('../src/ui/readings/kit/yours-store.js');
const { yoursRecord, YOURS_MAX } = await import('../src/engine/hales/portal/yours.js');
const { SHARE_WORDS, shareUrl, readShare } = await import('../src/ui/shell/share.ts');
const { shareNow } = await import('../src/ui/shell/share-wire.ts');
const { openHistory } = await import('../src/ui/histories/open.ts');
const { timeline } = await import('../src/ui/timeline/index.ts');
const { updateParams } = await import('../src/ui/action/params.ts');
const { replayAction } = await import('../src/ui/action/send.ts');
const { engine: engineNow, latest } = await import('../src/engine/index.ts');
import type { WorkerLike } from '../src/engine/client.ts';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const booted: WorkerLike[] = [];
function engine(): WorkerLike {
  const w: WorkerLike = { onmessage: null, onerror: null, postMessage(msg) { setTimeout(() => { void core.handle(msg as never); }, 0); }, terminate() { core.dispose(); } };
  booted.push(w);
  const core = createAppCore((m: unknown) => { setTimeout(() => w.onmessage?.({ data: m as never }), 0); });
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

test('a model patient\'s link reopens the patient on their day, with the history and what was done to them', async () => {
  mem.clear();
  for (const w of booted) w.terminate?.();   // (the engines of the tests above would go on posting their own patient's frames)
  await bootEngine(engine(), 'healthy');
  const read = async () => ((await engineNow().request({ type: 'snapshot' })) as unknown as { snap: { day: number; params: { drugs: Record<string, unknown> } } }).snap;
  const hvpg = async () => (await wait(200), latest.frame!.metrics.hvpg as number);
  const doneTo = () => timeline.entries().filter((e) => e.kind === 'change').map((e) => `${e.day} ${e.action ? 'action' : 'change'}`);
  // the learner: the ascites course as it stands today, then carvedilol, a month, a tap, another month
  assert.equal(await openHistory('hist-ascites', { as: 'quiet' }), true);
  const today = (await read()).day;
  updateParams((p) => { p.drugs.carvedilol = true; }, { label: 'Carvedilol' }); timeline.noteChange('Carvedilol'); timeline.flush();
  timeline.jump(30, '1 month', true);
  await read();
  replayAction({ kind: 'paracentesis', mL: 3000, albumin: true });
  timeline.jump(30, '1 month', true);
  const sent = await read();
  assert.equal(sent.day, today + 60);
  const before = { hvpg: await hvpg(), done: doneTo() };
  const link = new URL(shareUrl(shareNow(), 'https://example.org/preview/')).hash;

  assert.equal(await loadPatient('healthy', { as: 'quiet' }), true);
  assert.equal(await openSharedFromAddress(link), true);
  const got = await read();
  assert.equal(useEngine.getState().presetId, 'hist-ascites', 'the model patient, not the preset they began from');
  assert.equal(got.day, sent.day);
  assert.equal(got.params.drugs.carvedilol, true);
  assert.deepEqual(doneTo(), before.done, 'History reads the same');
  const after = await hvpg();
  assert.ok(Math.abs(after - before.hvpg) < 0.5, `HVPG ${after} against ${before.hvpg}`);
  // and the link made from the reopened patient says the same course
  assert.deepEqual(readShare(new URL(shareUrl(shareNow(), 'https://e.org/')).hash, ['healthy'])?.course, readShare(link, ['healthy'])?.course);
});

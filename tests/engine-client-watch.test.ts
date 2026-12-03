// Review 3 Dec, items 5 and 8: a worker that never answers rejects its waiting requests (the page says the engine stalled and never hangs); a frame built for the patient being left never puts that
// patient's parameters over the new one's; the page tells the engine when it is hidden and when it has painted.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EngineClient, linkPage, type WorkerLike } from '../src/engine/client.ts';
import { adoptFrame, patient, setParams, resetParamsRev } from '../src/engine/store.ts';

function fakeWorker() {
  const sent: Array<{ type: string; reqId?: number; [k: string]: unknown }> = [];
  const w: WorkerLike & { sent: typeof sent; say(m: unknown): void } = {
    sent, onmessage: null,
    postMessage(m) { sent.push(m as never); },
    say(m) { w.onmessage?.({ data: m as never }); },
  };
  return w;
}
/** A hand-turned clock for the watchdog: `tick(ms)` moves time and fires what is due. */
function fakeTimers() {
  let now = 0, n = 0; const live = new Map<number, { at: number; fn: () => void }>();
  return {
    after(fn: () => void, ms: number) { const id = ++n; live.set(id, { at: now + ms, fn }); return () => { live.delete(id); }; },
    tick(ms: number) { now += ms; for (const [id, t] of [...live]) if (t.at <= now) { live.delete(id); t.fn(); } },
    pending: () => live.size,
  };
}

test('a worker that never answers: the waiting request rejects after the stall time, the page is told, and the next sign of life clears it', async () => {
  const w = fakeWorker(), t = fakeTimers(), told: boolean[] = [];
  const c = new EngineClient(w, { onFrame() {}, onCrash() {}, after: t.after, stallMs: 1000, onStall: (s) => told.push(s) });
  const p = c.request({ type: 'metrics' } as never);
  const seen = p.then(() => 'answered', (e: Error) => e.message);
  t.tick(999); assert.deepEqual(told, [], 'not yet');
  t.tick(2);
  assert.match(await seen, /did not answer/);
  assert.deepEqual(told, [true]);
  w.say({ type: 'frame' } as never);
  assert.deepEqual(told, [true, false], 'a message from the worker clears the stall');
  assert.equal(t.pending(), 0, 'nothing waits, so nothing is watched');
});

test('a worker that answers is never timed out, and a message restarts the silence clock', async () => {
  const w = fakeWorker(), t = fakeTimers();
  const c = new EngineClient(w, { onFrame() {}, onCrash() {}, after: t.after, stallMs: 1000 });
  const p = c.request<{ type: 'metrics'; reqId: number } & never>({ type: 'metrics' } as never);
  t.tick(900); w.say({ type: 'frame' } as never); t.tick(900);
  w.say({ type: 'metrics', reqId: w.sent[0]!.reqId } as never);
  assert.equal((await p as { type: string }).type, 'metrics');
  assert.equal(t.pending(), 0);
});

test('a sequence that keeps posting steps is not stalled; one that goes silent is', async () => {
  const w = fakeWorker(), t = fakeTimers();
  const c = new EngineClient(w, { onFrame() {}, onCrash() {}, after: t.after, stallMs: 1000 });
  const p = c.sequence([{}, {}]).then(() => 'done', (e: Error) => e.message);
  const id = w.sent[0]!.reqId;
  t.tick(800); w.say({ type: 'seqStep', reqId: id, i: 0, fp: {}, params: {} } as never);
  t.tick(800); w.say({ type: 'seqStep', reqId: id, i: 1, fp: {}, params: {} } as never);
  t.tick(2000);
  assert.match(await p, /did not answer/);
});

test('switching A then B fast: a frame in flight for A never lands A\'s parameters over B\'s', async () => {
  const w = fakeWorker();
  let pageParams: unknown = null;
  const c = new EngineClient(w, { onFrame(f) { adoptFrame(f, c.switching); pageParams = patient.params; }, onCrash() {} });
  resetParamsRev();
  const a = c.request({ type: 'preset', id: 'A' } as never), b = c.request({ type: 'preset', id: 'B' } as never);
  assert.equal(c.switching, true);
  const frame = (id: string) => ({ type: 'frame', params: { who: id }, metrics: {} }) as never;
  w.say(frame('A'));                     // built before the worker took either switch
  assert.notDeepEqual(patient.params, { who: 'A' }, 'A\'s frame in flight does not land its parameters');
  w.say({ type: 'presetLoaded', id: 'A', params: { who: 'A' }, reqId: w.sent[0]!.reqId } as never);
  assert.equal(c.switching, true, 'B is still being asked');
  w.say(frame('A'));
  assert.notDeepEqual(patient.params, { who: 'A' });
  w.say({ type: 'presetLoaded', id: 'B', params: { who: 'B' }, reqId: w.sent[1]!.reqId } as never);
  await Promise.all([a, b]);
  assert.equal(c.switching, false);
  setParams({ who: 'B' });               // (loadPatient lands the answer's own parameters)
  w.say(frame('B'));
  assert.deepEqual(pageParams, { who: 'B' }, 'frames after both answers carry on as before');
});

test('a refused switch is no longer pending', async () => {
  const w = fakeWorker();
  const c = new EngineClient(w, { onFrame() {}, onCrash() {} });
  const p = c.request({ type: 'preset', id: 'A' } as never).catch((e: Error) => e.message);
  w.say({ type: 'error', message: 'no such patient', reqId: w.sent[0]!.reqId } as never);
  assert.equal(await p, 'no such patient');
  assert.equal(c.switching, false);
});

function fakePage(state = 'visible') {
  const l = new Map<string, Set<(e: unknown) => void>>();
  return {
    visibilityState: state,
    addEventListener(t: string, fn: (e: unknown) => void) { (l.get(t) ?? l.set(t, new Set()).get(t)!).add(fn); },
    removeEventListener(t: string, fn: (e: unknown) => void) { l.get(t)?.delete(fn); },
    fire(t: string) { for (const fn of l.get(t) ?? []) fn({}); },
    count: () => [...l.values()].reduce((n, s) => n + s.size, 0),
  };
}

test('the page tells the engine when it is hidden and shown, on visibilitychange and pagehide, and the engine stops ticking', () => {
  const sent: Array<{ type: string; [k: string]: unknown }> = [], doc = fakePage(), win = fakePage();
  const link = linkPage((m) => sent.push(m as never), doc, win, () => {});
  assert.deepEqual(sent, [{ type: 'ackPaint', on: true }], 'a visible page says only that it acknowledges paints');
  doc.visibilityState = 'hidden'; doc.fire('visibilitychange');
  doc.fire('visibilitychange');   // (a repeat is not said twice)
  assert.deepEqual(sent.filter((m) => m.type === 'visibility'), [{ type: 'visibility', visible: false }]);
  doc.visibilityState = 'visible'; doc.fire('visibilitychange');
  win.fire('pagehide'); win.fire('pageshow');
  assert.deepEqual(sent.filter((m) => m.type === 'visibility').map((m) => (m as { visible?: unknown }).visible), [false, true, false, true]);
  link.dispose();
  assert.equal(doc.count() + win.count(), 0, 'listeners are removed');
});

test('a page that opens hidden says so at once; `painted` goes once per drawn frame, after the clock\'s paint', () => {
  const sent: Array<{ type: string; [k: string]: unknown }> = [];
  const later: Array<() => void> = [];
  const link = linkPage((m) => sent.push(m as never), fakePage('hidden'), fakePage(), (fn) => later.push(fn));
  assert.deepEqual(sent.map((m) => m.type), ['visibility', 'ackPaint']);
  link.framed(); link.framed(); link.framed();
  assert.equal(later.length, 1, 'three frames before one paint ask for one acknowledgement');
  later[0]!();
  assert.equal(sent.filter((m) => m.type === 'painted').length, 1);
  link.framed(); assert.equal(later.length, 2);
});

test('the real host stops ticking and posting when it is told the page is hidden, and starts again when shown', async () => {
  const { createCore } = await import('../src/engine/hales/host/worker-core.js');
  const got: Array<{ type: string; ticking?: boolean; visible?: boolean; reqId?: number }> = [];
  const core = createCore((m: never) => got.push(m));
  await core.handle({ type: 'init' });
  await core.handle({ type: 'preset', id: 'healthy', reqId: 1 });
  await core.handle({ type: 'run', running: true });
  const stats = async (id: number) => { await core.handle({ type: 'perfStats', reqId: id }); return got.find((m) => m.type === 'perfStats' && m.reqId === id)!; };
  assert.equal((await stats(2)).ticking, true, 'a visible running host ticks');
  await core.handle({ type: 'visibility', visible: false });
  const s = await stats(3);
  assert.deepEqual([s.visible, s.ticking], [false, false], 'a hidden host does not tick');
  const before = got.filter((m) => m.type === 'frame').length;
  await new Promise((r) => setTimeout(r, 250));
  assert.equal(got.filter((m) => m.type === 'frame').length, before, 'and posts no frame while hidden');
  await core.handle({ type: 'visibility', visible: true });
  assert.equal((await stats(4)).ticking, true, 'shown again, it ticks');
  core.dispose();
});

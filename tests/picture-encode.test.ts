// The audit capture's picture encoder (picture-encode.ts), driven with a stand-in worker: pictures go to the worker once it says it is ready, the page encodes them before that and
// wherever the browser has no worker, a worker that fails ends its use, and the canvas is copied inside the call (`taken`) before anything can change it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CanvasEncoder, type EncodeWorkerLike, type EncoderDeps } from '../src/ui/capture/picture-encode.ts';

type Msg = { id: number; bitmap: unknown; type: string; quality?: number };
function fakeWorker(): EncodeWorkerLike & { sent: Msg[]; said(m: object): void; terminated: number } {
  const w: EncodeWorkerLike & { sent: Msg[]; said(m: object): void; terminated: number } = {
    sent: [], terminated: 0, onmessage: null, onerror: null,
    postMessage(m) { w.sent.push(m as Msg); },
    said(m) { w.onmessage?.({ data: m } as MessageEvent); },
    terminate() { w.terminated++; },
  };
  return w;
}
const deps = (w: EncodeWorkerLike | null, log: string[] = []): EncoderDeps<string> => ({
  make: () => w,
  bitmapOf: async (c) => { log.push(`copy ${c}`); return `bitmap of ${c}` as unknown as ImageBitmap; },
  fallback: async (c, type) => { log.push(`page ${c} ${type}`); return new Uint8Array([9]); },
});
const flush = (): Promise<void> => new Promise((ok) => setTimeout(ok, 0));

test('before the worker is ready a picture is encoded on the page, after it the worker takes it', async () => {
  const w = fakeWorker(), log: string[] = [], e = new CanvasEncoder<string>(deps(w, log));
  const a = e.encode('one', 'image/jpeg', 0.85);
  assert.deepEqual([...(await a.bytes)!], [9]);
  w.said({ ready: true });
  const b = e.encode('two', 'image/jpeg', 0.85);
  await b.taken;
  assert.equal(w.sent.length, 1);
  assert.equal(w.sent[0]!.type, 'image/jpeg');
  assert.equal(w.sent[0]!.quality, 0.85);
  assert.equal(w.sent[0]!.bitmap, 'bitmap of two');
  w.said({ id: w.sent[0]!.id, bytes: new Uint8Array([1, 2, 3]) });
  assert.deepEqual([...(await b.bytes)!], [1, 2, 3]);
  assert.deepEqual(e.used, { worker: 1, page: 1 });
});

test('the canvas is copied inside the call, and `taken` says when it may be changed', async () => {
  const w = fakeWorker(), log: string[] = [], e = new CanvasEncoder<string>(deps(w, log));
  e.warm(); w.said({ ready: true });
  const x = e.encode('canvas', 'image/png');
  assert.deepEqual(log, ['copy canvas']);   // (the copy was asked for in the same step, not a task later)
  await x.taken;
  assert.equal(w.sent[0]!.quality, undefined);
});

test('no worker in the browser: every picture is encoded on the page, as before', async () => {
  const log: string[] = [], e = new CanvasEncoder<string>(deps(null, log));
  const x = e.encode('c', 'image/jpeg', 0.85);
  assert.deepEqual([...(await x.bytes)!], [9]);
  await x.taken;
  assert.deepEqual(e.used, { worker: 0, page: 1 });
});

test('a worker that says it cannot encode is not used and is let go', async () => {
  const w = fakeWorker(), e = new CanvasEncoder<string>(deps(w));
  e.warm(); w.said({ ready: false });
  assert.equal(w.terminated, 1);
  const x = e.encode('c', 'image/jpeg');
  assert.deepEqual([...(await x.bytes)!], [9]);
  assert.equal(w.sent.length, 0);
});

test('a picture the worker fails on ends its use: that one has no bytes, the next are made on the page', async () => {
  const w = fakeWorker(), e = new CanvasEncoder<string>(deps(w));
  e.warm(); w.said({ ready: true });
  const a = e.encode('a', 'image/jpeg'), b = e.encode('b', 'image/jpeg');
  await flush();
  w.said({ id: w.sent[0]!.id, error: 'no original context in the worker' });
  assert.equal(await a.bytes, null);
  assert.equal(await b.bytes, null);   // (every picture still in the worker's hands is given up with it)
  assert.equal(w.terminated, 1);
  const c = e.encode('c', 'image/jpeg');
  assert.deepEqual([...(await c.bytes)!], [9]);
});

test('a worker that errors is let go and its pictures are given up', async () => {
  const w = fakeWorker(), e = new CanvasEncoder<string>(deps(w));
  e.warm(); w.said({ ready: true });
  const a = e.encode('a', 'image/png');
  await a.taken;
  w.onerror?.({} as ErrorEvent);
  assert.equal(await a.bytes, null);
  const b = e.encode('b', 'image/png');
  assert.deepEqual([...(await b.bytes)!], [9]);
});

test('a browser that will not copy the canvas gets that picture encoded on the page', async () => {
  const w = fakeWorker(), log: string[] = [];
  const d = deps(w, log); d.bitmapOf = async () => { throw new Error('refused'); };
  const e = new CanvasEncoder<string>(d);
  e.warm(); w.said({ ready: true });
  const x = e.encode('c', 'image/jpeg');
  await x.taken;
  assert.deepEqual([...(await x.bytes)!], [9]);
  assert.equal(w.sent.length, 0);
  assert.deepEqual(e.used, { worker: 0, page: 1 });
});

test('`settled` ends when the worker says it is ready, at once when it already has, and at once where there is no worker', async () => {
  const w = fakeWorker(), e = new CanvasEncoder<string>(deps(w));
  let done = false;
  const p = e.settled().then(() => { done = true; });
  await flush();
  assert.equal(done, false);   // (the worker is still loading)
  w.said({ ready: true });
  await p;
  assert.equal(done, true);
  await e.settled();   // (already ready)
  const none = new CanvasEncoder<string>(deps(null));
  await none.settled();
  const bad = fakeWorker(), b = new CanvasEncoder<string>(deps(bad));
  const q = b.settled();
  bad.said({ ready: false });
  await q;   // (a worker that cannot encode ends the wait too)
});

test('whenBelow: a run takes no more pictures into the worker than it is told, and goes on as each is answered; no worker, no wait', async () => {
  const w = fakeWorker(), e = new CanvasEncoder<string>(deps(w));
  e.warm(); w.said({ ready: true });
  const a = e.encode('a', 'image/jpeg'), b = e.encode('b', 'image/jpeg');
  await Promise.all([a.taken, b.taken]);
  let went = false;
  const gate = e.whenBelow(2).then(() => { went = true; });
  await flush();
  assert.equal(went, false, 'two wait in the worker: the third is held');
  w.said({ id: w.sent[0]!.id, bytes: new Uint8Array([1]) });
  await gate;
  assert.equal(went, true);
  const none = new CanvasEncoder<string>(deps(null));
  none.warm();
  await none.whenBelow(1);
});

test('whenBelow ends when the worker is let go (no picture left to wait for)', async () => {
  const w = fakeWorker(), e = new CanvasEncoder<string>(deps(w));
  e.warm(); w.said({ ready: true });
  await e.encode('a', 'image/jpeg').taken; await e.encode('b', 'image/jpeg').taken;
  const gate = e.whenBelow(2);
  w.onerror?.({} as ErrorEvent);
  await gate;
});

// The plate worker's queue and the client's one retry (plate-runner.ts, plate-client.ts).
// Root cause pinned (5 Dec review): the worker painted every message into ONE shared canvas and waited for its bitmap with the next message already running, so the first painting's lower
// levels were read from the second's pixels. Now one ask is painted at a time and its pixels are read before it first waits, and a painting that failed is sent once more.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPlateRunner, type PlateAsk, type PlatePainter, type PlateReply } from '../src/scene/lobule/plate-runner.ts';
import { PlateClient, type PlateWorkerLike } from '../src/scene/lobule/plate-client.ts';
import { levelsOfCanvas } from '../src/scene/lobule/mip-chain.ts';

const PX = 8;
const ask = (id: number, more: Partial<PlateAsk> = {}): PlateAsk => ({ id, look: 'light', s: {} as PlateAsk['s'], zones: false, skip: 0, cvR: 1, levels: true, ...more });
// (a picture is a gradient that depends on the ask's id: two asks never give the same pixels, so a level read from the wrong picture shows)
const picture = (id: number, w: number, h: number): Uint8Array => Uint8Array.from({ length: w * h * 4 }, (_, i) => (id * 37 + (i % 4) * 11 + Math.floor(i / 4) * 3) % 256);
const tick = () => new Promise<void>((r) => setImmediate(r));

// The stand-in painter: ONE shared canvas for the tissue (a marker the next ask overwrites, like the worker's), and a bitmap that takes a few turns of the event loop to come.
function standIn(log: string[]) {
  const shared = { id: 0 };
  const painter: PlatePainter<{ id: number; w: number }> = {
    tissue(a) { log.push(`paint ${a.id}`); shared.id = a.id; return { id: -1, w: PX }; },
    strands(a) { return { id: a.id, w: PX * 2 }; },
    times(a) { return { id: a.id, w: PX }; },
    lines: () => ({ data: new Float32Array(2), index: new Uint32Array(2) }),
    bitmap: async (c) => { log.push(`bitmap ${c.id < 0 ? shared.id : c.id}`); await tick(); await tick(); return { close() { /* */ }, width: c.w } as unknown as ImageBitmap; },
    // (the tissue canvas is the shared one: its pixels are whatever was painted last)
    pixels: (c, w, h) => { log.push(`pixels ${c.id < 0 ? shared.id : c.id}`); return picture(c.id < 0 ? shared.id : c.id, w, h); },
    release() { /* */ },
  };
  return painter;
}

test('two asks back to back: the second is not painted until the first has answered, and each answer\'s levels are its own picture\'s', async () => {
  const log: string[] = [], posted: PlateReply[] = [];
  const run = createPlateRunner(standIn(log), (m) => { log.push(`post ${m.id}`); posted.push(m); }, PX);
  run(ask(1, { strands: true })); run(ask(2, { strands: true }));
  while (posted.length < 2) await tick();
  const i = (s: string) => log.indexOf(s);
  assert.ok(i('post 1') < i('paint 2'), `the second painting waits for the first's answer: ${log.join(', ')}`);
  assert.ok(i('pixels 1') < i('bitmap 1'), 'the pixels are read before the wait for the bitmap');
  for (const m of posted) {
    assert.deepEqual(m.lv?.map((l) => [...l.data]), levelsOfCanvas(picture(m.id, PX, PX), PX, PX).map((l) => [...l.data]), `the tissue's levels of ask ${m.id} come from its own picture`);
    assert.deepEqual(m.slv?.map((l) => [...l.data]), levelsOfCanvas(picture(m.id, PX * 2, PX), PX * 2, PX).map((l) => [...l.data]), `the strands' levels of ask ${m.id} come from their own picture`);
  }
  assert.notDeepEqual(posted[0]!.lv?.[0]?.data, posted[1]!.lv?.[0]?.data, 'the two pictures differ, or the test could not tell');
});

test('an ask that fails is answered with an error, and the next one is still painted', async () => {
  const posted: PlateReply[] = [];
  const p = standIn([]);
  const tissue = p.tissue;
  p.tissue = (a) => { if (a.id === 1) throw new Error('out of memory'); return tissue(a); };
  const run = createPlateRunner(p, (m) => posted.push(m), PX);
  run(ask(1)); run(ask(2));
  while (posted.length < 2) await tick();
  assert.match(posted[0]!.error ?? '', /out of memory/); assert.equal(posted[0]!.bmp, undefined);
  assert.equal(posted[1]!.id, 2); assert.ok(posted[1]!.bmp, 'the next ask is painted');
});

test('a failed painting closes the bitmaps it had made (nobody would receive them)', async () => {
  const posted: PlateReply[] = [], closed: number[] = [];
  const p = standIn([]);
  const bitmap = p.bitmap;
  p.bitmap = async (c, w, h, pm) => { const b = await bitmap(c, w, h, pm); (b as unknown as { close(): void }).close = () => { closed.push(c.w); }; if (c.w === PX * 2) throw new Error('strands failed'); return b; };
  const run = createPlateRunner(p, (m) => posted.push(m), PX);
  run(ask(1, { strands: true }));
  while (!posted.length) await tick();
  assert.match(posted[0]!.error ?? '', /strands failed/); assert.deepEqual(closed, [PX], 'the tissue bitmap was closed');
});

// The client, with a stand-in worker that answers as the test says.
function clientWith(answers: Array<'ok' | 'error'>) {
  const sent: Array<{ id: number }> = [];
  let n = 0;
  const w: PlateWorkerLike = {
    onmessage: null, onerror: null, terminate() { /* */ },
    postMessage(m) {
      const { id } = m as { id: number }; sent.push({ id });
      const how = answers[n++] ?? 'error';
      queueMicrotask(() => w.onmessage?.({ data: how === 'ok' ? { id, bmp: { close() { /* */ } } as unknown as ImageBitmap } : { id, error: 'boom' } } as MessageEvent<PlateReply>));
    },
  };
  return { client: new PlateClient(() => w), sent };
}

test('a painting that failed once is sent again, and the client goes on', async () => {
  const { client, sent } = clientWith(['error', 'ok']);
  const got = await new Promise<ImageBitmap | null>((r) => client.ask({ look: 'light', s: {} as PlateAsk['s'], zones: false, skip: 0, cvR: 1 }, (b) => r(b)));
  assert.ok(got, 'the second try answered'); assert.equal(client.available, true);
  assert.deepEqual(sent.map((s) => s.id), [1, 1], 'the same ask went again');
});

test('a painting that fails twice ends the worker\'s use, and the page paints for itself', async () => {
  const { client, sent } = clientWith(['error', 'error']);
  const got = await new Promise<ImageBitmap | null>((r) => client.ask({ look: 'light', s: {} as PlateAsk['s'], zones: false, skip: 0, cvR: 1 }, (b) => r(b)));
  assert.equal(got, null); assert.equal(client.available, false); assert.equal(sent.length, 2, 'one retry, not more');
});

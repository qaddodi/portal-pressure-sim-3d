// The plate worker's queue and the client's one retry (plate-runner.ts, plate-client.ts).
// Root cause pinned (5 Dec review): the worker painted every message into ONE shared canvas and waited for its bitmap with the next message already running, so the first painting's lower
// levels were read from the second's pixels. Now one ask is painted at a time and its pixels are read before it first waits, and a painting that failed is sent once more.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPlateRunner, type PlateAsk, type PlatePainter, type PlateReply } from '../src/scene/lobule/plate-runner.ts';
import { PlateClient, type PlateWorkerLike } from '../src/scene/lobule/plate-client.ts';
import { packPicture, packPixels, unpackPicture, unpackPixels } from '../src/scene/lobule/pack-pixels.ts';
import { levelsOfCanvas, flipRows, premultiplyInPlace } from '../src/scene/lobule/mip-chain.ts';

const PX = 8;
const ask = (id: number, more: Partial<PlateAsk> = {}): PlateAsk => ({ id, look: 'light', s: {} as PlateAsk['s'], zones: false, skip: 0, cvR: 1, levels: true, ...more });
// (a picture is a gradient that depends on the ask's id: two asks never give the same pixels, so a level read from the wrong picture shows)
const picture = (id: number, w: number, h: number): Uint8Array => Uint8Array.from({ length: w * h * 4 }, (_, i) => (id * 37 + (i % 4) * 11 + Math.floor(i / 4) * 3) % 256);
const tick = () => new Promise<void>((r) => setImmediate(r));

// The stand-in painter: ONE shared canvas for the tissue (a marker the next ask overwrites, like the worker's).
function standIn(log: string[]) {
  const shared = { id: 0 };
  const painter: PlatePainter<{ id: number; w: number }> = {
    tissue(a) { log.push(`paint ${a.id}`); shared.id = a.id; return { id: -1, w: PX }; },
    strands(a) { return { id: a.id, w: PX * 2 }; },
    times(a) { return { id: a.id, w: PX }; },
    lines: () => ({ data: new Float32Array(2), index: new Uint32Array(2) }),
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
  for (const m of posted) {
    assert.deepEqual(m.pic?.levels?.map((l) => [...l.data]), levelsOfCanvas(picture(m.id, PX, PX), PX, PX).map((l) => [...l.data]), `the tissue's levels of ask ${m.id} come from its own picture`);
    assert.deepEqual(m.spic?.levels?.map((l) => [...l.data]), levelsOfCanvas(picture(m.id, PX * 2, PX), PX * 2, PX).map((l) => [...l.data]), `the strands' levels of ask ${m.id} come from their own picture`);
  }
  assert.notDeepEqual(posted[0]!.pic?.levels?.[0]?.data, posted[1]!.pic?.levels?.[0]?.data, 'the two pictures differ, or the test could not tell');
});

test('an ask that fails is answered with an error, and the next one is still painted', async () => {
  const posted: PlateReply[] = [];
  const p = standIn([]);
  const tissue = p.tissue;
  p.tissue = (a) => { if (a.id === 1) throw new Error('out of memory'); return tissue(a); };
  const run = createPlateRunner(p, (m) => posted.push(m), PX);
  run(ask(1)); run(ask(2));
  while (posted.length < 2) await tick();
  assert.match(posted[0]!.error ?? '', /out of memory/); assert.equal(posted[0]!.pic, undefined);
  assert.equal(posted[1]!.id, 2); assert.ok(posted[1]!.pic, 'the next ask is painted');
});

// iPhone ?perf at 00e43f8b (5 Dec 2026): 170 to 250 ms frames in "lobule 3d update" at the start of each stain's upload, the page cutting each band out of the worker's bitmap
// (createImageBitmap with a crop: a copy of the whole picture on the page's thread in WebKit). The worker hands over bytes, which go to the GPU in bands as they are.
test('a painting is handed over as bytes in the GPU\'s own order: level 0 flipped and premultiplied (the times straight), its levels from those same bytes, every buffer transferred', async () => {
  const posted: { m: PlateReply; tr: Transferable[] }[] = [];
  const run = createPlateRunner(standIn([]), (m, tr) => posted.push({ m, tr }), PX);
  run(ask(7, { strands: true, times: true }));
  while (!posted.length) await tick();
  const { m, tr } = posted[0]!;
  const want = (id: number, w: number, h: number, pm: boolean) => { const d = picture(id, w, h); if (pm) premultiplyInPlace(d); return [...flipRows(d, w, h)]; };
  assert.deepEqual([m.pic!.width, m.pic!.height], [PX, PX]); assert.deepEqual([...m.pic!.data], want(7, PX, PX, true), 'the tissue: flipped and premultiplied');
  assert.deepEqual([m.spic!.width, m.spic!.height], [PX * 2, PX]); assert.deepEqual([...m.spic!.data], want(7, PX * 2, PX, true), 'the strands too');
  assert.deepEqual([...m.stpic!.data], want(7, PX, PX, false), 'the times flipped, never premultiplied'); assert.equal(m.stpic!.levels, null, 'and no levels');
  for (const x of [m.pic!, m.spic!, m.stpic!]) {
    assert.ok(tr.includes(x.data.buffer), 'level 0 is handed over, not copied');
    for (const l of x.levels ?? []) assert.ok(tr.includes(l.data.buffer), 'each level too');
  }
  assert.equal(new Set(tr).size, tr.length, 'no buffer twice (postMessage would throw)');
  assert.ok(!('bmp' in m) && !('sbmp' in m), 'no bitmap is made');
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
      queueMicrotask(() => w.onmessage?.({ data: how === 'ok' ? { id, pic: { width: 1, height: 1, data: new Uint8Array(4), levels: null } } : { id, error: 'boom' } } as MessageEvent<PlateReply>));
    },
  };
  return { client: new PlateClient(() => w), sent };
}

test('a painting that failed once is sent again, and the client goes on', async () => {
  const { client, sent } = clientWith(['error', 'ok']);
  const got = await new Promise<unknown>((r) => client.ask({ look: 'light', s: {} as PlateAsk['s'], zones: false, skip: 0, cvR: 1 }, (b) => r(b)));
  assert.ok(got, 'the second try answered'); assert.equal(client.available, true);
  assert.deepEqual(sent.map((s) => s.id), [1, 1], 'the same ask went again');
});

test('a painting that fails twice ends the worker\'s use, and the page paints for itself', async () => {
  const { client, sent } = clientWith(['error', 'error']);
  const got = await new Promise<unknown>((r) => client.ask({ look: 'light', s: {} as PlateAsk['s'], zones: false, skip: 0, cvR: 1 }, (b) => r(b)));
  assert.equal(got, null); assert.equal(client.available, false); assert.equal(sent.length, 2, 'one retry, not more');
});

// (iPhone memory, 26 Dec 2026: each stain painted ahead waited as 67 MB of pixels, three at once)
test('a picture painted ahead comes back packed, and is the same pixels once taken (or once asked for while still painting)', async () => {
  const posted: PlateReply[] = [];
  const run = createPlateRunner(standIn([]), (m) => posted.push(m), PX);
  run(ask(3, { strands: true, pack: true })); run(ask(3, { strands: true }));
  while (posted.length < 2) await tick();
  const [packed, plain] = posted as [PlateReply, PlateReply];
  assert.equal(packed.pic!.packed, true); assert.equal(plain.pic!.packed, undefined);
  for (const k of ['pic', 'spic'] as const) {
    const back = unpackPicture(packed[k]!);
    assert.deepEqual([...back.data], [...plain[k]!.data], `${k}: level 0`);
    assert.deepEqual(back.levels!.map((l) => [...l.data]), plain[k]!.levels!.map((l) => [...l.data]), `${k}: every level`);
  }
  // (runs and lone pixels, a run at either end: the two kinds of word)
  for (const px of [[], [1], [1, 1], [1, 1, 1], [9, 9, 9, 2, 3, 3, 4, 4, 4, 4], [1, 2, 3, 4, 5, 5, 5]]) {
    const data = new Uint8Array(new Uint32Array(px).buffer);
    assert.deepEqual([...unpackPixels(packPixels(data))], [...data], `pixels ${px.join(',')}`);
  }
  assert.ok(packPixels(new Uint8Array(4 * 4096)).byteLength <= 16, 'a flat picture packs to a few words');

  // the client: the painting ahead is kept as it came, one adopted by a click is unpacked before it is answered
  const sent: { id: number; pack?: boolean }[] = [];
  const w: PlateWorkerLike = { onmessage: null, onerror: null, postMessage: (m) => { sent.push(m as { id: number; pack?: boolean }); }, terminate() {} };
  const client = new PlateClient(() => w);
  const reply = (id: number): void => w.onmessage!({ data: { id, pic: packPicture(plain.pic!) } } as unknown as MessageEvent<PlateReply>);
  client.ask(ask(1), () => {}); reply(sent[0]!.id);
  const got: { packed?: boolean; data: Uint8Array }[] = [];
  const state = ask(0, { strands: true });
  assert.ok(client.prefetch(state, (p) => got.push(p!)));
  assert.equal(sent[1]!.pack, true, 'painted ahead, asked packed');
  reply(sent[1]!.id);
  assert.equal(got[0]!.packed, true, 'and kept packed');
  let ok = false;
  client.unpack([got[0] as never], (x) => { ok = x; });
  assert.ok(ok); assert.deepEqual([...got[0]!.data], [...plain.pic!.data], 'taken: the pixels again');
  assert.ok(client.prefetch(state, () => assert.fail('adopted: not answered as painted ahead')));
  assert.ok(client.adopt(state, (p) => got.push(p!)));
  reply(sent[2]!.id);
  assert.equal(got[1]!.packed, false); assert.deepEqual([...got[1]!.data], [...plain.pic!.data], 'adopted: answered in pixels');
});

// (his card, 26 Dec 2026: at a phone's width the strands' top level adds nothing that shows, and it was 33 MB of the chip's memory)
test('a phone asks for the strands from their first lower level: half the size, the tissue untouched; a wider screen gets them whole', async () => {
  const posted: PlateReply[] = [];
  const run = createPlateRunner(standIn([]), (m) => posted.push(m), PX);
  run(ask(5, { strands: true })); run(ask(5, { strands: true, halfStrands: true }));
  while (posted.length < 2) await tick();
  const [whole, half] = posted as [PlateReply, PlateReply];
  assert.deepEqual([half.spic!.width, half.spic!.height], [PX, PX / 2]);
  assert.deepEqual([...half.spic!.data], [...whole.spic!.levels![0]!.data], 'the first lower level becomes the picture');
  assert.equal(half.spic!.levels!.length, whole.spic!.levels!.length - 1, 'the levels below it as they were');
  assert.deepEqual([...half.pic!.data], [...whole.pic!.data], 'the tissue is whole');

  const screen = globalThis as { innerWidth?: number; innerHeight?: number };
  const asked = (w: number, h: number): boolean | undefined => {
    screen.innerWidth = w; screen.innerHeight = h;
    let sent: { halfStrands?: boolean } = {};
    new PlateClient(() => ({ onmessage: null, onerror: null, postMessage: (m) => { sent = m as typeof sent; }, terminate() {} })).ask(ask(1), () => {});
    return sent.halfStrands;
  };
  try {
    assert.equal(asked(402, 874), true, 'iPhone 18 Pro');
    assert.equal(asked(956, 440), true, 'Pro Max held sideways');
    assert.equal(asked(1024, 1366), undefined, 'an iPad');
    assert.equal(asked(1440, 900), undefined, 'a Mac');
  } finally { delete screen.innerWidth; delete screen.innerHeight; }
});

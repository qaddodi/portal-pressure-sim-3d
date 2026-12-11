// iPhone ?perf at 1286beef: "camera: scene micro lobule 3d update hepatocytes" was 2.7 ms of a typical frame's 6 while the Lobule was shown: the cirrhosis morph's maps were built on
// the page, a slice every frame, and the frames were held at full rate for it. And the Lobule's first frame (#710) took 124 ms sending the cell plate's map grid (1536 x 2048) and
// distance field (1024 x 1024) whole. Now the data, the morph with it, is built in a worker (hepatocytes.ts CellClient, cell-worker.ts) and the pictures go to the GPU ahead, in bands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Texture } from 'three';
import { CellClient, CellPlate, cellWorkers, MORPH_FRAMES, cellDataBuffers, cellDataSteps, type CellData, type CellReply, type CellWorkerLike } from '../src/scene/lobule/hepatocytes.ts';
import { buildLobule } from '../src/scene/lobule/geometry.ts';

const net = buildLobule();
const whole: { data?: CellData } = {};
for (const _ of cellDataSteps(net, whole, true)) { /* the worker's build, here */ }

/** A worker stand-in: it answers when the test says, with the data the real worker builds. */
function fakeWorker() {
  const w: CellWorkerLike & { asked: number; answer(r: CellReply): void } = {
    onmessage: null, onerror: null, asked: 0,
    postMessage() { w.asked++; }, terminate() { /* */ },
    answer(r) { w.onmessage?.({ data: r } as MessageEvent<CellReply>); },
  };
  return w;
}

test('every buffer of the data is moved once (the cirrhotic map is also the morph\'s last keyframe)', () => {
  const b = cellDataBuffers(whole.data!);
  assert.equal(new Set(b).size, b.length, 'no buffer twice: a second listing of one fails the whole postMessage');
  assert.ok(b.includes(whole.data!.cirrhosis.ids.buffer as ArrayBuffer) && b.includes(whole.data!.morph!.frames[1]!.buffer as ArrayBuffer));
  assert.equal(whole.data!.morph!.frames.length, MORPH_FRAMES + 1);
});

test('with a worker the page builds nothing: the plate waits (nothing moves), and the data that lands is laid in a few steps with the morph whole, never built a slice a frame', () => {
  const w = fakeWorker();
  const plate = new CellPlate(net, 1, { value: 1 }, 0, new CellClient(() => w));
  let landed = 0; plate.onLanded = () => { landed++; };
  assert.equal(plate.waiting, true);
  for (let i = 0; i < 5; i++) assert.equal(plate.step(4, () => 0), false);
  assert.equal(w.asked, 1, 'asked once'); assert.equal(plate.data, undefined, 'nothing built on the page');
  w.answer({ data: whole.data });
  assert.equal(landed, 1); assert.equal(plate.waiting, false);
  let steps = 0; while (!plate.step(4, () => 0)) steps++;
  // (the plate's pieces, then the morph's keyframes a map a step (11 Dec: together they were one 4 to 5 ms step in node))
  assert.ok(steps <= 4 + whole.data!.morph!.frames.length, `laid in ${steps} steps`);
  assert.equal(plate.stepMorph(1.5, () => 0), true, 'the morph is whole: no slice of it is left for the frames');
  assert.equal(plate.pictures.length, 3);
});

test('a worker that fails leaves the page to build the data in steps, as with none', () => {
  const w = fakeWorker();
  const plate = new CellPlate(net, 1, { value: 1 }, 0, new CellClient(() => w));
  plate.step(4, () => 0);
  w.answer({ error: 'no' });
  assert.equal(plate.waiting, false, 'not waiting on a worker that failed');
  let t = 0, n = 0; while (!plate.step(4, () => (t += 0.5)) && n < 1e5) n++;
  assert.ok(plate.ready, 'built on the page');
});

test('without a worker (node) the plate builds as before', () => {
  assert.equal(new CellClient().available, typeof Worker !== 'undefined');
  const plate = new CellPlate(net, 1, { value: 1 }, 0, new CellClient());
  assert.equal(plate.waiting, false);
});

test('a walk in node hands in a stand-in for every client (cellWorkers.make), so it measures the phone\'s path, never node\'s page fallback', () => {
  let made = 0;
  cellWorkers.make = () => { made++; return { onmessage: null, onerror: null, postMessage() {}, terminate() {} }; };
  try {
    const c = new CellClient();
    assert.equal(c.available, true, 'a stand-in is a worker');
    c.ask(() => undefined);
    assert.equal(made, 1);
  } finally { cellWorkers.make = null; }
  assert.equal(new CellClient().available, typeof Worker !== 'undefined', 'none: as before');
});

test('the Lobule sends the cell plate\'s pictures ahead, wherever the camera is, and fades the cells in only once they are on the GPU', async () => {
  const { CelScene } = await import('../src/scene/scene.ts');
  const { Lobule3D } = await import('../src/scene/micro3d/lobule3d.ts');
  const { bindAheadRenderer } = await import('../src/scene/materials/warm.ts');
  const sc = new CelScene();
  const lob = new Lobule3D(sc.lobule, sc.shared);
  const hep = (lob as unknown as { hep: CellPlate }).hep;
  const sent: Texture[] = [];
  bindAheadRenderer({ initTexture: (t) => { sent.push(t); } });
  try {
    // (the plate stands, laid in the priming while the Lobule is not drawn)
    let t = 0; while (!lob.primeCells()) t++;
    assert.ok(hep.ready);
    assert.equal(sent.length, 0, 'nothing sent inside the priming\'s step');
    const pics = hep.pictures;
    let frames = 0; while (lob.stepAway() && frames < 50) frames++;
    for (const p of pics) assert.ok(sent.includes(p), `${p.image ? 'a picture' : '?'} sent ahead`);
    // (shown before they are sent: the cells wait over the tiles)
    const lob2 = new Lobule3D(sc.lobule, sc.shared), hep2 = (lob2 as unknown as { hep: CellPlate }).hep;
    while (!lob2.primeCells()) { /* */ }
    sc.lobule.setVisible(true);
    hep2.opacity = 0;
    let now = 0; lob2.update(true, 0, (now += 16.7), 1, false, 1);
    assert.equal(hep2.opacity, 0, 'not faded in while its pictures are on their way');
    while (lob2.stepAway()) { /* */ }
    for (let i = 0; i < 60; i++) lob2.update(true, 0, (now += 16.7), 1, false, 1);
    assert.ok(hep2.opacity > 0, 'faded in once they are sent');
  } finally { bindAheadRenderer(null); }
});

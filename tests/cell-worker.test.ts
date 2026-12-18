// iPhone ?perf at 1286beef: "camera: scene micro lobule 3d update hepatocytes" was 2.7 ms of a typical frame's 6 while the Lobule was shown: the cirrhosis morph's maps were built on
// the page, a slice every frame, and the frames were held at full rate for it. And the Lobule's first frame (#710) took 124 ms sending the cell plate's map grid (1536 x 2048) and
// distance field (1024 x 1024) whole. Now the data, the morph with it, is built in a worker (hepatocytes.ts CellClient, cell-worker.ts) and the pictures go to the GPU ahead, in bands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Texture } from 'three';
import { CellPlate } from '../src/scene/lobule/hepatocyte-plate.ts';
import { CellClient, cellWorkers, MORPH_FRAMES, nrhNodules, nrhShare, cellDataBuffers, cellDataSteps, cellFirstBuffers, cellMorphBuffers, type CellData, type CellReply, type CellWorkerLike } from '../src/scene/lobule/hepatocytes.ts';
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

/** The data as the worker's first answer carries it: no morph (a copy, so the whole one stays for the other tests). */
const firstOnly = (): CellData => ({ ...whole.data!, morph: undefined });

test('the worker answers twice: the data at once without its morph (the plate stands, nothing built on the page), the morph after, its maps laid by the frame it asks for', () => {
  const w = fakeWorker();
  const plate = new CellPlate(net, 1, { value: 1 }, 0, new CellClient(() => w));
  let landed = 0, morphIn = 0; plate.onLanded = () => { landed++; }; plate.onMorphIn = () => { morphIn++; };
  plate.step(4, () => 0);
  w.answer({ data: firstOnly() });
  assert.equal(landed, 1);
  let steps = 0; while (!plate.step(4, () => 0) && steps < 50) steps++;
  assert.ok(plate.ready, 'ready on the first answer, before the morph');
  assert.equal(plate.data!.morph, undefined);
  assert.equal(plate.stepMorph(1.5, () => 0), true, 'standing down on the worker: no frame spent on it');
  assert.equal(plate.data!.morph, undefined, 'nothing built on the page');
  w.answer({ morph: whole.data!.morph });
  assert.equal(morphIn, 1);
  let n = 0; while (!plate.stepMorph(1.5, () => 0) && n < 50) n++;
  assert.equal(plate.data!.morph, whole.data!.morph);
  assert.ok(plate.stepMorph(1.5, () => 0));
});

test('a state between the layouts asked for before the morph is in builds it on the page, once, and the worker\'s late answer is let go', () => {
  const w = fakeWorker();
  const plate = new CellPlate(net, 1, { value: 1 }, 0, new CellClient(() => w));
  plate.step(4, () => 0);
  w.answer({ data: { ...firstOnly(), sd: whole.data!.sd.slice(), healthy: { ...whole.data!.healthy }, cirrhosis: { ...whole.data!.cirrhosis } } });
  while (!plate.step(4, () => 0)) { /* */ }
  plate.setState(0, 0.7, { whole: 0, share: 0 });
  const built = plate.data!.morph;
  assert.ok(built?.done, 'built at once, the one state that needs it');
  assert.equal(built!.frames.length, MORPH_FRAMES + 1);
  w.answer({ morph: whole.data!.morph });
  assert.equal(plate.data!.morph, built, 'the worker\'s late morph does not replace what the page laid');
});

test('a morph that landed while the Lobule was not seen is laid at once by the first state between the layouts (the frames lay it only while seen)', () => {
  const w = fakeWorker();
  const plate = new CellPlate(net, 1, { value: 1 }, 0, new CellClient(() => w));
  plate.step(4, () => 0);
  w.answer({ data: firstOnly() });
  while (!plate.step(4, () => 0)) { /* */ }
  w.answer({ morph: whole.data!.morph });
  const ids = plate.mat.uniforms.uIds!.value as { image: { data: Uint8Array } };
  // (the sum of one keyframe's map in the grid: slot 4 is row 1, column 1 of the 3 x 4 grid of 512 px maps)
  const sum = (k: number): number => { let t = 0; for (let y = 0; y < 512; y++) for (let x = 0; x < 512 * 4; x++) t += ids.image.data[(((Math.floor(k / 3) * 512 + y) * 512 * 3) + (k % 3) * 512) * 4 + x]!; return t; };
  assert.equal(sum(4), 0, 'not laid before: the morph is in, no frame has run');
  plate.setState(0, 0.7, { whole: 0, share: 0 });
  assert.ok(sum(4) > 0, 'laid by the state that needs it, before the frame that draws it');
});

test('a worker that fails after its data leaves the morph to the page, in steps', () => {
  const w = fakeWorker();
  const plate = new CellPlate(net, 1, { value: 1 }, 0, new CellClient(() => w));
  plate.step(4, () => 0);
  w.answer({ data: { ...firstOnly(), sd: whole.data!.sd.slice() } });
  while (!plate.step(4, () => 0)) { /* */ }
  w.answer({ error: 'no' });
  let n = 0; while (!plate.stepMorph(1.5, () => n++) && n < 1e6) { /* */ }
  assert.ok(plate.data!.morph?.done, 'built on the page');
});

test('the first answer lets go of the field and the healthy map and copies what the morph still reads (the distance field and the cirrhotic map)', () => {
  const d = whole.data!, first = cellFirstBuffers(d);
  assert.deepEqual(first, [d.sd.buffer, d.healthy.ids.buffer]);
  assert.ok(!first.includes(d.sdPx.buffer as ArrayBuffer) && !first.includes(d.cirrhosis.ids.buffer as ArrayBuffer));
  const mb = cellMorphBuffers(d.morph!);
  assert.equal(new Set(mb).size, mb.length);
});

test('a worker that fails to build the data in steps, as with none', () => {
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

test('NRH: the second layout holds nodules of broad cells round the open tracts and narrow cells between, inside the seed table', () => {
  const d: { data?: CellData } = {};
  for (const _ of cellDataSteps(net, d, true, 'nrh')) { /* built here */ }
  const nrh = d.data!, nods = nrhNodules(net);
  assert.equal(nrh.kind, 'nrh'); assert.equal(nods.length, 3, 'the even tracts');
  assert.ok(nrh.cirrhosis.seeds.length <= 1023, `${nrh.cirrhosis.seeds.length} seeds fit the id map`);
  assert.deepEqual(nrh.healthy.seeds[5], whole.data!.healthy.seeds[5], 'the healthy layout is the same picture for both kinds');
  const area = (pick: (s: number) => boolean): number => {
    const a = nrh.cirrhosis.seeds.filter((s) => s.area > 0 && pick(nrhShare(nods, s.x, s.y))).map((s) => s.area).sort((p, q) => p - q);
    return a[a.length >> 1]!;
  };
  assert.ok(area((u) => u > 0.95) > 1.8 * area((u) => u < 0.05), 'a nodule\'s cells are broad, the compressed ones between them narrow');
  assert.equal(whole.data!.kind, 'cirrhosis');
});

test('NRH: the plate swaps the second layout at the healthy layout, easing the morph out and back, never in one step', () => {
  const w = fakeWorker();
  const plate = new CellPlate(net, 1, { value: 1 }, 0, new CellClient(() => w));
  plate.step(4, () => 0); w.answer({ data: whole.data });
  while (!plate.step(4, () => 0)) { /* laid */ }
  assert.equal(plate.secondKind, 'cirrhosis');
  const sw = { whole: 0, share: 0 }, mix = (): number => plate.mat.uniforms.uMixL!.value as number;
  let t = 1000; plate.setState(0, 1, sw, 0, t);
  assert.equal(mix(), 1, 'cirrhosis shown whole');
  // the patient becomes NRH: no septa, nodules up
  const seen: number[] = [];
  for (let i = 0; i < 400 && (plate.secondKind as string) !== 'nrh'; i++) {
    t += 16; plate.setState(0, 0, sw, 1, t); seen.push(mix());
    while (!plate.stepMorph(4, () => 0) && (plate.secondKind as string) !== 'nrh') { /* the page builds the new kind in steps without a worker */ break; }
    for (let k = 0; k < 40; k++) plate.stepMorph(1e9, () => 0);
  }
  assert.equal(plate.secondKind, 'nrh', 'swapped');
  assert.ok(Math.max(...seen.slice(1).map((v, i) => Math.abs(v - seen[i]!))) < 0.05, 'no frame moved the morph by more than 5% of its range');
  assert.ok(Math.min(...seen) <= 0.001, 'it passed through the healthy layout');
  for (let i = 0; i < 80; i++) { t += 16; plate.setState(0, 0, sw, 1, t); }
  assert.equal(mix(), 1, 'and NRH shows whole');
});

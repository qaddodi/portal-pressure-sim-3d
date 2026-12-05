import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Mesh } from 'three';
import { stepUpload } from '../src/scene/micro3d/lobule3d.ts';
import { CelScene } from '../src/scene/scene.ts';
import { Lobule3D } from '../src/scene/micro3d/lobule3d.ts';
import { PLATE_PX } from '../src/scene/lobule/plate.ts';
import { STAIN_KINDS } from '../src/scene/lobule/trichrome.ts';

// 5 Dec 2026, Mohammad's Mac Safari ?perf at 53f37c43: a stain's picture was ready at about 230 ms, yet the fade began at about 1150 ms, and no stain was ever painted ahead. Two roots:
//  1. The plate's key carried `|s<stain>` while the strands' stain half was still to change; the suffix was gone the moment the strands had changed, so the plate just laid in no longer
//     matched the goal's key and the SAME tissue picture was painted, sent and faded a second time after every switch (and the paint-ahead, which waits for key = goal, never started).
//  2. The picture is sent to the GPU in bands, one a frame, and the ambient frames run at 30 a second: about 28 steps, 900 ms. A frame now takes as many as fit its share.

const src = (f: string) => readFileSync(f, 'utf8');

test('a frame sends as many bands as fit its share, at least one, and stops when the picture is sent', () => {
  let t = 0, steps = 0;
  const up = (n: number) => ({ step: () => { t += 1; steps++; return steps % n !== 0; } });
  const now = () => t;
  // each step costs 1 ms: a 4 ms share is four steps
  steps = 0; assert.equal(stepUpload(up(100), now, 4), true); assert.equal(steps, 4);
  // a share already spent still sends one (the picture must go)
  steps = 0; assert.equal(stepUpload(up(100), now, 0), true); assert.equal(steps, 1);
  // done in the frame: false, and no step after the last
  steps = 0; assert.equal(stepUpload(up(3), now, 4), false); assert.equal(steps, 3);
  // a slow device (a step costs more than the share) sends one a frame, as before
  let slow = 0; assert.equal(stepUpload({ step: () => { slow++; t += 9; return true; } }, now, 4), true); assert.equal(slow, 1);
});

test('the bands are all cut at the start and kept, so a step never waits a frame for one', () => {
  const warm = src('src/scene/materials/warm.ts');
  assert.ok(warm.includes('ready: ImageBitmap | null'));
  assert.ok(warm.includes('x.bmp.then((r) => { if (this.band === b && b.bands[b.next] !== undefined && !x.ready) x.ready = r; else r.close?.(); }'));
  assert.ok(!warm.includes('b.got'), 'no more a band fetched on demand, a frame late');
});

test('a stain switch paints the tissue once: the plate laid in is the goal, nothing is asked again, and the next stain is then painted ahead', async () => {
  const sc = new CelScene();
  sc.lobule.setVisible(true);
  const lob = new Lobule3D(sc.lobule, sc.shared, true) as unknown as {
    plates: unknown; marksKey: string; strandStain: string; strTimes: unknown; lines: unknown; update(on: boolean, u: number, n: number, r: number, f: boolean, body: number): boolean; plateGoal(): { key: string };
    group: { visible: boolean };
  };
  const asks: { a: { stain: string | null; strands?: boolean; strandStain?: string }; done: (b: unknown, x?: unknown) => void }[] = [];
  const pre: { a: { stain: string; strands?: boolean }; done: (b: unknown, x?: unknown) => void }[] = [];
  lob.plates = { available: true, aheadBusy: false, ask: (a: never, done: never) => { asks.push({ a, done }); }, prefetch: (a: never, done: never) => { pre.push({ a, done }); return true; }, dispose() { /* */ } };
  const bmp = (w = PLATE_PX, h = PLATE_PX) => ({ width: w, height: h, close() { /* */ } });
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const run = async (n: number) => { for (let i = 0; i < n; i++) { lob.update(true, 0, 0, 1, false, 1); await wait(8); } };
  lob.update(true, 0, 0, 1, false, 1);
  asks[0]!.done(bmp(), { strands: bmp(PLATE_PX * 2), strandTimes: bmp() });
  await run(40);
  lob.lines = new Mesh();   // (the thin lines the first plate brings)
  assert.equal(asks.length, 1);
  // a stain is asked for: one ask, with its strands (their stain half changes)
  (sc.lobule as unknown as { setLayers(l: object): void }).setLayers({ hne: true });
  for (let i = 0; i < 80 && asks.length < 2; i++) await run(1);
  assert.equal(asks.length, 2); assert.equal(asks[1]!.a.stain, 'hne'); assert.equal(asks[1]!.a.strands, true);
  asks[1]!.done(bmp(), { strands: bmp(PLATE_PX * 2) });
  for (let i = 0; i < 200 && (lob.strandStain !== 'hne' || lob.marksKey !== lob.plateGoal().key); i++) await run(1);
  await run(20);
  // the plate laid in is the goal's: nothing is asked a second time for the same stain
  assert.equal(lob.strandStain, 'hne');
  assert.equal(lob.marksKey, lob.plateGoal().key, 'the plate on screen is the goal');
  assert.equal(asks.length, 2, 'the tissue was painted once');
  // and the others are painted ahead once it rests, one at a time, in the pill's order
  await wait(1700); await run(5);
  assert.equal(pre.length, 1, 'one painting ahead at a time'); assert.equal(pre[0]!.a.stain, 'trichrome');
  pre[0]!.done(bmp(), { strands: bmp(PLATE_PX * 2) });
  await wait(1700); await run(5);
  assert.equal(pre.length, 2); assert.equal(pre[1]!.a.stain, 'reticulin');
  assert.equal(asks.length, 2, 'painting ahead never goes through the plate on screen');
});

test('the plate key names the tissue alone: no strands suffix', () => {
  const lob = src('src/scene/micro3d/lobule3d.ts');
  assert.ok(lob.includes("const key = `${plateKey(s, f.look)}|${zones ? 'z' : ''}${stainSuffix(stain)}`;"));
  assert.ok(!lob.includes('`|s${stainSuffix('), 'no suffix that is gone once the strands have changed');
  // every stain's plate key differs from the others'
  assert.equal(new Set(STAIN_KINDS.map((s) => `k|${s}`)).size, STAIN_KINDS.length);
});

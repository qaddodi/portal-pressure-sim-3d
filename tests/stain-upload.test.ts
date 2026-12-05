import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Mesh } from 'three';
import { stepUpload, setAheadAfterMs } from '../src/scene/micro3d/lobule3d.ts';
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

// ---- the lower levels come from the worker: no `generateMipmap`, each level sent in a step, in its own size ----
import { Texture, LinearMipmapLinearFilter } from 'three';
import { TextureUploader, type TextureRenderer } from '../src/scene/materials/warm.ts';
import { mipChain } from '../src/scene/lobule/mip-chain.ts';

class Bmp { closed = false; width: number; height: number; constructor(w: number, h: number) { this.width = w; this.height = h; } close(): void { this.closed = true; } }
(globalThis as { ImageBitmap?: unknown }).ImageBitmap ??= Bmp;
const BmpC = (globalThis as unknown as { ImageBitmap: typeof Bmp }).ImageBitmap;

function levelsRenderer() {
  const props = new Map<object, Record<string, unknown>>(), get = (o: object) => { let r = props.get(o); if (!r) props.set(o, r = {}); return r; };
  const sent: { level: number; w: number; h: number; typed: boolean }[] = [], store: [number, unknown][] = [];
  let generated = 0;
  const r: TextureRenderer = {
    initTexture: (t) => {
      const src = t.source as unknown as { dataReady: boolean; version: number };
      get(t).__webglTexture ??= {};
      if (get(t.source).__version !== src.version) { get(t.source).__version = src.version; t.onUpdate?.(t); }
      get(t).__version = t.version;
    },
    properties: { get },
    state: {
      bindTexture: () => undefined,
      pixelStorei: (n, v) => { store.push([n, v]); },
      texSubImage2D: (...a: unknown[]) => { if (a.length === 9) sent.push({ level: a[1] as number, w: a[4] as number, h: a[5] as number, typed: ArrayBuffer.isView(a[8]) }); else sent.push({ level: 0, w: 0, h: 0, typed: false }); },
    },
    getContext: () => ({ TEXTURE_2D: 1, RGBA: 2, UNSIGNED_BYTE: 3, texStorage2D: () => undefined, texSubImage2D: () => undefined, generateMipmap: () => { generated++; }, UNPACK_FLIP_Y_WEBGL: 10, UNPACK_PREMULTIPLY_ALPHA_WEBGL: 11, UNPACK_ALIGNMENT: 12 }),
  };
  return { r, sent, store, generated: () => generated };
}
const strandsTexture = (levels: boolean): Texture => {
  const t = new Texture(new BmpC(4096, 2048) as never); t.name = 'lobule strands'; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.needsUpdate = true;
  if (levels) t.userData.levels = mipChain(new Uint8Array(4096 * 2048 * 4), 4096, 2048);
  return t;
};
const crop = (src: ImageBitmap, _y: number, h: number) => Promise.resolve(new BmpC(src.width, h) as unknown as ImageBitmap);
const tick = () => new Promise<void>((res) => { setImmediate(res); });

test('a picture that brings its levels sends them, a level a step, in their own sizes, and never asks the GPU to make them', async () => {
  const f = levelsRenderer(), t = strandsTexture(true);
  let updated = 0; t.onUpdate = () => { updated++; };
  const up = new TextureUploader(f.r, crop, 1 << 19); up.addTexture(t);
  let steps = 0; while (up.step()) { steps++; await tick(); }
  const levels = f.sent.filter((x) => x.typed);
  assert.equal(levels.length, 12, 'the 12 levels below the first, 2048 x 1024 down to 1 x 1');
  assert.deepEqual(levels.map((x) => x.level), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual([levels[0]!.w, levels[0]!.h], [2048, 1024]); assert.deepEqual([levels[11]!.w, levels[11]!.h], [1, 1]);
  assert.equal(f.generated(), 0, 'the GPU made none (its call blocked the page for 100 ms and more)');
  assert.equal(updated, 1, 'done once, after the last level');
  assert.equal(t.userData.levels, null, 'the arrays are let go');
  // a typed array is read as it stands: not flipped, not premultiplied again
  assert.ok(f.store.some(([n, v]) => n === 10 && v === false) && f.store.some(([n, v]) => n === 11 && v === false));
  void steps;
});

test('a picture that brings none still has them made by the GPU, once, after the last band (the old way)', async () => {
  const f = levelsRenderer(), t = strandsTexture(false);
  const up = new TextureUploader(f.r, crop, 1 << 19); up.addTexture(t);
  while (up.step()) await tick();
  assert.equal(f.generated(), 1); assert.equal(f.sent.filter((x) => x.typed).length, 0);
});

test('a stain kept without strands (painted while the strands wore its stain) is painted again with them once they wear another, so no switch asks the worker', async () => {
  setAheadAfterMs(20);
  const sc = new CelScene();
  sc.lobule.setVisible(true);
  const lob = new Lobule3D(sc.lobule, sc.shared, true) as unknown as {
    plates: unknown; lines: unknown; update(on: boolean, u: number, n: number, r: number, f: boolean, body: number): boolean;
  };
  const log: string[] = [];
  const bmp = (w = PLATE_PX) => ({ width: w, height: PLATE_PX, close() { /* */ } });
  const answer = (a: { strands?: boolean; times?: boolean }) => ({ ...(a.strands ? { strands: bmp(PLATE_PX * 2) } : {}), ...(a.times ? { strandTimes: bmp() } : {}) });
  lob.plates = {
    available: true, aheadBusy: false,
    ask: (a: { stain: string | null; strands?: boolean; times?: boolean }, done: (b: unknown, x?: unknown) => void) => { log.push(`ASK ${a.stain}`); setTimeout(() => done(bmp(), answer(a)), 3); },
    prefetch: (a: { stain: string; strands?: boolean; times?: boolean }, done: (b: unknown, x?: unknown) => void) => { log.push(`pre ${a.stain} ${a.strands ? 'strands' : 'tissue'}`); setTimeout(() => done(bmp(), answer(a)), 3); return true; },
    dispose() { /* */ },
  };
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const run = async (n: number) => { for (let i = 0; i < n; i++) { lob.update(true, 0, 0, 1, false, 1); await wait(6); } };
  lob.update(true, 0, 0, 1, false, 1);
  await wait(10); await run(60); lob.lines = new Mesh();
  await wait(250); await run(80);
  // (H&E first, so the strands now wear it: the Trichrome painted ahead with no strands, while they wore its own stain, must not be what a click finds)
  for (const st of ['hne', 'trichrome', 'reticulin', 'hne', 'trichrome', 'reticulin']) {
    log.push(`click ${st}`);
    (sc.lobule as unknown as { setLayers(l: object): void }).setLayers({ hne: st === 'hne', trichrome: st === 'trichrome', reticulin: st === 'reticulin' });
    await run(200); await wait(150); await run(100); await wait(150); await run(100);
  }
  const asks = log.filter((l) => l.startsWith('ASK') && l !== 'ASK null');
  assert.deepEqual(asks, [], `no switch went to the worker:\n${log.join('\n')}`);
  assert.ok(log.some((l) => l === 'pre trichrome strands'), 'the Trichrome was painted again with its strands');
});

test('the tap halo\'s empty geometry carries the layout it is filled with, so the warm-up compiles the program it will draw with', async () => {
  const { LobuleMark } = await import('../src/scene/lobule/mark.ts');
  const { Group } = await import('three');
  const m = new LobuleMark(new Group());
  const pos = m.mesh.geometry.getAttribute('position'), col = m.mesh.geometry.getAttribute('color');
  assert.equal(pos.itemSize, 3); assert.equal(col.itemSize, 4, 'colours with an alpha: three keys a program on it (vertexAlphas)');
  assert.equal(pos.count, 0); assert.equal(col.count, 0);
  const mark = src('src/scene/lobule/mark.ts');
  assert.ok(mark.includes("g.setAttribute('color', new Float32BufferAttribute(r.col, 4));"), 'the filled one is the same layout');
});

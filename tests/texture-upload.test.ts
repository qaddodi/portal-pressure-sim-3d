// The hidden views' pictures are sent to the GPU before they are first shown, one texture per idle slice (materials/warm.ts TextureUploader, Stage.tsx 'upload-textures').
// 3 Dec, iPhone ?perf in a talk: the first Lobule frame took 153 ms "most in render" with no late program: its 2048 px plates (mipmapped) and 4096 x 2048 strands were uploaded by that frame.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DataTexture, Group, Mesh, PlaneGeometry, ShaderMaterial, Texture, MeshBasicMaterial, LinearMipmapLinearFilter, LinearFilter } from 'three';
import { BAND_TEXELS, MATERIALS_A_STEP, TextureUploader, texturesUnder, type TextureRenderer } from '../src/scene/materials/warm.ts';
import { createQuiet, type QuietEnv } from '../src/clock/idle.ts';

const pic = (w: number, h: number, name: string): Texture => { const t = new Texture({ width: w, height: h } as never); t.name = name; return t; };

test('every texture a hidden view samples is uploaded once, largest first, one per step; a texture with no picture is left alone', () => {
  const plate = pic(2048, 2048, 'plate'), strands = pic(4096, 2048, 'strands'), times = pic(2048, 2048, 'times'), small = pic(1, 1, 'blank'), none = new Texture();
  const root = new Group(); root.visible = false;
  root.add(new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { uPlate: { value: plate }, uStr: { value: [strands, small] }, uT: { value: times }, uNone: { value: none }, k: { value: 1 } } })));
  root.add(new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { again: { value: plate } } })));
  root.add(new Mesh(new PlaneGeometry(), new MeshBasicMaterial({ map: pic(512, 512, 'map') })));
  const sent: string[] = [];
  const up = new TextureUploader({ initTexture: (t) => { sent.push(t.name); } });
  up.add(root); up.add(root);
  assert.equal(up.pending, 3, 'the three materials are read first (a second add of the same root adds none)');
  assert.equal(up.step(), true); assert.deepEqual(sent, [], 'the first step reads the materials and sends nothing');
  assert.equal(up.pending, 5, 'each picture once (a shared one, a second add), none without a picture');
  let steps = 0; while (up.step()) steps++; steps++;
  assert.equal(steps, 5, 'one texture a step');
  assert.deepEqual(sent, ['strands', 'plate', 'times', 'map', 'blank'], 'largest first');
  assert.deepEqual(texturesUnder(root).map((t) => t.name).sort(), [...sent].sort(), 'nothing is left for the first frame');
});

test('the slot runs the texture job one step a slice (budget 0), with a rest between, so one picture is the most a slice sends', () => {
  let t = 0; const posts: (() => void)[] = []; const timers: { at: number; fn: () => void }[] = []; const sliced: number[] = [];
  const env: QuietEnv = {
    now: () => t, held: () => 0, onCalm: () => () => undefined,
    after: (fn, ms) => { timers.push({ at: t + ms, fn }); return timers.length; }, cancel: () => undefined,
    post: (fn) => posts.push(fn), input: { last: () => -1e9, down: () => false },
    sliced: (_tag, a, b) => sliced.push(b - a),
  };
  const q = createQuiet(env);
  let n = 0;
  q.whenQuiet(() => { t += 3; return ++n >= 6; }, { tag: 'upload-textures', budgetMs: 0 });
  for (let g = 0; g < 200 && (posts.length || timers.length); g++) {
    if (posts.length) { posts.shift()!(); continue; }
    timers.sort((a, b) => a.at - b.at); const x = timers.shift()!; t = Math.max(t, x.at); x.fn();
  }
  assert.equal(n, 6); assert.equal(sliced.length, 6, 'six slices for six textures');
  assert.ok(sliced.every((ms) => ms === 3), 'each slice is one step');
});


// 3 Dec, iPhone ?perf at 1778a29b: one step of the slot took 83 ms, a large picture sent in one call. A picture held as bytes (a DataTexture: the Lobule's plate, strands and times)
// larger than two bands goes in bands of rows, level by level, one a slice. 5 Dec, iPhone ?perf at 00e43f8b: bands were cut out of a bitmap on the page (createImageBitmap with a crop,
// a copy of the whole picture each in WebKit), 170 to 250 ms at the start of each stain's upload; now a band is a row range of the bytes, and a bitmap is never cut.
class FakeBitmap { width: number; height: number; closed = false; constructor(w: number, h: number) { this.width = w; this.height = h; } close(): void { this.closed = true; } }
(globalThis as { ImageBitmap?: unknown }).ImageBitmap ??= FakeBitmap;
const Bmp = (globalThis as unknown as { ImageBitmap: typeof FakeBitmap }).ImageBitmap;

/** A renderer that keeps three's books as three does (WebGLTextures.js uploadTexture): the room is made, the picture sent when its source is ready, the versions written, onUpdate called. */
function fakeRenderer() {
  const props = new Map<object, Record<string, unknown>>(), get = (o: object) => { let r = props.get(o); if (!r) props.set(o, r = {}); return r; };
  const log: string[] = [], bands: { level: number; y: number; w: number; h: number; bytes: number; first: number }[] = [];
  let rooms = 0;
  const r: TextureRenderer = {
    initTexture: (t) => {
      const src = t.source as unknown as { dataReady: boolean; version: number };
      if (!get(t).__webglTexture) { get(t).__webglTexture = { name: t.name }; rooms++; }
      if (get(t.source).__version !== src.version) {
        log.push(src.dataReady ? 'whole' : 'room');
        get(t.source).__version = src.version;
        t.onUpdate?.(t);
      }
      get(t).__version = t.version;
    },
    properties: { get },
    state: {
      bindTexture: () => undefined, pixelStorei: () => undefined,
      texSubImage2D: (...a: unknown[]) => {
        const d = a[8] as Uint8Array;
        bands.push({ level: a[1] as number, y: a[3] as number, w: a[4] as number, h: a[5] as number, bytes: d.length, first: d[0]! });
        log.push('band');
      },
    },
    getContext: () => ({ TEXTURE_2D: 1, RGBA: 2, UNSIGNED_BYTE: 3, texStorage2D: () => undefined, texSubImage2D: () => undefined, generateMipmap: () => undefined }),
  };
  /** What three's next draw does with the texture (WebGLTextures.js setTexture2D): uploads it again when its version is not the one it last wrote. */
  const drawWouldUpload = (t: Texture) => get(t).__version !== t.version;
  return { r, log, bands, rooms: () => rooms, drawWouldUpload, get };
}
/** A picture held as bytes, as the plate worker makes it: each row's first byte is its row number (mod 256) and its level, so a band's first byte says where it came from. */
const bytes = (name: string, w = 4096, h = 2048, levels = true): DataTexture => {
  const lv = (lw: number, lh: number, k: number) => { const d = new Uint8Array(lw * lh * 4); for (let y = 0; y < lh; y++) d[y * lw * 4] = (y + k * 16) % 256; return { data: d, width: lw, height: lh }; };
  const t = new DataTexture(null, w, h); t.name = name; t.image = lv(w, h, 0) as never;
  if (levels) { const ms = [t.image as { width: number; height: number }]; for (let k = 1, lw = w, lh = h; lw > 1 || lh > 1; k++) { lw = Math.max(1, lw >> 1); lh = Math.max(1, lh >> 1); ms.push(lv(lw, lh, k)); } t.mipmaps = ms as never; t.minFilter = LinearMipmapLinearFilter; }
  t.needsUpdate = true; return t;
};

test('a large byte picture goes to the GPU in bands of rows, level by level: every row of every level once, nothing cut, three\'s books as after a whole upload', () => {
  const f = fakeRenderer(), t = bytes('strands');
  let updated = 0, bandsAtUpdate = -1;
  t.onUpdate = () => { updated++; bandsAtUpdate = f.bands.length; };
  const root = new Group(); root.add(new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { uStr: { value: t } } })));
  const up = new TextureUploader(f.r); up.add(root);
  let steps = 0;
  while (up.step()) steps++;
  assert.equal(f.log[0], 'room', 'the room is made first, nothing sent with it');
  assert.ok(!f.log.includes('whole'), 'never the whole picture in one call');
  for (let level = 0, lw = 4096, lh = 2048; level < t.mipmaps.length; level++, lw = Math.max(1, lw >> 1), lh = Math.max(1, lh >> 1)) {
    const mine = f.bands.filter((b) => b.level === level);
    let y = 0;
    for (const b of mine) {
      assert.equal(b.y, y, `level ${level}: the bands follow on, no gap, no overlap`); assert.equal(b.w, lw);
      assert.ok(b.w * b.h <= BAND_TEXELS || b.h === 1, `a band is at most ${BAND_TEXELS} texels`);
      assert.equal(b.bytes, b.w * b.h * 4, 'a band sends its own rows\' bytes, no more'); assert.equal(b.first, (b.y + level * 16) % 256, 'and they are its rows');
      y += b.h;
    }
    assert.equal(y, lh, `every row of level ${level} sent`);
  }
  assert.equal(updated, 1, 'onUpdate once'); assert.equal(bandsAtUpdate, f.bands.length, '... after the last band');
  assert.ok(steps >= f.bands.length, 'one band a slice at most');
  assert.equal(f.drawWouldUpload(t), false, 'the first draw sends nothing');
});

test('a draw before the last band sends the picture whole, as before, and the bands stop', () => {
  const f = fakeRenderer(), t = bytes('plate', 2048, 2048);
  const root = new Group(); root.add(new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { u: { value: t } } })));
  const up = new TextureUploader(f.r); up.add(root); up.step();
  up.step(); up.step(); up.step();
  const sent = f.bands.length;
  assert.ok(sent >= 1 && sent < 4, `part sent (${sent} bands)`);
  assert.equal(f.drawWouldUpload(t), true, 'a draw now would send the picture whole');
  f.r.initTexture(t);
  assert.equal(f.log.at(-1), 'whole');
  while (up.step());
  assert.equal(f.bands.length, sent, 'no band after the whole picture');
  assert.equal(f.drawWouldUpload(t), false);
});

test('a bitmap is never cut on the page: a large one goes whole, in one step, as three sends it (WebKit copies the whole picture for every cut)', () => {
  const f = fakeRenderer(), bmp = new Texture(new Bmp(4096, 2048) as never), canvasLike = new Texture({ width: 4096, height: 2048 } as never), small = bytes('small', 1024, 1024, false);
  bmp.name = 'bitmap'; canvasLike.name = 'canvas'; for (const t of [bmp, canvasLike]) t.needsUpdate = true;
  const root = new Group(); root.add(new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { a: { value: canvasLike }, b: { value: small }, c: { value: bmp } } })));
  const up = new TextureUploader(f.r); up.add(root);
  let steps = 1; while (up.step()) steps++;
  assert.equal(steps, 4, 'the materials read, then one picture a step'); assert.deepEqual(f.log, ['whole', 'whole', 'whole']); assert.equal(f.bands.length, 0);
  const warm = readFileSync('src/scene/materials/warm.ts', 'utf8');
  assert.ok(!/createImageBitmap\(/.test(warm.replace(/^\s*\/\/.*$/gm, '')), 'no bitmap is made or cut by the uploader');
});

test('a kept texture laid with a new picture finds its room: no second room, three keys it the same both ways', () => {
  const f = fakeRenderer(), t = bytes('lobule strands');
  const up1 = new TextureUploader(f.r); up1.addTexture(t); while (up1.step());
  // (a draw by three itself on the same texture: the key it makes must be the one the uploader made, or three makes another GL texture and its room)
  const key = JSON.stringify([t.mipmapsAutoUpdate, t.generateMipmaps]);
  const again = bytes('again'); t.image = again.image; t.mipmaps = again.mipmaps; t.needsUpdate = true;
  const up2 = new TextureUploader(f.r); up2.addTexture(t); while (up2.step());
  assert.equal(f.rooms(), 1, 'one GL texture, one room');
  assert.equal(JSON.stringify([t.mipmapsAutoUpdate, t.generateMipmaps]), key, 'nothing three keys its GL texture on was changed');
});

test('the materials are read a few dozen a step, never all in the step the job is made in (850 of them were 6 to 8 ms, in the 27 ms "lobule plate" step)', () => {
  const root = new Group(), pics: Texture[] = [];
  for (let i = 0; i < 300; i++) { const p = pic(64, 64, `p${i}`); pics.push(p); root.add(new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { u: { value: p }, many: { value: new Array(5000).fill(0) } } }))); }
  const sent: string[] = [];
  const up = new TextureUploader({ initTexture: (t) => { sent.push(t.name); } });
  up.add(root);
  let reads = 0; while (up.pending > 0 && sent.length === 0) { up.step(); reads++; }
  assert.equal(reads, Math.ceil(300 / MATERIALS_A_STEP) + 1, `${reads} steps before the first picture (the reads, then the first upload)`);
  while (up.step());
  assert.equal(sent.length, 300);
});

// 3 Dec, iPhone ?perf at 7ea7faee (upload-textures worst step 142 ms): a large bitmap a draw had already sent (the view on screen drew it first) was taken by the job as new: its room was made
// again and the texture marked for update, so the picture went to the GPU a second time, and a draw of it before the last band sent it whole inside that frame.
test('a large picture already on the GPU is not sent again: no room, no band, no mark for the next draw', () => {
  const f = fakeRenderer(), t = bytes('already');
  f.r.initTexture(t);   // (a draw sent it whole)
  f.log.length = 0; f.bands.length = 0;
  const v = t.version;
  const root = new Group(); root.add(new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { u: { value: t } } })));
  const up = new TextureUploader(f.r); up.add(root);
  while (up.step());
  assert.deepEqual(f.log, [], 'nothing sent'); assert.equal(f.bands.length, 0, 'no band sent');
  assert.equal(t.version, v, 'not marked for update'); assert.equal(f.drawWouldUpload(t), false, 'the next draw sends nothing');
});

// 5 Dec, iPhone ?perf at 1286beef: frames #822 and #823 each sent eight 2 MB bands inside the frame's 4 ms of page time, and each was followed by a gap of about 400 ms. The page's
// time cannot see the GPU's copy; the frame's share is counted in bytes (warm.ts UploadPace), set by the gap after a frame that sent, and a band is cut to the share left.
test('a band is cut to the bytes the frame has left (one row at least), and the rows still follow on to the last', () => {
  const f = fakeRenderer(), t = bytes('strands', 4096, 2048, false);
  const root = new Group(); root.add(new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { uStr: { value: t } } })));
  const up = new TextureUploader(f.r); up.add(root);
  up.step(); up.step();   // (the materials, then the room)
  assert.equal(up.step(4096 * 4 * 10), true); assert.equal(f.bands.at(-1)!.h, 10, 'ten rows for ten rows\' bytes'); assert.equal(up.sentBytes, 4096 * 4 * 10, 'and it says what it sent');
  up.step(1); assert.equal(f.bands.at(-1)!.h, 1, 'a share smaller than a row still sends one row');
  while (up.step(1 << 20)) { /* the rest */ }
  assert.equal(f.bands.reduce((n, b) => n + b.h, 0), 2048, 'every row once'); assert.equal(f.drawWouldUpload(t), false);
});

test('the frame\'s share of bytes follows the gap after a frame that sent: cut to the rate a slow gap shows, grown after a quick one, never judged across a frame that did not follow', async () => {
  const { UploadPace, PACE_START_BYTES, PACE_MIN_BYTES, PACE_MAX_BYTES, PACE_TARGET_MS } = await import('../src/scene/materials/warm.ts');
  const MB = 1 << 20;
  const p = new UploadPace();
  p.begin(1, 0); assert.equal(p.left, PACE_START_BYTES);
  p.spend(16 * MB); p.begin(2, 420);
  assert.equal(p.share, Math.round(16 * MB * PACE_TARGET_MS / 420), 'the iPhone\'s 16 MB then 420 ms: the share is what the GPU carried in the target');
  assert.ok(p.share < MB, 'well under one old 2 MB band');
  // (a quick gap after a share used up: half again)
  const was = p.share; p.spend(p.left); p.begin(3, 436); assert.equal(p.share, Math.round(was * 1.5));
  // (a share not used up is not grown on a quick gap)
  const was2 = p.share; p.spend(1); p.begin(4, 452); assert.equal(p.share, was2);
  // (the clock's own cadence, ambient frames 42 ms apart, is no slowness)
  const was3 = p.share; p.spend(p.left); p.begin(5, 494, 42); assert.equal(p.share, Math.round(was3 * 1.5));
  // (a frame's own work is not the GPU's: a 60 ms gap after 52 ms of labels in the frame that sent, iPhone ?perf at e405279b, cut the share and an H&E waited 414 ms)
  const was5 = p.share; p.spend(p.left); p.begin(6, 494 + 60, 0, 52); assert.equal(p.share, Math.round(was5 * 1.5), 'the wait after its work was a display tick');
  p.spend(p.left); p.begin(7, 554 + 120, 0, 52); assert.ok(p.share < was5, 'a long wait after the work still cuts it');
  p.share = was5;
  // (a frame that is not the next one: the gap is the page resting, not the GPU)
  const was4 = p.share; p.spend(p.left); p.begin(9, 5000); assert.equal(p.share, was4);
  // (once the sending is over, the next gap is not judged)
  p.spend(MB); p.rest(); p.begin(10, 6000); assert.equal(p.share, was4);
  // (bounds)
  p.spend(1); p.begin(11, 1e6); assert.equal(p.share, PACE_MIN_BYTES);
  for (let k = 12; k < 40; k++) { p.spend(p.left); p.begin(k, 1e6 + k * 16); }
  assert.equal(p.share, PACE_MAX_BYTES);
});

test('a frame sends pictures until its share of bytes is spent, one step at least', async () => {
  const { UploadPace } = await import('../src/scene/materials/warm.ts');
  const { stepUpload } = await import('../src/scene/micro3d/lobule3d.ts');
  const MB = 1 << 20, p = new UploadPace(); p.share = 5 * MB; p.begin(1, 0);
  let steps = 0;
  const up = { sentBytes: 0, step(max = Infinity) { steps++; this.sentBytes = Math.min(2 * MB, max); return true; } };
  assert.equal(stepUpload(up, () => 0, 1e9, p), true);
  assert.equal(steps, 3, '2 + 2 + the 1 MB left'); assert.equal(p.left, 0);
  steps = 0; assert.equal(stepUpload(up, () => 0, 1e9, p), true); assert.equal(steps, 1, 'a share spent still sends one step');
});

// 7 Dec (a note from the black-liver work): bands send only the levels a picture HOLDS. A byte picture whose smaller levels the GPU is to make (generateMipmaps, a mipmap filter,
// no levels of its own) was cut into bands like any other, and nothing made its levels after the last band: a minified draw sampled empty levels, black. It goes whole now, and three
// makes the levels with it; a picture that brings its levels (every worker's, mip-chain.ts) still goes in bands.
test('a large byte picture with no levels of its own, whose levels the GPU makes, goes whole (three makes them); one that brings its levels, or needs none, goes in bands', () => {
  const run = (t: DataTexture) => { const f = fakeRenderer(), up = new TextureUploader(f.r); up.addTexture(t); while (up.step()) { /* (every step) */ } return f; };
  const gpuLevels = bytes('nodules', 4096, 2048, false); gpuLevels.generateMipmaps = true; gpuLevels.minFilter = LinearMipmapLinearFilter;
  const a = run(gpuLevels);
  assert.deepEqual(a.log, ['whole'], 'sent whole, its levels made with it');
  assert.equal(a.bands.length, 0, 'no band');
  const own = run(bytes('strands', 4096, 2048, true));
  assert.ok(own.bands.length > 1 && own.log[0] === 'room', 'a picture that brings its levels goes in bands');
  const flat = bytes('window', 4096, 2048, false); flat.generateMipmaps = false; flat.minFilter = LinearFilter;
  assert.ok(run(flat).bands.length > 1, 'a picture read with no levels goes in bands');
});

test('a tapped stain\'s pictures go up at the page\'s pace, whatever share the figure frames were cut to (iPhone ?perf at 229357a9: Reticulin ready at 1.1 s, fading at 5.6 s)', async () => {
  const { UploadPace, rushPace, RUSH_FRAME_MS } = await import('../src/scene/materials/warm.ts');
  const { stepUpload } = await import('../src/scene/micro3d/lobule3d.ts');
  const MB = 1 << 20, p = new UploadPace(); p.share = 1 << 18; p.begin(1, 0);
  const sent: number[] = [];
  const up = { sentBytes: 0, step(max = Infinity) { this.sentBytes = Math.min(2 * MB, max); sent.push(this.sentBytes); return sent.length < 40; } };
  let t = 0;
  stepUpload(up, () => (t += 0.25), 1e9, p);
  assert.equal(sent.length, 1, 'the cut share sends one band a frame');
  sent.length = 0; t = 0;
  assert.equal(stepUpload(up, () => (t += 0.25), RUSH_FRAME_MS, rushPace), false, 'the whole picture in the frame\'s page time');
  assert.equal(sent.length, 40); assert.ok(sent.every((b) => b === 2 * MB), 'whole bands, not the cut share');
});

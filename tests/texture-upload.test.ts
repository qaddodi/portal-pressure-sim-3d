// The hidden views' pictures are sent to the GPU before they are first shown, one texture per idle slice (materials/warm.ts TextureUploader, Stage.tsx 'upload-textures').
// 3 Dec, iPhone ?perf in a talk: the first Lobule frame took 153 ms "most in render" with no late program: its 2048 px plates (mipmapped) and 4096 x 2048 strands were uploaded by that frame.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group, Mesh, PlaneGeometry, ShaderMaterial, Texture, MeshBasicMaterial, LinearMipmapLinearFilter } from 'three';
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


// 3 Dec, iPhone ?perf at 1778a29b: one step of the slot took 83 ms, a large picture sent in one call. A bitmap larger than two bands goes in bands of rows, one a slice.
class FakeBitmap { width: number; height: number; closed = false; constructor(w: number, h: number) { this.width = w; this.height = h; } close(): void { this.closed = true; } }
(globalThis as { ImageBitmap?: unknown }).ImageBitmap ??= FakeBitmap;
const Bmp = (globalThis as unknown as { ImageBitmap: typeof FakeBitmap }).ImageBitmap;

/** A renderer that keeps three's books as three does (WebGLTextures.js uploadTexture): the room is made, the picture sent when its source is ready, the versions written, onUpdate called. */
function fakeRenderer() {
  const props = new Map<object, Record<string, unknown>>(), get = (o: object) => { let r = props.get(o); if (!r) props.set(o, r = {}); return r; };
  const log: string[] = [], rows: [number, number][] = [];
  let mips = 0;
  const r: TextureRenderer = {
    initTexture: (t) => {
      const src = t.source as unknown as { dataReady: boolean; version: number };
      get(t).__webglTexture ??= { name: t.name };
      if (get(t.source).__version !== src.version) {
        log.push(src.dataReady ? 'whole' : 'room');
        if (src.dataReady) rows.push([0, (t.image as FakeBitmap).height]);
        if (t.mipmapsAutoUpdate && t.generateMipmaps) mips++;
        get(t.source).__version = src.version;
        t.onUpdate?.(t);
      }
      get(t).__version = t.version;
    },
    properties: { get },
    state: { bindTexture: () => undefined, texSubImage2D: (...a: unknown[]) => { const b = a[6] as FakeBitmap; rows.push([a[3] as number, b.height]); log.push('band'); } },
    getContext: () => ({ TEXTURE_2D: 1, RGBA: 2, UNSIGNED_BYTE: 3, texStorage2D: () => undefined, texSubImage2D: () => undefined, generateMipmap: () => { mips++; } }),
  };
  /** What three's next draw does with the texture (WebGLTextures.js setTexture2D): uploads it again when its version is not the one it last wrote. */
  const drawWouldUpload = (t: Texture) => get(t).__version !== t.version;
  return { r, log, rows, mips: () => mips, drawWouldUpload, get };
}
const big = (name: string) => {
  const t = new Texture(new Bmp(4096, 2048) as never); t.name = name; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.needsUpdate = true; return t;
};
const crops: FakeBitmap[] = [];
const crop = (src: ImageBitmap, _y: number, h: number) => { const b = new Bmp(src.width, h); crops.push(b); return Promise.resolve(b as unknown as ImageBitmap); };
const tick = () => new Promise<void>((res) => { setImmediate(res); });

test('a large bitmap goes to the GPU in bands of rows, one a slice: every row once, its levels once at the end, three\'s books as after a whole upload', async () => {
  crops.length = 0;
  const f = fakeRenderer(), t = big('strands');
  let updated = 0, bandsAtUpdate = -1;
  t.onUpdate = () => { updated++; bandsAtUpdate = f.log.filter((x) => x === 'band').length; };
  const root = new Group(); root.add(new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { uStr: { value: t } } })));
  const up = new TextureUploader(f.r, crop); up.add(root);
  let steps = 0;
  while (up.step()) { steps++; await tick(); }
  assert.equal(f.log[0], 'room', 'the room is made first, nothing sent with it');
  assert.ok(!f.log.includes('whole'), 'never the whole picture in one call');
  const sorted = [...f.rows].sort((a, b) => a[0] - b[0]);
  let y = 0; for (const [at, h] of sorted) { assert.equal(at, y, 'the bands follow on, no gap, no overlap'); assert.ok(h * 4096 <= BAND_TEXELS, `a band is at most ${BAND_TEXELS} texels`); y += h; }
  assert.equal(y, 2048, 'every row sent');
  assert.equal(f.mips(), 1, 'the levels made once, after the last band');
  assert.equal(updated, 1, 'onUpdate (which lets the bitmap go) once');
  assert.equal(bandsAtUpdate, f.rows.length, '... after the last band');
  assert.ok(steps >= f.rows.length, 'one band a slice at most');
  assert.equal(f.drawWouldUpload(t), false, 'the first draw sends nothing');
  assert.ok(crops.every((b) => b.closed), 'every band\'s bitmap let go');
});

test('a draw before the last band sends the picture whole, as before, and the bands stop', async () => {
  crops.length = 0;
  const f = fakeRenderer(), t = big('plate');
  const root = new Group(); root.add(new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { u: { value: t } } })));
  const up = new TextureUploader(f.r, crop); up.add(root); up.step();
  up.step(); await tick(); up.step(); await tick(); up.step(); await tick();
  const sent = f.log.filter((x) => x === 'band').length;
  assert.ok(sent >= 1 && sent < 4, `part sent (${sent} bands)`);
  assert.equal(f.drawWouldUpload(t), true, 'a draw now would send the picture whole');
  f.r.initTexture(t);
  assert.equal(f.log.at(-1), 'whole');
  while (up.step()) await tick();
  await tick();
  assert.equal(f.log.filter((x) => x === 'band').length, sent, 'no band after the whole picture');
  assert.equal(f.drawWouldUpload(t), false);
  assert.ok(crops.every((b) => b.closed), 'the bands not sent are let go');
});

test('a canvas, a small bitmap or a renderer without WebGL2 is sent whole, in one step', () => {
  const f = fakeRenderer(), canvasLike = new Texture({ width: 4096, height: 2048 } as never), small = new Texture(new Bmp(1024, 1024) as never);
  canvasLike.name = 'canvas'; small.name = 'small'; canvasLike.needsUpdate = true; small.needsUpdate = true;
  const root = new Group(); root.add(new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { a: { value: canvasLike }, b: { value: small } } })));
  const up = new TextureUploader(f.r, crop); up.add(root);
  let steps = 1; while (up.step()) steps++;
  assert.equal(steps, 3, 'the materials read, then one picture a step'); assert.deepEqual(f.log, ['whole', 'whole']);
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
test('a large bitmap already on the GPU is not sent again: no room, no band, no mark for the next draw', async () => {
  crops.length = 0;
  const f = fakeRenderer(), t = big('already');
  f.r.initTexture(t);   // (a draw sent it whole)
  f.log.length = 0; f.rows.length = 0;
  const v = t.version;
  const root = new Group(); root.add(new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { u: { value: t } } })));
  const up = new TextureUploader(f.r, crop); up.add(root);
  while (up.step()) await tick();
  assert.deepEqual(f.log, [], 'nothing sent'); assert.equal(crops.length, 0, 'no band cut');
  assert.equal(t.version, v, 'not marked for update'); assert.equal(f.drawWouldUpload(t), false, 'the next draw sends nothing');
});

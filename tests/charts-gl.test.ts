// The charts' GPU drawer in a fake browser (no GL in node): every chart of a page must get its picture however many there are. The first version made a WebGL context per
// chart; a browser keeps about 16 and drops the oldest silently, so the first charts of the ?charts gallery drew their words and none of their shapes (19 Nov 2026).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { ChartGL, resetSharedGL, sharedClients, flushCharts, planAtlas, chartSurfaceStats, screenRoom, ATLAS_PX, SHRINK_MS, MAX_SIDE, type AtlasItem } from '../src/ui/charts/gl.ts';
import { driveClockTime } from '../src/clock/frame.ts';
import { tessellate } from '../src/ui/charts/geometry.ts';
import type { Frame } from '../src/ui/charts/scene.ts';
import { budgets } from './budgets.ts';

const CONTEXT_CAP = budgets(import.meta.url).CONTEXT_CAP;
interface Rect { x: number; y: number; w: number; h: number }
interface World { webgl: number; drawn: Map<unknown, number>; lostDedicated: number; offscreen: FakeOffscreen | null; calls: Map<string, number>;
  /** each drawArrays on the shared surface: the vertices it read (a chart's own mesh), the viewport and scissor box it was drawn with */
  draws: { verts: unknown; viewport: Rect; scissor: Rect | null }[]; transfers: number; resizes: number;
  /** the sampled targets made (samples, width, height) and the resolves into the surface (width, height), and the attributes of the last shared context asked for */
  sampled?: number[][]; blits?: number[][]; attrs?: { antialias?: boolean; preserveDrawingBuffer?: boolean } }
let world: World;

/** A WebGL2 context that records what is drawn: every method is a no-op, drawArrays is counted. */
function fakeGL(owner: object, w: World) {
  let verts: unknown = null, viewport: Rect = { x: 0, y: 0, w: 0, h: 0 }, scissor: Rect = { x: 0, y: 0, w: 0, h: 0 }, scissorOn = false;
  const SCISSOR_TEST = 0xC11;
  return new Proxy({}, {
    get(_t, k: string) {
      if (k === 'SCISSOR_TEST') return SCISSOR_TEST;
      if (k === 'bufferSubData') return (_t: number, _o: number, d: unknown) => { verts = d; w.calls.set(k, (w.calls.get(k) ?? 0) + 1); };
      if (k === 'viewport') return (x: number, y: number, ww: number, h: number) => { viewport = { x, y, w: ww, h }; };
      if (k === 'scissor') return (x: number, y: number, ww: number, h: number) => { scissor = { x, y, w: ww, h }; };
      if (k === 'enable') return (c: number) => { if (c === SCISSOR_TEST) scissorOn = true; };
      if (k === 'disable') return (c: number) => { if (c === SCISSOR_TEST) scissorOn = false; };
      if (k === 'drawArrays') return (_m: number, _f: number, n: number) => { w.drawn.set(owner, (w.drawn.get(owner) ?? 0) + n); w.draws.push({ verts, viewport, scissor: scissorOn ? scissor : null }); };
      if (k === 'renderbufferStorageMultisample') return (_t: number, n: number, _f: number, ww: number, h: number) => { (w.sampled ??= []).push([n, ww, h]); };
      if (k === 'blitFramebuffer') return (...a: number[]) => { assert.deepEqual(a.slice(0, 4), a.slice(4, 8), 'pixel for pixel'); (w.blits ??= []).push(a.slice(2, 4)); };
      if (k === 'getShaderParameter' || k === 'getProgramParameter') return () => true;
      if (k === 'getAttribLocation') return () => 0;
      if (k === 'getExtension') return () => ({ loseContext() { /* */ } });
      return () => { w.calls.set(k, (w.calls.get(k) ?? 0) + 1); return {}; };
    },
  });
}
class Emitter { private fns = new Map<string, ((e: unknown) => void)[]>(); addEventListener(t: string, f: (e: unknown) => void) { this.fns.set(t, [...(this.fns.get(t) ?? []), f]); } fire(t: string) { for (const f of this.fns.get(t) ?? []) f({ preventDefault() { /* */ } }); } }
class FakeOffscreen extends Emitter {
  private w = 1; private h = 1; ctx: object | null = null;
  constructor(w = 1, h = 1) { super(); this.w = w; this.h = h; world.offscreen = this; }
  // (a new size makes the surface's buffers again: counted)
  get width() { return this.w; } set width(v: number) { if (v !== this.w) world.resizes++; this.w = v; }
  get height() { return this.h; } set height(v: number) { if (v !== this.h) world.resizes++; this.h = v; }
  getContext(kind: string, attrs?: { antialias?: boolean; preserveDrawingBuffer?: boolean }) { if (kind !== 'webgl2') return null; world.webgl++; world.attrs = attrs; return (this.ctx ??= fakeGL(this, world)); }
  transferToImageBitmap() { world.transfers++; return { w: this.w, h: this.h, n: world.transfers, close() { /* */ } }; }
}
type Bmp = { w: number; h: number; n: number };
class FakeCanvas extends Emitter {
  style: Record<string, string> = {};
  width = 300; height = 150; shown: { w: number; h: number } | null = null; own: object | null = null; dead = false;
  /** the last copy into this canvas: from which hand-over, the piece (top-left origin) and where it went */
  copy: { bmp: Bmp; sx: number; sy: number; sw: number; sh: number; dx: number; dy: number; dw: number; dh: number } | null = null;
  static live: FakeCanvas[] = [];
  getContext(kind: string) {
    if (kind === '2d') return { imageSmoothingEnabled: true, clearRect() { /* */ }, drawImage: (bmp: Bmp, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) => { this.shown = { w: sw, h: sh }; this.copy = { bmp, sx, sy, sw, sh, dx, dy, dw, dh }; } };
    if (kind !== 'webgl2') return null;
    // a dedicated context: a browser keeps CONTEXT_CAP and loses the oldest silently
    world.webgl++;
    FakeCanvas.live.push(this);
    if (FakeCanvas.live.length > CONTEXT_CAP) { const old = FakeCanvas.live.shift()!; old.dead = true; world.lostDedicated++; old.fire('webglcontextlost'); }
    return (this.own ??= fakeGL(this, world));
  }
}
const frame: Frame = { w: 200, h: 80, label: '', shapes: [{ k: 'rect', x: 0, y: 0, w: 200, h: 80, r: 10, fill: [0.1, 0.1, 0.1, 0.1] }, { k: 'line', x1: 0, y1: 40, x2: 200, y2: 40, pen: { color: [0, 0, 0, 1], w: 2 } }] };
const mesh = tessellate(frame);

beforeEach(() => {
  world = { webgl: 0, drawn: new Map(), lostDedicated: 0, offscreen: null, calls: new Map(), draws: [], transfers: 0, resizes: 0 };
  driveClockTime(null);
  FakeCanvas.live = [];
  resetSharedGL();
  (globalThis as Record<string, unknown>).OffscreenCanvas = FakeOffscreen;
});

test('forty charts on one page all get their picture, from one GPU context', () => {
  const charts = Array.from({ length: 40 }, () => { const c = new FakeCanvas(); const g = new ChartGL(c as unknown as HTMLCanvasElement); g.size(200, 80, 2); g.draw(mesh); return { c, g }; });
  flushCharts();
  assert.equal(world.webgl, 1, 'one WebGL context for all the charts');
  assert.equal(sharedClients(), 40);
  for (const { c, g } of charts) { assert.ok(g.shared && g.ok); assert.deepEqual(c.shown, { w: 400, h: 160 }, 'the chart shows a picture of its own size at 2x'); }
  assert.ok((world.drawn.get(world.offscreen) ?? 0) >= 40 * mesh.verts.length / 6, 'every mesh was drawn');
});

test('when the shared context is lost and comes back, every chart draws its last picture again', () => {
  const charts = Array.from({ length: 5 }, () => { const c = new FakeCanvas(); const g = new ChartGL(c as unknown as HTMLCanvasElement); g.size(200, 80, 1); g.draw(mesh); return { c, g }; });
  flushCharts();
  const off = world.offscreen!, before = world.drawn.get(off)!;
  off.fire('webglcontextlost');
  charts.forEach(({ c }) => { c.shown = null; });
  charts[0]!.g.draw(mesh); flushCharts();
  assert.equal(world.drawn.get(off), before, 'nothing is drawn into a lost context');
  off.fire('webglcontextrestored'); flushCharts();
  for (const { c } of charts) assert.deepEqual(c.shown, { w: 200, h: 80 }, 'each chart shows its picture again');
});

test('a chart on the shared context is told it came back, as one with its own is; a program that will not build on the way back leaves the charts not ok, never with dead handles (audit 10 Dec)', () => {
  const c = new FakeCanvas(); const g = new ChartGL(c as unknown as HTMLCanvasElement); g.size(200, 80, 1); g.draw(mesh); flushCharts();
  let told = 0; g.onRestored = () => { told++; };
  const off = world.offscreen!;
  off.fire('webglcontextlost'); off.fire('webglcontextrestored');
  assert.equal(told, 1); assert.ok(g.ok);
  // the next loss comes back with a driver that will not link the program
  off.fire('webglcontextlost');
  const gl = off.ctx as Record<string, unknown>;
  off.ctx = new Proxy({}, { get: (_t, k: string) => (k === 'getProgramParameter' ? () => false : Reflect.get(gl, k)) });
  assert.doesNotThrow(() => off.fire('webglcontextrestored'));
  assert.equal(g.ok, false, 'not ok: the charts fall back rather than draw with the lost program');
});

test('a chart that is let go leaves the shared drawer, and its canvas is not resized before it draws (no blank flash)', () => {
  const c = new FakeCanvas(), g = new ChartGL(c as unknown as HTMLCanvasElement);
  g.size(200, 80, 1); g.draw(mesh); flushCharts();
  g.size(300, 120, 1);
  assert.deepEqual(c.shown, { w: 200, h: 80 }, 'still the old picture until the next draw');
  g.dispose();
  assert.equal(sharedClients(), 0);
});

test('a browser with no WebGL2 on an OffscreenCanvas falls back to a context per chart, and says so', () => {
  delete (globalThis as Record<string, unknown>).OffscreenCanvas;
  resetSharedGL();
  const c = new FakeCanvas(), g = new ChartGL(c as unknown as HTMLCanvasElement);
  g.size(200, 80, 1); g.draw(mesh);
  assert.equal(g.shared, false);
  assert.ok(g.ok);
  assert.ok((world.drawn.get(c) ?? 0) > 0);
});

test('a chart\'s canvas is exactly its box in CSS px and its picture\'s size in pixels: no 300 x 150 left from its making, no stretching of a fractional box', () => {
  for (const dpr of [1, 2, 3]) {
    const c = new FakeCanvas(), g = new ChartGL(c as unknown as HTMLCanvasElement);
    g.size(447, 447, dpr); g.draw(tessellate({ ...frame, w: 447, h: 447 })); flushCharts();
    const r = Math.min(2, dpr);
    assert.equal(c.width, 447 * r); assert.equal(c.height, 447 * r);
    assert.equal(c.style.width, '447px'); assert.equal(c.style.height, '447px');
    assert.deepEqual(c.shown, { w: 447 * r, h: 447 * r });
  }
});

test('the shared vertex buffer is made once and written into on each paint, never made again for a mesh that fits (12-prong review P10-07)', () => {
  const charts = Array.from({ length: 6 }, () => { const c = new FakeCanvas(); const g = new ChartGL(c as unknown as HTMLCanvasElement); g.size(200, 80, 1); return g; });
  for (let f = 0; f < 30; f++) { for (const g of charts) g.draw(mesh); flushCharts(); }
  assert.equal(world.calls.get('bufferData') ?? 0, 1, 'made once');
  assert.equal(world.calls.get('bufferSubData'), 180, 'written on every paint');
  const big = tessellate({ ...frame, shapes: Array.from({ length: 4000 }, (_, i) => ({ k: 'rect' as const, x: i % 200, y: 0, w: 1, h: 80, r: 0, fill: [0, 0, 0, 1] as [number, number, number, number] })) });
  assert.ok(big.verts.byteLength > 64 * 1024, `a mesh past the first size (${big.verts.byteLength} bytes)`);
  charts[0]!.draw(big); flushCharts(); charts[1]!.draw(big); flushCharts();
  assert.equal(world.calls.get('bufferData'), 2, 'grown once for the bigger mesh');
});


// ── one hand-over a frame (iPhone ?perf at e1326940) ──
// The time line card draws its chart, its strip and about forty sparklines together on every new reading. Each chart drew alone on the shared surface, set to its own size, and handed it
// to its canvas on its own: forty waits for the GPU and a remake of the surface's buffers for every change of size, every frame ("painter bigtime-spark hand over" 11 to 23 ms, "bigtime-strip
// hand over (new size)" 3 to 11 ms). The rule now, for every chart and every screen: a frame's charts are drawn side by side on one surface that keeps its size, handed over once (more only
// when their pixels need it, never because there are more charts), and each canvas gets exactly its own piece.

/** The time line card's charts on a screen (CSS px): its chart, its strip, the sparklines, and two other cards' charts of other sizes. */
function timeline(vw: number, mainH: number, sparkW: number) {
  const w = Math.round(vw - 32);
  return [{ w, h: mainH }, { w, h: 56 }, ...Array.from({ length: 38 }, () => ({ w: sparkW, h: 28 })), { w: 320, h: 180 }, { w: 240, h: 140 }];
}
const SCREENS = [
  { name: 'iPhone 440 x 894 @3x', dpr: 3, boxes: timeline(440, 260, 96) },
  { name: 'iPad 1024 x 1366 @2x', dpr: 2, boxes: timeline(1024, 420, 120) },
  { name: 'Mac 1512 x 982 @2x', dpr: 2, boxes: timeline(1512, 460, 140) },
  { name: 'small window @1x', dpr: 1, boxes: timeline(800, 300, 110) },
];
/** a little generator, so the frames' mixes are the same on every run */
const rnd = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
const glRect = (c: FakeCanvas, surfaceH: number): Rect => ({ x: c.copy!.sx, y: surfaceH - c.copy!.sy - c.copy!.sh, w: c.copy!.sw, h: c.copy!.sh });
const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

for (const sc of SCREENS) {
  test(`${sc.name}: a frame's charts are handed over once, the surface keeps its size, and each canvas gets exactly its own piece`, () => {
    const charts = sc.boxes.map((b, i) => {
      const c = new FakeCanvas(), g = new ChartGL(c as unknown as HTMLCanvasElement), m = tessellate({ ...frame, w: b.w, h: b.h, shapes: frame.shapes.slice(0, 1 + (i % 2)) });
      g.size(b.w, b.h, sc.dpr);
      return { c, g, m, pw: Math.round(b.w * Math.min(2, sc.dpr)), ph: Math.round(b.h * Math.min(2, sc.dpr)) };
    });
    const r = rnd(7);
    let lastW = 0, lastH = 0;
    for (let f = 0; f < 60; f++) {
      // (the first frame draws them all, as the card opens; then any mix: the strip and the sparklines on a new reading, the chart alone, a card's chart alone, ...)
      const now = f === 0 ? charts : charts.filter(() => r() < 0.6);
      if (!now.length) continue;
      const before = new Map(charts.map((ch) => [ch, ch.c.copy]));
      const t0 = world.transfers;
      world.draws = [];
      for (const ch of now) ch.g.draw(ch.m);
      flushCharts();
      const hands = world.transfers - t0, px = now.reduce((a, ch) => a + ch.pw * ch.ph, 0);
      assert.ok(hands >= 1 && hands <= Math.max(1, Math.ceil(2 * px / ATLAS_PX)), `frame ${f}: ${now.length} charts handed over in ${hands} goes (the count follows the pixels, never the charts)`);
      if (px <= ATLAS_PX / 2) assert.equal(hands, 1, `frame ${f}: ${now.length} charts that fit are handed over once`);
      assert.ok(world.offscreen!.width >= lastW && world.offscreen!.height >= lastH, `frame ${f}: the surface only grows (it never takes each chart's size in turn)`);
      lastW = world.offscreen!.width; lastH = world.offscreen!.height;
      const H = world.offscreen!.height, byHand = new Map<number, Rect[]>();
      for (const ch of charts) {
        if (!now.includes(ch)) { assert.equal(ch.c.copy, before.get(ch), 'a chart not asked for keeps its picture'); continue; }
        const cp = ch.c.copy!;
        assert.ok(cp.bmp.n > t0, 'the chart took its piece from this frame\'s hand-over');
        assert.deepEqual([cp.sw, cp.sh, cp.dx, cp.dy, cp.dw, cp.dh], [ch.pw, ch.ph, 0, 0, ch.pw, ch.ph], 'its piece is its picture, copied pixel for pixel');
        assert.deepEqual([ch.c.width, ch.c.height], [ch.pw, ch.ph], 'its canvas is its picture\'s size');
        const piece = glRect(ch.c, H), mine = world.draws.filter((d) => d.verts === ch.m.verts);
        assert.ok(mine.length > 0, 'its mesh was drawn');
        for (const d of mine) { assert.deepEqual(d.viewport, piece, 'drawn where its piece is copied from'); assert.deepEqual(d.scissor, piece, 'and nowhere else (scissor)'); }
        assert.ok(piece.x >= 0 && piece.y >= 0 && piece.x + piece.w <= world.offscreen!.width && piece.y + piece.h <= H, 'inside the surface');
        const same = byHand.get(cp.bmp.n) ?? [];
        for (const o of same) assert.ok(!overlap(o, piece), 'no two pieces of one hand-over overlap');
        byHand.set(cp.bmp.n, [...same, piece]);
      }
    }
    assert.ok(world.resizes <= 4, `the surface settled on its size: made again ${world.resizes} times (a width and a height, at most twice) in 60 frames of ${charts.length} charts`);
    assert.equal(chartSurfaceStats().w, world.offscreen!.width);
  });
}

test('a chart with a picture under its shapes is drawn at the surface\'s corner, one to a hand-over, and its picture is kept inside its piece', () => {
  const unders: unknown[] = [];
  const mk = (w: number, h: number, under: boolean) => {
    const c = new FakeCanvas(), g = new ChartGL(c as unknown as HTMLCanvasElement), m = tessellate({ ...frame, w, h });
    g.size(w, h, 2);
    if (under) g.under = (gl, pw, ph) => { unders.push(m); gl.viewport(0, 0, pw, ph); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    return { c, g, m };
  };
  const a = mk(300, 300, true), b = mk(200, 120, true), rest = Array.from({ length: 10 }, () => mk(100, 28, false));
  for (const ch of [a, b, ...rest]) ch.g.draw(ch.m);
  world.draws = [];
  flushCharts();
  assert.equal(world.transfers, 2, 'two pictures under shapes: two hand-overs, the sparklines go with them');
  assert.equal(unders.length, 2);
  const H = world.offscreen!.height;
  for (const ch of [a, b]) {
    const p = glRect(ch.c, H);
    assert.deepEqual([p.x, p.y], [0, 0], 'at the corner its picture draws from');
  }
  // (the picture's own draws are clipped to its piece: the scissor is on and set to it)
  const own = world.draws.filter((d) => d.verts !== a.m.verts && d.verts !== b.m.verts && d.viewport.w === 600);
  for (const d of own) assert.deepEqual(d.scissor, { x: 0, y: 0, w: 600, h: 600 });
});

test('planAtlas: every chart is placed once, inside the surface, with no two of a hand-over overlapping; the surface is never smaller than it was; a picture under shapes sits at the corner', () => {
  const r = rnd(11);
  for (let k = 0; k < 400; k++) {
    const n = 1 + Math.floor(r() * 80);
    // (some runs of only narrow charts: a narrow surface must not grow past what a GPU allows)
    const narrow = r() < 0.2;
    const items: AtlasItem[] = Array.from({ length: n }, () => ({ pw: 1 + Math.floor(r() ** 3 * (narrow ? 200 : 3000)), ph: 1 + Math.floor(r() ** 3 * 1500), under: r() < 0.08 }));
    const cur = r() < 0.5 ? { w: 0, h: 0 } : { w: Math.floor(r() * 2000), h: Math.floor(r() * 1200) };
    const p = planAtlas(items, cur);
    assert.ok(p.w >= cur.w && p.h >= cur.h, 'never smaller than it was');
    assert.ok(p.w <= Math.max(cur.w, ...items.map((i) => i.pw)) && p.w <= Math.max(cur.w, MAX_SIDE));
    const seen = new Set<number>();
    for (const pass of p.passes) {
      assert.ok(pass.length > 0);
      assert.ok(pass.filter((s) => items[s.i]!.under).length <= 1, 'one picture under shapes a hand-over');
      const rs = pass.map((s) => ({ x: s.x, y: s.y, w: items[s.i]!.pw, h: items[s.i]!.ph }));
      pass.forEach((s, j) => {
        assert.ok(!seen.has(s.i)); seen.add(s.i);
        const q = rs[j]!;
        if (items[s.i]!.under) assert.deepEqual([s.x, s.y], [0, 0]);
        assert.ok(q.x >= 0 && q.y >= 0 && q.x + q.w <= p.w && q.y + q.h <= p.h, 'inside the surface');
        for (let o = 0; o < j; o++) assert.ok(!overlap(rs[o]!, q), 'no overlap');
      });
      // (a hand-over holds no more than the cap's pixels' worth of surface, unless one chart alone needs more)
      const tall = Math.max(...rs.map((q) => q.y + q.h));
      assert.ok(tall <= Math.max(cur.h, Math.min(MAX_SIDE, Math.floor(ATLAS_PX / p.w)), ...items.map((i) => i.ph)));
      assert.ok(p.h <= Math.max(cur.h, MAX_SIDE), 'never taller than a GPU allows');
    }
    assert.equal(seen.size, n, 'every chart placed once');
  }
});

test('the surface gives back room no frame has needed for SHRINK_MS, and keeps it while a frame still needs it now and then', () => {
  let t = 1000;
  driveClockTime(() => t);
  try {
    const mk = (w: number, h: number) => { const c = new FakeCanvas(), g = new ChartGL(c as unknown as HTMLCanvasElement), m = tessellate({ ...frame, w, h }); g.size(w, h, 2); return { c, g, m }; };
    const big = mk(1400, 500), sparks = Array.from({ length: 20 }, () => mk(120, 28));
    const frameOf = (list: typeof sparks) => { for (const ch of list) ch.g.draw(ch.m); flushCharts(); };
    frameOf([big, ...sparks]);
    const r0 = world.resizes, w0 = world.offscreen!.width;
    // the big chart every 5 s, the sparklines every second: the surface keeps its size
    for (let s = 1; s <= 30; s++) { t += 1000; frameOf(s % 5 === 0 ? [big, ...sparks] : sparks); }
    assert.equal(world.resizes, r0, 'room a frame needs every few seconds is kept');
    // the big chart gone: the room is given back once, after SHRINK_MS
    for (let s = 1; s * 1000 <= SHRINK_MS; s++) { t += 1000; frameOf(sparks); }
    assert.equal(world.resizes, r0, 'not before SHRINK_MS');
    t += 1000; frameOf(sparks);
    assert.ok(world.offscreen!.width < w0, 'given back');
    const r1 = world.resizes;
    for (let s = 0; s < 10; s++) { t += 1000; frameOf(sparks.slice(0, 1 + (s % 3) * 8)); }
    assert.equal(world.resizes, r1, 'and kept at the new size, whatever the next frames hold (it never takes each frame\'s own size)');
  } finally { driveClockTime(null); }
});

test('the surface is made at the screen\'s room and never remade for a chart that fits it: no "hand over (new size)" in a swipe, even after a pause past SHRINK_MS (his iPhone, 19 Dec: 206 and 136 ms)', () => {
  assert.deepEqual(screenRoom(440, 894, 3), { w: 880, h: 1788 }); assert.deepEqual(screenRoom(0, 0, 2), { w: 0, h: 0 });
  const r = screenRoom(1512, 982, 2); assert.ok(r.w * r.h <= ATLAS_PX && r.w === 3024, 'a big screen keeps its width and the cap\'s height');
  let t = 1000;
  driveClockTime(() => t);
  Object.assign(globalThis, { window: { innerWidth: 440, innerHeight: 894, devicePixelRatio: 3 } });
  try {
    const mk = (w: number, h: number) => { const c = new FakeCanvas(), g = new ChartGL(c as unknown as HTMLCanvasElement), m = tessellate({ ...frame, w, h }); g.size(w, h, 3); return { c, g, m }; };
    const doppler = mk(408, 300), tests = mk(412, 520), spark = mk(96, 28);
    for (const step of [[spark], [doppler], [tests], [doppler, tests], [spark]]) { t += 12_000; for (const ch of step) ch.g.draw(ch.m); flushCharts(); }
    assert.equal(world.resizes, 0, `made once at the screen's room, then ${world.resizes} remakes`);
    assert.deepEqual([world.offscreen!.width, world.offscreen!.height], [880, 1788]);
  } finally { driveClockTime(null); delete (globalThis as Record<string, unknown>).window; }
});

test('a small chart resolves only its own rows, in the shortest target that holds it: the surface itself has no samples (the scope paid for the whole phone at every hand-over, 25 Dec)', () => {
  const win = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = { innerWidth: 440, innerHeight: 894, devicePixelRatio: 2 };
  try {
    const chart = (w: number, h: number) => {
      const g = new ChartGL(new FakeCanvas() as unknown as HTMLCanvasElement);
      g.size(w, h, 2);
      return () => { world.blits = []; world.sampled = []; g.draw(mesh); flushCharts(); return { blits: world.blits, sampled: world.sampled }; };
    };
    const scope = chart(158, 158), sheet = chart(398, 880), H = world.offscreen!.height;
    assert.deepEqual([world.attrs?.antialias, world.attrs?.preserveDrawingBuffer], [false, true], 'unsampled, and preserved: WebKit handed over the picture before');
    const first = scope();
    assert.deepEqual(first.blits, [[world.offscreen!.width, 316]]);
    assert.deepEqual(first.sampled, Array(2).fill([4, world.offscreen!.width, Math.ceil(H / 3)]), 'colour and the clip\'s stencil, a third of the surface');
    assert.deepEqual(sheet().blits, [[world.offscreen!.width, 1760]]);
    assert.deepEqual([scope().sampled, sheet().sampled], [[], []], 'each target is made once');
  } finally { (globalThis as Record<string, unknown>).window = win; }
});

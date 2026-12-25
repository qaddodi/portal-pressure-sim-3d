// The charts' GPU drawer: a triangle list in CSS px, antialiased by the canvas (MSAA), clipped by the stencil buffer.
//
// ONE WebGL context draws every chart. A browser keeps about 16 live contexts (a phone fewer) and silently drops the oldest when more are made, so a context per chart
// left the first charts of a page blank while their words, which are DOM, still showed (the ?charts gallery, 19 Nov 2026). A browser without WebGL2 on an
// OffscreenCanvas falls back to a context per canvas, as before. The drawer draws only when asked (the clock) and, when the shared context is lost, every chart draws
// its last mesh again once it is back.
//
// ONE HAND-OVER A FRAME. A chart asks to be drawn (draw: its mesh is queued); after every painter of the frame has asked (RENDER_ORDER.chartsHandOver, before the figure),
// all the charts asked for are drawn side by side on the one shared surface (planAtlas: each in its own piece, viewport and scissor), the surface is handed over ONCE as
// an ImageBitmap, and each chart's canvas (a canvas of its own) copies its own piece out of it. The surface keeps its size from frame to frame (it grows when a frame needs more and
// gives the room back only after SHRINK_MS without needing it).
// Until 6 Dec every chart drew alone on the shared surface, set to its own size, and handed it over to its canvas (a bitmap renderer) on its own: each hand-over waited
// for the GPU, and each chart of another size made the surface's buffers again. The time line card's forty sparklines, its strip and its chart, drawn together on every
// new reading, paid forty waits and three remakes a frame (iPhone ?perf at e1326940: "painter bigtime-spark hand over" 11 to 23 ms, "bigtime-strip hand over (new size)"
// 3 to 11 ms, frames of 20 to 34 ms of work).
import { FLOATS, type Mesh } from './geometry.ts';
import { zoomKOf } from '../cards/zoom-k.ts';
import { clock, RENDER_ORDER } from '../../clock/frame.ts';

const VS = `#version 300 es
in vec2 a_pos; in vec4 a_col; uniform vec2 u_size; out vec4 v_col;
void main() { v_col = a_col; gl_Position = vec4(a_pos.x / u_size.x * 2.0 - 1.0, 1.0 - a_pos.y / u_size.y * 2.0, 0.0, 1.0); }`;
const FS = `#version 300 es
precision mediump float; in vec4 v_col; out vec4 o;
void main() { o = v_col; }`;

/** The chart program, for tests/glsl-compile.test.ts and ?gl (src/debug/gl-programs.ts). */
export { VS as CHART_VS, FS as CHART_FS };

/** Pixel ratio cap: charts are small and crisp at 2; a higher ratio only costs memory (docs/look-and-feel.md performance bar). */
export const MAX_DPR = 2;
/** The most pixels a canvas side takes (a zoomed chart's ceiling; WebGL2's own is far higher on a phone, this keeps the memory sane). */
export const MAX_SIDE = 4096;

/** The one source of a chart canvas's pixel ratio: the device's, capped at MAX_DPR; and, while a card zoom (cards/card-zoom.ts) has grown the chart by `k` (and a ladder's cell has scaled its chart down
 *  by `ladK`, `--lad-k`), that many times more, so each canvas pixel is one pixel on the glass at the zoomed size. Never under the base (a zoom shut again draws the same picture), never over MAX_SIDE a side. */
export function chartRatio(dpr: number, k: number, w: number, h: number, ladK = 1): number {
  const base = Math.min(MAX_DPR, Math.max(1, dpr));
  const grown = base * Math.max(1, k) * Math.min(1, ladK > 0 ? ladK : 1);
  return Math.max(base, Math.min(grown, w > 0 ? MAX_SIDE / w : grown, h > 0 ? MAX_SIDE / h : grown));
}
/** A ladder cell's scale on its chart (`.pz-cc` inline `--lad-k`, never above 1): a style-attribute read, no layout. 1 outside a ladder. */
export function ladKOf(el: Element | null | undefined): number {
  const cc = el?.closest?.('.pz-cc') as HTMLElement | null | undefined;
  const k = cc ? parseFloat(cc.style?.getPropertyValue('--lad-k') ?? '') : NaN;
  return k > 0 && Number.isFinite(k) ? Math.min(1, k) : 1;
}
const ATTRS = { antialias: true, alpha: true, premultipliedAlpha: true, stencil: true, depth: false, preserveDrawingBuffer: false, powerPreference: 'low-power' } as const;

// No samples of its own (they are resolved whole at every hand-over): the charts are drawn in Drawer.target, and only the rows they used resolved.
// Preserved, because WebKit hands over the picture BEFORE from a surface with neither: a chart would show another's.
const SHARED_ATTRS = { ...ATTRS, antialias: false, stencil: false, preserveDrawingBuffer: true } as const;
/** The samples a sampled canvas has in Safari and Chrome, and the least a WebGL2 device must offer. */
const SAMPLES = 4;
/** The sampled targets' heights as shares of the surface's: a frame takes the shortest that holds its charts. */
const TARGET_SHARES = [1 / 3, 2 / 3, 1] as const;
/** The framebuffer a context's charts are being drawn into (null: the canvas's own): what a picture that binds one of its own puts back. */
const targets = new WeakMap<WebGL2RenderingContext, WebGLFramebuffer>();
export const chartTarget = (gl: WebGL2RenderingContext): WebGLFramebuffer | null => targets.get(gl) ?? null;

type Surface = HTMLCanvasElement | OffscreenCanvas;

/** A picture drawn into the chart's buffer before its shapes (the FibroScan's shear-wave map): called with the context, the buffer's size in device px and a generation number that changes
 *  when the context is made again (its programs and textures must be made again then). It may change any GL state; the drawer sets back what the shapes need after it. */
export type Under = (gl: WebGL2RenderingContext, w: number, h: number, gen: number) => void;

/** What a picture under the shapes makes on a context (program, buffers, textures): made once a context and shared by every pane that draws it, made again with the context (`gen`).
 *  A pane that made its own and freed none left a program and textures on the shared context at every mount (25 Dec review, render F6). */
export function onContext<T>(make: (gl: WebGL2RenderingContext, gen: number) => T): (gl: WebGL2RenderingContext, gen: number) => T {
  const kept = new WeakMap<WebGL2RenderingContext, { gen: number; v: T }>();
  return (gl, gen) => {
    let h = kept.get(gl);
    if (!h || h.gen !== gen) kept.set(gl, h = { gen, v: make(gl, gen) });
    return h.v;
  };
}

/** How many texture units a picture under the shapes may bind (the floor every phone meets is 16; the pictures use two). */
export const UNDER_UNITS = 8;
/**
 * A picture that draws into a texture of its own first (the stomach's field, drawn once and copied): `draw` runs with that texture's framebuffer bound, sized to it, and with the texture taken off
 * every unit, so it can never be read while it is written (a feedback loop: WebGL refuses the draw and the picture is black, 2 Dec). Afterwards the chart's own target is bound again, by name
 * (`chartTarget`), never by reading what was bound (that read is wrong once anything in between has bound something else).
 */
export function drawIntoTexture(gl: WebGL2RenderingContext, fbo: WebGLFramebuffer, tex: WebGLTexture, side: number, draw: () => void): void {
  const unit = gl.getParameter(gl.ACTIVE_TEXTURE) as number;
  for (let i = 0; i < UNDER_UNITS; i++) {
    gl.activeTexture(gl.TEXTURE0 + i);
    if (gl.getParameter(gl.TEXTURE_BINDING_2D) === tex) gl.bindTexture(gl.TEXTURE_2D, null);
  }
  gl.activeTexture(unit);
  const scissor = gl.isEnabled(gl.SCISSOR_TEST), stencil = gl.isEnabled(gl.STENCIL_TEST);
  gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.viewport(0, 0, side, side);
  try { draw(); } finally {
    gl.bindFramebuffer(gl.FRAMEBUFFER, chartTarget(gl));
    if (scissor) gl.enable(gl.SCISSOR_TEST);
    if (stencil) gl.enable(gl.STENCIL_TEST);
  }
}

/** One WebGL2 context on a surface, with the chart program: paint(mesh, …) draws a mesh into the surface's buffer. */
class Drawer {
  private gl: WebGL2RenderingContext | null = null;
  private prog: WebGLProgram | null = null;
  private buf: WebGLBuffer | null = null;
  /** the vertex buffer's size in bytes: it only grows, and a paint writes its mesh into it (12-prong review P10-07: it was made again on every paint) */
  private bufBytes = 0;
  private vao: WebGLVertexArrayObject | null = null;
  private uSize: WebGLUniformLocation | null = null;
  /** the sampled targets made so far, by share (TARGET_SHARES), each with its size */
  private made: ({ fbo: WebGLFramebuffer; bufs: WebGLRenderbuffer[]; w: number; h: number } | undefined)[] = [];
  private used = 0;
  private readonly attrs: WebGLContextAttributes;
  lost = false;
  /** counts the times the context was made (a restored context has none of an `Under`'s programs) */
  gen = 0;

  readonly surface: Surface;
  private onLost: () => void;
  private onBack: () => void;
  constructor(surface: Surface, onLost: () => void, onBack: () => void, attrs: WebGLContextAttributes = ATTRS) {
    this.surface = surface; this.attrs = attrs; this.onLost = onLost; this.onBack = onBack;
    surface.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; this.onLost(); });
    // (restored: the old program, array and buffer belong to the lost context, so they are dropped before the new ones are made; a compile that fails now leaves the drawer not ok
    // (the charts fall back as on a browser with no WebGL2) instead of throwing out of the event with the dead handles still in place; audit 10 Dec, 7.1)
    surface.addEventListener('webglcontextrestored', () => {
      this.prog = null; this.vao = null; this.buf = null; this.bufBytes = 0; this.uSize = null; this.made = [];
      try { this.init(); } catch (e) { this.prog = null; console.warn('[charts] the chart context came back but its program would not build', e); return; }
      this.lost = false; this.onBack();
    });
    this.init();
  }
  get ok() { return !!this.gl && !this.lost && !!this.prog; }
  get context() { return this.gl; }

  private init() {
    const gl = this.surface.getContext('webgl2', this.attrs) as WebGL2RenderingContext | null;
    this.gl = gl;
    if (!gl) return;
    this.gen++;
    targets.delete(gl);
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`chart shader: ${gl.getShaderInfoLog(s)}`); return s; };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`chart program: ${gl.getProgramInfoLog(p)}`);
    this.prog = p;
    this.uSize = gl.getUniformLocation(p, 'u_size');
    this.vao = gl.createVertexArray();
    this.buf = gl.createBuffer(); this.bufBytes = 0;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    const a = gl.getAttribLocation(p, 'a_pos'), c = gl.getAttribLocation(p, 'a_col');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, FLOATS * 4, 0);
    gl.enableVertexAttribArray(c); gl.vertexAttribPointer(c, 4, gl.FLOAT, false, FLOATS * 4, 8);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** The sampled target that holds the surface's lowest `rows` rows, made when first needed; null where the surface has samples of its own. */
  private target(w: number, h: number, rows: number): WebGLFramebuffer | null {
    const gl = this.gl!;
    if (this.attrs.antialias !== false) return null;
    const k = TARGET_SHARES.findIndex((s) => Math.ceil(h * s) >= rows), th = Math.ceil(h * TARGET_SHARES[k]!), was = this.made[k];
    if (was && was.w === w && was.h === th) return was.fbo;
    if (was) { gl.deleteFramebuffer(was.fbo); for (const b of was.bufs) gl.deleteRenderbuffer(b); }
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    const bufs = ([[gl.COLOR_ATTACHMENT0, gl.RGBA8], [gl.STENCIL_ATTACHMENT, gl.STENCIL_INDEX8]] as const).map(([at, kind]) => {
      const b = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, b);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, SAMPLES, kind, w, th);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, b);
      return b;
    });
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    this.made[k] = { fbo, bufs, w, h: th };
    return fbo;
  }

  /** Start one hand-over's worth of charts (`end` finishes it): the surface w × h device pixels, and its lowest `rows` rows clear to draw in.
   *  True when its size changed (its buffers made again). */
  begin(w: number, h: number, rows = h): boolean {
    const gl = this.gl;
    if (!gl || !this.ok) return false;
    const s = this.surface, resized = s.width !== w || s.height !== h;
    if (resized) { s.width = w; s.height = h; }
    const fbo = this.target(w, h, Math.min(h, rows));
    if (fbo) targets.set(gl, fbo); else targets.delete(gl);
    this.used = Math.min(h, rows);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clearStencil(0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    return resized;
  }

  /** The charts drawn since `begin` stand in the surface: the rows they used are resolved into it, and the samples let go. */
  end() {
    const gl = this.gl, fbo = gl && this.ok ? chartTarget(gl) : null;
    if (!gl || !fbo) return;
    const w = this.surface.width, h = this.used;
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.STENCIL_ATTACHMENT]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    targets.delete(gl);
  }

  /** Draw `mesh` (CSS px, a box w × h) into the piece of the surface at (x, y) (GL pixels: y from the bottom), pw × ph pixels. Nothing outside the piece is touched (the scissor: a clip's
   *  stencil clear and a picture under the shapes included). A picture under the shapes is drawn with the piece at the surface's corner only (planAtlas puts it there): it sets its own
   *  viewport from (0, 0). */
  paintAt(mesh: Mesh, w: number, h: number, x: number, y: number, pw: number, ph: number, under: Under | null = null) {
    const gl = this.gl;
    if (!gl || !this.ok) return false;
    const piece = () => { gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, pw, ph); gl.viewport(x, y, pw, ph); };
    piece();
    gl.disable(gl.STENCIL_TEST);
    if (under) {
      under(gl, pw, ph, this.gen);
      // (what the picture may have changed, put back for the shapes)
      gl.bindFramebuffer(gl.FRAMEBUFFER, chartTarget(gl)); piece();
      gl.activeTexture(gl.TEXTURE0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.useProgram(this.prog);
    gl.uniform2f(this.uSize, w, h);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    if (mesh.verts.byteLength > this.bufBytes) {
      // (grown by half again, so a chart whose mesh creeps up a few vertices a frame does not grow it every frame)
      this.bufBytes = Math.max(mesh.verts.byteLength, Math.ceil(this.bufBytes * 1.5 / 4) * 4, 64 * 1024);
      gl.bufferData(gl.ARRAY_BUFFER, this.bufBytes, gl.DYNAMIC_DRAW);
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.verts);
    for (const o of mesh.ops) {
      if (o.op === 'draw') gl.drawArrays(gl.TRIANGLES, o.first, o.count);
      else if (o.op === 'clip') {
        gl.clear(gl.STENCIL_BUFFER_BIT);
        gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        gl.colorMask(false, false, false, false);
        gl.drawArrays(gl.TRIANGLES, o.first, o.count);
        gl.colorMask(true, true, true, true);
        gl.stencilFunc(gl.EQUAL, 1, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
      } else gl.disable(gl.STENCIL_TEST);
    }
    return true;
  }
  dispose() { try { (this.gl?.getExtension('WEBGL_lose_context') as { loseContext(): void } | null)?.loseContext(); } catch { /* already gone */ } this.gl = null; }
}

// ── the frame's pieces ──

/** The most device pixels one hand-over's surface holds before a frame's charts are handed over in two goes instead (a chart larger than this alone still gets the room it needs).
 *  About the size of the largest chart on a phone with the time line's strip and sparklines beside it; the surface's buffers (with the edges' samples) cost memory the whole time. */
export const ATLAS_PX = 2048 * 1024;
/** How long the surface keeps room no frame has needed before it gives it back (ms): long enough that a chart drawn every few seconds never makes it again. */
export const SHRINK_MS = 10_000;

/** The least room the surface keeps: the screen's own size at the charts' ratio, under `cap`, so every pane and card on this screen fits one surface made once
 *  (his iPhone ?perf, 19 Dec: a Doppler/Tests swipe grew it twice, 206 and 136 ms "hand over (new size)", and a pause past SHRINK_MS gave the room back to grow again). {0, 0} with no window. */
export function screenRoom(cssW: number, cssH: number, dpr: number, cap = ATLAS_PX): { w: number; h: number } {
  if (!(cssW > 0 && cssH > 0)) return { w: 0, h: 0 };
  const r = Math.min(MAX_DPR, Math.max(1, dpr || 1)), w = Math.min(MAX_SIDE, Math.ceil(cssW * r));
  return { w, h: Math.min(MAX_SIDE, Math.ceil(cssH * r), Math.max(1, Math.floor(cap / w))) };
}
const roomNow = (): { w: number; h: number } => (typeof window === 'undefined' ? { w: 0, h: 0 } : screenRoom(window.innerWidth, window.innerHeight, window.devicePixelRatio));

/** One chart to place: its picture's size in device pixels, and whether it has a picture under its shapes (that one must sit at the surface's corner). */
export interface AtlasItem { pw: number; ph: number; under: boolean }
/** Where item `i` is drawn: x from the left, y from the BOTTOM (GL's pixels). */
export interface AtlasSlot { i: number; x: number; y: number }
/** The surface's size for the frame and its hand-overs, each a list of pieces that do not overlap (one hand-over in the usual frame). */
export interface AtlasPlan { w: number; h: number; passes: AtlasSlot[][] }

/**
 * Lay a frame's charts out side by side on one surface (shelves, tallest first). The surface is at least `cur` (so a frame like the last one keeps its size: no buffers made again) and wide
 * enough for the widest chart; a frame whose charts need more than `cap` pixels is split into hand-overs of at most that many, never one chart split. A chart with a picture under its shapes
 * is put at (0, 0), one to a hand-over (its picture sets its own viewport from the corner).
 */
export function planAtlas(items: readonly AtlasItem[], cur: { w: number; h: number }, cap = ATLAS_PX): AtlasPlan {
  if (!items.length) return { w: cur.w, h: cur.h, passes: [] };
  let wide = 0, tall = 0;
  for (const it of items) { wide = Math.max(wide, it.pw); tall = Math.max(tall, it.ph); }
  const W = Math.max(cur.w, wide), H = Math.max(cur.h, tall, Math.min(MAX_SIDE, Math.floor(cap / W)));
  const unders: number[] = [], rest: number[] = [];
  items.forEach((it, i) => (it.under ? unders : rest).push(i));
  rest.sort((a, b) => items[b]!.ph - items[a]!.ph || items[b]!.pw - items[a]!.pw || a - b);
  const passes: AtlasSlot[][] = [];
  let used = 0, ui = 0;
  while (ui < unders.length || rest.length) {
    const pass: AtlasSlot[] = [];
    let x = 0, y = 0, shelf = 0;
    if (ui < unders.length) { const i = unders[ui++]!; pass.push({ i, x: 0, y: 0 }); x = items[i]!.pw; shelf = items[i]!.ph; }
    // (each chart on the shelf when it fits, on a new shelf when that fits, otherwise left for the next hand-over; a smaller one after it may still fit)
    const left: number[] = [];
    for (const i of rest) {
      const it = items[i]!;
      if (x + it.pw <= W && y + it.ph <= H) { pass.push({ i, x, y }); x += it.pw; shelf = Math.max(shelf, it.ph); continue; }
      if (pass.length && y + shelf + it.ph <= H) { y += shelf; pass.push({ i, x: 0, y }); x = it.pw; shelf = it.ph; continue; }
      left.push(i);
    }
    rest.splice(0, rest.length, ...left);
    used = Math.max(used, y + shelf);
    passes.push(pass);
  }
  return { w: W, h: Math.max(cur.h, used), passes };
}

interface Job { gl: ChartGL; mesh: Mesh; w: number; h: number; pw: number; ph: number; under: Under | null }
/** The charts asked for since the last hand-over, in the order they asked (one entry a chart: a chart asked twice draws its newest). */
const queue = new Map<ChartGL, Job>();
let microAsked = false, hooked: (() => void) | null = null;
/** what ?perf says about the surface: its size, how many times it was made again, and the last frame's charts and hand-overs */
const stats = { w: 0, h: 0, resizes: 0, charts: 0, passes: 0 };
let roomNeededAt = 0;

function ask(job: Job) {
  queue.set(job.gl, job);
  // (the clock's hand-over runs after every painter of a frame; a draw asked outside a frame (a context come back) is handed over at the end of its task)
  hooked ??= clock.on('render', () => flushCharts(), RENDER_ORDER.chartsHandOver, { name: 'charts' });
  if (!microAsked) { microAsked = true; queueMicrotask(() => { microAsked = false; flushCharts(); }); }
}

/** Draw every chart asked for since the last time on the shared surface, hand it over once per AtlasPlan pass, and give each chart's canvas its piece. Runs in each frame's render
 *  phase after the painters (RENDER_ORDER.chartsHandOver); tests call it to see a frame through. */
export function flushCharts(): void {
  if (!queue.size) return;
  const jobs = [...queue.values()];
  queue.clear();
  const d = shared;
  if (!d || !d.ok) return;   // (lost: every chart draws again when it is back)
  const s = d.surface as OffscreenCanvas, now = clock.now(), items = jobs.map((j) => ({ pw: j.pw, ph: j.ph, under: !!j.under }));
  // (room no frame has needed for SHRINK_MS is given back, never under the screen's own room; a frame that needs at least half the surface keeps all of it)
  const room = roomNow(), need = planAtlas(items, room);
  if (need.w * need.h * 2 >= s.width * s.height) roomNeededAt = now;
  const shrink = now - roomNeededAt > SHRINK_MS;
  if (shrink) roomNeededAt = now;   // (the size given back is the one kept: the next frames measure from it, never each from its own need)
  const plan = shrink ? need : planAtlas(items, { w: Math.max(s.width, room.w), h: Math.max(s.height, room.h) });
  let drawMs = 0, handMs = 0, copyMs = 0, resized = false;
  for (const pass of plan.passes) {
    const t0 = clock.now();
    if (d.begin(plan.w, plan.h, Math.max(...pass.map((sl) => sl.y + jobs[sl.i]!.ph)))) { resized = true; stats.resizes++; }
    for (const sl of pass) { const j = jobs[sl.i]!; d.paintAt(j.mesh, j.w, j.h, sl.x, sl.y, j.pw, j.ph, j.under); }
    d.end();
    const t1 = clock.now();
    const bmp = s.transferToImageBitmap();
    const t2 = clock.now();
    for (const sl of pass) { const j = jobs[sl.i]!; j.gl.take(bmp, sl.x, plan.h - sl.y - j.ph, j.pw, j.ph); }
    bmp.close?.();
    drawMs += t1 - t0; handMs += t2 - t1; copyMs += clock.now() - t2;
  }
  Object.assign(stats, { w: plan.w, h: plan.h, charts: jobs.length, passes: plan.passes.length });
  // (?perf: the GL calls, the one wait for the GPU (the surface made again, when it was), the copies into the charts' canvases)
  clock.noteParts('render', 'charts', [['draw', drawMs], [resized ? 'hand over (new size)' : 'hand over', handMs], ['copy', copyMs]]);
}

/** The shared surface for ?perf: its size, the times it was made again so far, and how many charts the last hand-over drew in how many goes. */
export const chartSurfaceStats = (): Readonly<typeof stats> => ({ ...stats });

// ── the shared context ──
const clients = new Set<ChartGL>();
let shared: Drawer | null = null;
let sharedFailed = false;

/** The one drawer every chart uses, or null where a browser cannot make WebGL2 on an OffscreenCanvas. */
function sharedDrawer(): Drawer | null {
  if (shared && (shared.ok || shared.lost)) return shared;
  if (sharedFailed || typeof OffscreenCanvas === 'undefined') return null;
  try {
    // (made at the screen's room, in the warm ladder that makes it first: no chart frame remakes its buffers on this screen)
    const room = roomNow(), surface = new OffscreenCanvas(Math.max(1, room.w), Math.max(1, room.h));
    const d = new Drawer(surface, () => undefined, () => { for (const c of clients) { c.redraw(); c.onRestored?.(); } }, SHARED_ATTRS);   // (as a chart with its own context does)
    if (!d.ok) { sharedFailed = true; return null; }
    shared = d;
    return d;
  } catch { sharedFailed = true; return null; }
}
/** The shared chart context (made now if it is not yet) with the number of times it was made, or null where the browser cannot (the preload ladder, src/boot/warm-programs.ts, compiles the instruments' programs on it). */
export function sharedContext(): { gl: WebGL2RenderingContext; gen: number } | null {
  const d = sharedDrawer();
  const gl = d?.ok ? d.context : null;
  return d && gl ? { gl, gen: d.gen } : null;
}
/**
 * An `Under` drawn once into the shared context at pw x ph device pixels, as a JPEG data address (the printed notes' Doppler spectrum: the app's own shader, no second context).
 * The picture is whole at the call: nothing else draws on this context while the notes are made. Null where the browser has no shared context or cannot make the picture.
 */
export async function pictureOf(under: Under, pw: number, ph: number, quality = 0.9): Promise<string | null> {
  const d = sharedDrawer();
  if (!d || !d.ok || !d.context || !(d.surface instanceof OffscreenCanvas)) return null;
  d.begin(pw, ph);
  under(d.context, pw, ph, d.gen);
  d.end();
  try {
    const blob = await d.surface.convertToBlob({ type: 'image/jpeg', quality });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return `data:image/jpeg;base64,${btoa(bin)}`;
  } catch { return null; }
}
/** For tests: forget the shared drawer (a new test world). */
export function resetSharedGL() { shared = null; sharedFailed = false; clients.clear(); queue.clear(); roomNeededAt = 0; Object.assign(stats, { w: 0, h: 0, resizes: 0, charts: 0, passes: 0 }); }
/** How many charts are drawing through the shared context (tests, ?perf). */
export const sharedClients = () => clients.size;

export class ChartGL {
  readonly canvas: HTMLCanvasElement;
  private own: Drawer | null = null;
  /** the canvas's own context: it copies the chart's piece out of the frame's one hand-over */
  private show: CanvasRenderingContext2D | null = null;
  private w = 0; private h = 0; private dev = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1; private dpr = Math.min(MAX_DPR, Math.max(1, this.dev));
  private last: Mesh | null = null;
  /** Called after the context came back and the last picture was drawn again. */
  onRestored: (() => void) | null = null;
  /** A picture under the shapes (set by a painter that has one). */
  under: Under | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    if (sharedDrawer()) {
      const r = canvas.getContext('2d');
      if (r) { this.show = r; clients.add(this); return; }
    }
    // no shared drawer here: a context of the chart's own
    this.own = new Drawer(canvas, () => undefined, () => { this.redraw(); this.onRestored?.(); });
  }

  get ok() { return this.show ? !!shared?.ok : !!this.own?.ok; }
  get shared() { return !!this.show; }

  /** The box in CSS px; the canvas takes its pixels from it at the capped ratio when it next draws (a canvas resized now would show blank until then). */
  size(w: number, h: number, dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1) {
    this.w = w; this.h = h; this.dev = dpr; this.dpr = this.ratioNow();
    // The canvas element is exactly the box the mesh is made for, in CSS px (not 100% of a box that may be a fraction wider): the picture is drawn at w x h x ratio device pixels and shown at w x h, so at
    // a whole device ratio each of its pixels is one device pixel and nothing is stretched or resampled (a 447 px picture shown in a 447.4 px canvas put a seam row through the Scope, Mohammad 20 Nov).
    const st = this.canvas.style;
    if (st) { const cw = `${w}px`, ch = `${h}px`; if (st.width !== cw) st.width = cw; if (st.height !== ch) st.height = ch; }
  }

  private ratioNow() { return chartRatio(this.dev, zoomKOf(this.canvas), this.w, this.h, ladKOf(this.canvas)); }
  /** The canvas's pixel ratio now (CSS px to canvas px): the Doppler's one-line-per-pixel grid and the FibroScan's map radius are in these. */
  get ratio() { return this.dpr; }
  /** A card zoom opened or went home: take the ratio again for the same box. True when it changed (the chart is then drawn again, at the new size, in the same frame). */
  rescale(): boolean {
    const r = this.ratioNow();
    if (r === this.dpr) return false;
    this.dpr = r;
    return true;
  }

  draw(mesh: Mesh) { this.last = mesh; this.paint(mesh); }
  redraw() { if (this.last) this.paint(this.last); }

  private paint(mesh: Mesh) {
    const pw = Math.max(1, Math.round(this.w * this.dpr)), ph = Math.max(1, Math.round(this.h * this.dpr));
    if (this.show) { if (sharedDrawer()) ask({ gl: this, mesh, w: this.w, h: this.h, pw, ph, under: this.under }); return; }
    const o = this.own;
    if (o?.ok) { o.begin(pw, ph); o.paintAt(mesh, this.w, this.h, 0, 0, pw, ph, this.under); }
  }

  /** The chart's piece of the frame's hand-over (sx, sy from the TOP left, pw × ph device pixels), copied pixel for pixel into its canvas. The canvas's size is set here, right before the copy, in
   *  the same task (a canvas resized earlier would show blank until then); it is exactly the picture's, and its box in CSS px exactly the chart's (size): nothing is stretched. */
  take(bmp: ImageBitmap, sx: number, sy: number, pw: number, ph: number) {
    const g = this.show, c = this.canvas;
    if (!g) return;
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; } else g.clearRect(0, 0, pw, ph);
    g.imageSmoothingEnabled = false;
    g.drawImage(bmp, sx, sy, pw, ph, 0, 0, pw, ph);
  }

  dispose() {
    clients.delete(this); queue.delete(this);
    this.own?.dispose();
    this.own = null; this.show = null; this.last = null;
  }
}

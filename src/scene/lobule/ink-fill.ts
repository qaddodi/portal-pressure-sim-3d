// The lobule vessels' lens colours, vertex by vertex: the one kernel the ink worker (ink-worker.ts) runs, and the page too where there is no worker (node, an old browser).
// Root cause of the Lobule's "ink" frames (iPhone ?perf at 6425ffe6, frame #2995: "lobule 3d update ink 10 ms"): every time the model moved a lens colour (inkSignature), every coloured vertex
// of the Lobule (about 138 000 with the welds) was coloured again inside the drawn frame. Node, welded lobule, warm: 3.5 ms under Pressure, 100 to 160 ms under Blood origin, 65 ms under First pass
// (the lane lenses pick a melted stream colour for every vertex and four for every junction skin vertex). The page now works out only the lens's small table (InkLut: each vessel kind's colour at
// 65 places, and the streams there), and this kernel, in the worker, writes the vertices from it, with the same arithmetic as before, so every colour is the same float.
import { pickStream } from './ink-pick.ts';
import type { Rgb } from '../lenses/oklab.ts';

/** The places along a vessel the lens's colour is worked out at (nearest of N + 1), as the page has always read them. */
export const INK_N = 64;
/** The vessel kinds, by index (an InkPart's `seg`, -1 for none). */
export const INK_SEGS = ['pv', 'in', 'sin', 'cv', 'art'] as const;
export type InkSeg = (typeof INK_SEGS)[number];
/** How many streams a place can hold (Blood origin's five sources), and the numbers a place keeps for each: r, g, b, weight. */
const MAX_ST = 5, ST_SLOT = 1 + MAX_ST * 4;

/** A junction skin's arms, as the kernel reads them: `j` is each arm's place along its vessel as an index into the table (from lobule-welded.ts SkinInk `place`). */
export interface InkSkin { v0: number; n: number; wt: Float32Array; acr: Float32Array; other: Uint8Array; j: Uint8Array }
/** A coloured part's fixed numbers: made once per mesh (the vessels' build), sent to the worker once. */
export interface InkPart {
  seg: number; seg2: number;
  /** each vertex's place along its vessel as an index into the table, and on the second family's (a junction that blends two) */
  j: Uint8Array; j2: Uint8Array | null; m: Float32Array | null;
  /** each vertex's brightness, and its place across the vessel (-1 .. 1, the lane lenses) */
  k: Float32Array; ac: Float32Array | null;
  skins: InkSkin[];
}
/** One lens state's table, worked out on the page: every kind's colour at each place (float32, as the page kept it), and under the lane lenses the streams at each place. */
export interface InkLut {
  lanes: boolean;
  /** INK_SEGS.length x (INK_N + 1) x 3 */
  col: Float32Array;
  /** under the lane lenses: per kind and place, the number of streams then each stream's r, g, b and weight (INK_SEGS.length x (INK_N + 1) x ST_SLOT); null otherwise */
  st: Float64Array | null;
}

/** Vertices coloured on this thread so far (fillInk and fillSkins): the tests read it around a drawn frame, which must colour none where a worker does it. */
export const inkWork = { n: 0 };
/** Who makes the ink worker: null for the real one (a test or a node walk puts a stand-in here; it is read when a Lobule is made). */
export const inkWorkers: { make: (() => InkWorkerLike) | null } = { make: null };

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
/** A place along a vessel (0..1) as its index into the table: the page's own rounding. */
export const inkPlace = (w: number): number => Math.round(clamp01(w) * INK_N);
const placesOf = (w: ArrayLike<number>): Uint8Array => { const j = new Uint8Array(w.length); for (let v = 0; v < w.length; v++) j[v] = inkPlace(w[v]!); return j; };

/** A coloured part's InkPart from its per-vertex numbers. */
export function inkPart(p: {
  seg: InkSeg | null; seg2?: InkSeg; w: Float32Array; w2?: Float32Array; m?: Float32Array; k: Float32Array; ac?: Float32Array;
  skins?: readonly { v0: number; n: number; wt: Float32Array; acr: Float32Array; place: Float32Array; other: Uint8Array }[];
}): InkPart {
  const seg = p.seg ? INK_SEGS.indexOf(p.seg) : -1, seg2 = p.seg2 ? INK_SEGS.indexOf(p.seg2) : -1;
  return {
    seg, seg2, j: placesOf(p.w), j2: p.w2 ? placesOf(p.w2) : null, m: p.m ?? null, k: p.k, ac: p.ac ?? null,
    skins: (p.skins ?? []).map((s) => ({ v0: s.v0, n: s.n, wt: s.wt, acr: s.acr, other: s.other, j: placesOf(s.place) })),
  };
}

/** The table's streams at one place, as pickStream reads them (made once per fill, so each colour's OKLab is worked out once per fill). */
type Streams = { cols: Rgb[]; w: number[] };
function streamTable(lut: InkLut): (Streams | null)[] {
  const st = lut.st, out: (Streams | null)[] = [];
  if (!st) return out;
  for (let s = 0; s < INK_SEGS.length; s++) for (let j = 0; j <= INK_N; j++) {
    const o = (s * (INK_N + 1) + j) * ST_SLOT, n = st[o]!;
    if (!(n > 0)) { out.push(null); continue; }
    const cols: Rgb[] = [], w: number[] = [];
    for (let i = 0; i < n; i++) { const q = o + 1 + i * 4; cols.push([st[q]!, st[q + 1]!, st[q + 2]!]); w.push(st[q + 3]!); }
    out.push({ cols, w });
  }
  return out;
}

/** Writes the table of one lens state (the page's half): `colAt(seg, j)` the kind's colour at place j/INK_N, `streamsAt(seg, j)` its streams under a lane lens. */
export function inkLut(lanes: boolean, colAt: (seg: InkSeg, w: number, out: Rgb) => void, streamsAt: (seg: InkSeg, w: number) => Streams): InkLut {
  const col = new Float32Array(INK_SEGS.length * (INK_N + 1) * 3), tmp: Rgb = [0, 0, 0];
  const st = lanes ? new Float64Array(INK_SEGS.length * (INK_N + 1) * ST_SLOT) : null;
  INK_SEGS.forEach((seg, s) => {
    for (let j = 0; j <= INK_N; j++) {
      colAt(seg, j / INK_N, tmp);
      const o = (s * (INK_N + 1) + j) * 3;
      col[o] = tmp[0]; col[o + 1] = tmp[1]; col[o + 2] = tmp[2];
      // (an arteriole keeps its one colour under the lane lenses too: no streams)
      if (!st || seg === 'art') continue;
      const { cols, w } = streamsAt(seg, j / INK_N), q = (s * (INK_N + 1) + j) * ST_SLOT;
      st[q] = cols.length;
      for (let i = 0; i < cols.length; i++) { const c = cols[i]!; st.set([c[0], c[1], c[2], w[i]!], q + 1 + i * 4); }
    }
  });
  return { lanes, col, st };
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** A fill's reading of the table: the colour of kind `seg` at place `j` and `across` the vessel, into `out`. */
export interface Reader { (seg: number, j: number, across: number, out: Rgb): void }
function readerOf(lut: InkLut): Reader {
  const col = lut.col, st = lut.lanes ? streamTable(lut) : null, ART = INK_SEGS.indexOf('art');
  return (seg, j, across, out) => {
    if (!st || seg === ART) { const o = (seg * (INK_N + 1) + j) * 3; out[0] = col[o]!; out[1] = col[o + 1]!; out[2] = col[o + 2]!; return; }
    pickStream(st[seg * (INK_N + 1) + j]!, across, out);
  };
}

/**
 * The colours of vertices `from` to `to` of `p` under the table, into `out` (3 a vertex), then, under the lane lenses, its junction skins' (`fillSkins`, after every vertex: they overwrite theirs).
 * The same arithmetic, in the same order, as the page's loop it replaces (lobule3d.ts inkSteps before 10 Dec): colour times brightness, a two-family junction blended by `m`, under the lane lenses
 * each skin vertex the weighted mean of its arms' streams.
 */
export function fillInk(p: InkPart, lut: InkLut, out: Float32Array, from = 0, to = p.k.length, read: Reader = readerOf(lut)): void {
  const tmp: Rgb = [0, 0, 0], tmp2: Rgb = [0, 0, 0], ac = lut.lanes ? p.ac : null, k = p.k, j = p.j, j2 = p.j2, m = p.m;
  const seg = p.seg, seg2 = p.seg2, two = seg >= 0 && seg2 >= 0 && j2 !== null && m !== null;
  inkWork.n += Math.max(0, to - from);
  for (let v = from; v < to; v++) {
    const kv = k[v]!, across = ac ? ac[v]! : 0;
    if (two && m[v]! > 0) {
      read(seg, j[v]!, across, tmp); read(seg2, j2[v]!, across, tmp2);
      const t = m[v]!;
      for (let q = 0; q < 3; q++) out[v * 3 + q] = lerp(tmp[q]!, tmp2[q]!, t) * kv;
    } else if (seg >= 0) { read(seg, j[v]!, across, tmp); out[v * 3] = tmp[0] * kv; out[v * 3 + 1] = tmp[1] * kv; out[v * 3 + 2] = tmp[2] * kv; }
    else { out[v * 3] = kv; out[v * 3 + 1] = kv; out[v * 3 + 2] = kv; }
  }
}
/** How many skin vertices `p` has that the lane lenses colour (0 under the other lenses: fillSkins writes nothing then). */
export const skinCount = (p: InkPart, lut: InkLut): number => (lut.lanes && p.seg >= 0 ? p.skins.reduce((a, s) => a + s.n, 0) : 0);
/** The junction skins' vertices `from` to `to` (counted over all of `p`'s skins, in order) under a lane lens. */
export function fillSkins(p: InkPart, lut: InkLut, out: Float32Array, from = 0, to = skinCount(p, lut), read: Reader = readerOf(lut)): void {
  if (!lut.lanes || p.seg < 0) return;
  const tmp: Rgb = [0, 0, 0], k = p.k, seg = p.seg, seg2 = p.seg2;
  inkWork.n += Math.max(0, to - from);
  let at = 0;
  for (const sk of p.skins) {
    if (at + sk.n <= from) { at += sk.n; continue; }
    if (at >= to) return;
    for (let i = Math.max(0, from - at); i < sk.n && at + i < to; i++) {
      const v = sk.v0 + i, kv = k[v]!;
      let r = 0, g = 0, b = 0, tot = 0;
      for (let a = 0; a < 4; a++) {
        const wt = sk.wt[4 * i + a]!;
        if (wt <= 1e-4) continue;
        read(sk.other[a] && seg2 >= 0 ? seg2 : seg, sk.j[4 * i + a]!, sk.acr[4 * i + a]!, tmp);
        r += tmp[0] * wt; g += tmp[1] * wt; b += tmp[2] * wt; tot += wt;
      }
      if (tot > 0) { out[v * 3] = (r / tot) * kv; out[v * 3 + 1] = (g / tot) * kv; out[v * 3 + 2] = (b / tot) * kv; }
    }
    at += sk.n;
  }
}
/** A reader of the table, made once per fill and shared by every part (each place's streams are unpacked once). */
export const inkReader = readerOf;

/** Every part's colours under one table: what the worker hands back. */
export function fillAll(parts: readonly InkPart[], lut: InkLut): Float32Array[] {
  const read = readerOf(lut);
  return parts.map((p) => { const out = new Float32Array(p.k.length * 3); fillInk(p, lut, out, 0, p.k.length, read); fillSkins(p, lut, out, 0, skinCount(p, lut), read); return out; });
}

// ---- the page's side of the worker --------------------------------------------------------------------------------------------------

/** What the page sends: the parts once per mesh build (`id`), then a table per lens state (`seq`). */
export type InkAsk = { type: 'parts'; id: number; parts: InkPart[] } | { type: 'fill'; id: number; seq: number; lut: InkLut };
/** What comes back: the colours for the parts of build `id`, for table `seq` (null: the worker could not). */
export interface InkReply { id: number; seq: number; cols: Float32Array[] | null }
/** The worker as the client uses it (a test hands in a stand-in). */
export interface InkWorkerLike { onmessage: ((e: MessageEvent<InkReply>) => void) | null; onerror: ((e: ErrorEvent) => void) | null; postMessage(m: unknown): void; terminate(): void }

/** The page's side of ink-worker.ts: sends the parts once per build and a table per lens state; only the newest table's answer is laid in (an older one that lands later is dropped). */
export class InkClient {
  private readonly make: () => InkWorkerLike;
  private dead: boolean;
  private w: InkWorkerLike | null = null;
  private partsId = -1;
  private seq = 0;
  private want: { id: number; seq: number; done: (cols: Float32Array[] | null) => void } | null = null;
  /** `make` makes the worker (a test's stand-in); left out, it is the real ink worker, where the browser has one. */
  constructor(make: (() => InkWorkerLike) | null = inkWorkers.make) {
    this.make = make ?? (() => new Worker(new URL('./ink-worker.ts', import.meta.url), { type: 'module' }));
    this.dead = make ? false : typeof Worker === 'undefined';
  }
  get available(): boolean { return !this.dead; }
  /** Whether an answer is on its way. */
  get busy(): boolean { return this.want !== null; }
  private worker(): InkWorkerLike {
    if (this.w) return this.w;
    const w = this.w = this.make();
    w.onmessage = (e) => {
      const d = e.data, want = this.want;
      if (!want || d.id !== want.id || d.seq !== want.seq) return;
      this.want = null;
      if (!d.cols) this.dead = true;
      want.done(d.cols);
    };
    w.onerror = () => { const want = this.want; this.want = null; this.dead = true; this.w?.terminate(); this.w = null; want?.done(null); };
    return w;
  }
  /** Sends the parts of build `id` (once per build; a structured copy, so the page keeps its own). */
  setParts(id: number, parts: InkPart[]): void {
    if (this.dead || id === this.partsId) return;
    try { this.worker().postMessage({ type: 'parts', id, parts }); this.partsId = id; } catch { this.dead = true; }
  }
  get partsSent(): number { return this.partsId; }
  /** Asks for the colours of build `id` under `lut`; `done` gets them, or null when the worker failed (the caller colours on the page). A newer ask replaces one still on its way. */
  ask(id: number, lut: InkLut, done: (cols: Float32Array[] | null) => void): void {
    if (this.dead) { done(null); return; }
    const seq = ++this.seq;
    this.want = { id, seq, done };
    try { this.worker().postMessage({ type: 'fill', id, seq, lut }); } catch { this.want = null; this.dead = true; done(null); }
  }
  /** Drops the answer on its way (a rebuild: it is for parts that are gone). */
  cancel(): void { this.want = null; }
  dispose(): void { this.w?.terminate(); this.w = null; this.want = null; }
}

// The ascites as ONE inflated hull (21 Nov 2026, organic design package A: /mnt/project-files/rebuild-3d/ascites-organic-design.md; Mohammad: "a flat right and left; it should have an organic curvature throughout").
// This file is the hull's LAYOUT (CPU): a boundary-fitting grid of points over the water, the attributes the hull program (ascites-hull-glsl.ts) reads, the thickness and the tap's ray walk. The depth
// itself (z) is made by the vertex shader from `aW`, so nothing here is a flat extrusion: the front and back sheets both sit at z = MID on the cavity wall (aW = 0) and swell to the middle (sqrt profile), so no vertex
// of the wall lies off the flank line and no face is flat.
//
// Layout (design 3.1): the wet part of the cavity wall (wallBelow) is resampled by arc length into NS + 1 points W[i]; the surface between its two ends into NS + 1 points S[i] (cosine-spaced in x). Vertex (i, j) of a sheet is
// mix(S[i], W[i], t[j]): rows 0..5 sit at fixed depths under the surface (ROW_DEPTHS, along the segment), the other rows go to the wall, denser toward it, the last row
// IS the wall (aW = 0). Columns 0 and NS collapse onto the two crossings. Two sheets (front aK = +1, back -1, the same points) and the lid (the surface row repeated across NK steps of aK from
// -1 to 1, aLid = 1). Topology is built once; only the attributes are rewritten, into preallocated arrays (no allocation per lay, apart from wallBelow's small point list).
// Imports ascites-pool.ts (the shared numbers), never ascites.ts, which imports this.
import { BufferAttribute, BufferGeometry } from 'three';
import { UNITS_PER_SCENE, xPlane, x3, yPlane, y3 } from '../figure-frame.ts';
import * as A from './ascites-pool.ts';
import { fluidBase } from './kit/fluid-step.js';
import { PLACED_GUT } from '../anatomy/placement.generated.ts';
import { CAVITY } from './ascites-cavity.ts';

/** The gut is tubes (the small bowel packed under the colon, docs/approved/anatomy-placement.md), at their own depth; the belly's middle plane is the middle of their depth, as
 *  today's is the middle of the bowel's and the colon's meshes, so the water lies round the gut where it is drawn. */
function gutMid(): number {
  const g: Record<string, unknown> = PLACED_GUT;
  let lo = Infinity, hi = -Infinity;
  const take = (v: unknown): void => { if (!Array.isArray(v)) return; if (typeof v[2] === 'number' && typeof v[0] === 'number') { lo = Math.min(lo, v[2]); hi = Math.max(hi, v[2]); return; } for (const x of v) take(x); };
  for (const k of ['ileum', 'colon', 'pack']) take(g[k]);
  return Number.isFinite(lo) && Number.isFinite(hi) ? Math.round(((lo + hi) / 2) * 1000) / 1000 : -0.09;
}

export const HULL = {
  /** Columns minus one (NS + 1 = 97 columns), rows per sheet, and lid steps across the depth. */
  NS: 96, NT: 20, NK: 9,
  /** The gut's middle plane (scene z): the rim plane, the flank line and the tap lie on it (organs.bin: bowel -0.224..-0.035, colon -0.104..0.040). */
  MID: gutMid(),
  /** How deep the water is front to back (22 Nov 2026, Mohammad: "the ascites should be more depth like anteroposteriorly"). Root cause of the thin sliver: the reach was a fixed 0.16 / 0.17, set only to just clear the gut (the figure's gut is
   *  0.19 deep), against a cavity 2.5 scene units wide, so the water was 1/8 as deep as it is wide. The reach is now the water's own half-width (the deepest distance from the wall, R, scene units) times an aspect, so a belly is as round
   *  from the side as from the front at every volume: the front sheet bulges forward by 0.42 R and the back sheet reaches back by 0.30 R (the fluid lies in front of the spine, so less behind). TF_MAX / TB_MAX only cap it. */
  ASPECT_F: 0.42, ASPECT_B: 0.30, TF_MAX: 0.6, TB_MAX: 0.42,
  /** The first film's radius (figure units) over which the body grows from a thin lens. */
  SMALL_R: 160,
} as const;

const { NS, NT, NK } = HULL;
const COLS = NS + 1, SHEET = COLS * NT, LID = COLS * NK, VERTS = 2 * SHEET + LID;

/** A wall point of the cavity below the water: its plate position and its depth under the surface (figure units). */
export interface WallPoint { x: number; y: number; d: number }

/** The cavity's wall polyline (figure units, y down) cut to under the surface: `surfaceY(x)` is its y at x. Points where the wall is below the surface keep depth; where the polyline crosses the
 *  surface a point of depth 0 is added. In the polyline's own order. (Moved from ascites-shell.ts, which the integration package deletes.) */
export function wallBelow(poly: readonly (readonly [number, number])[], surfaceY: (x: number) => number): WallPoint[] {
  const out: WallPoint[] = [];
  const depth = (i: number): number => poly[i]![1] - surfaceY(poly[i]![0]);
  const cross = (i: number, j: number): WallPoint => {
    const da = depth(i), db = depth(j), t = da / (da - db), a = poly[i]!, b = poly[j]!;
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, d: 0 };
  };
  for (let i = 0; i < poly.length; i++) {
    const d = depth(i), wet = d > 0, was = i > 0 && depth(i - 1) > 0;
    if (wet && i > 0 && !was) out.push(cross(i - 1, i));
    if (wet) out.push({ x: poly[i]![0], y: poly[i]![1], d });
    if (!wet && was) out.push(cross(i - 1, i));
  }
  return out;
}

/** Columns cluster toward the two crossings (cosine spacing): the body's rim there is a vertical tangent, and a column step of 8 units across it would be a visible facet. */
const ease = (u: number): number => 0.5 - 0.5 * Math.cos(Math.PI * u);
const smooth01 = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The profile of the body: 0 on the wall, 1 at w = 1 (the deepest point), vertical tangent at the wall: sqrt(w (2 - w)), an ellipse. w is the distance from the wall over the deepest distance. */
export const hullProfile = (w: number): number => { const c = Math.min(1, Math.max(0, w)); return Math.sqrt(c * (2 - c)); };

/** The round glass (30 Nov 2026, Mohammad picked "A2": docs/approved/ascites-surface.md "Round glass, narrower"): every horizontal slice of the
 *  water is a half ellipse front and back. At the point (x, y) of a slice whose crossings are xl..xr, the body's share of the full reach is
 *  (a0 / A0) sqrt(1 - u^2): u the place across the slice (-1 and 1 on the wall), a0 the slice's half width BEFORE the cavity's inset
 *  (CAVITY.INSET, so the narrower glass keeps its depth) and A0 the widest a0 of the water. The slices narrow into the round floor, so the
 *  floor is round from the side too; the sheets meet on the wall line with a vertical tangent. */
export function hullSlice(xl: number, xr: number, x: number, A0: number): number {
  const a = (xr - xl) / 2; if (!(a > 0) || !(A0 > 0)) return 0;
  const u = (x - (xl + xr) / 2) / a;
  // (the inset is given back in full from a slice INSET wide, eased in below that, so the last slices of the floor still close to nothing: a round floor from the side, never a flat step)
  const s = Math.min(1, a / CAVITY.INSET), a0 = a + CAVITY.INSET * s * s * (3 - 2 * s);
  return Math.min(1, a0 / A0) * Math.sqrt(Math.max(0, 1 - u * u));
}
/** The step (figure units) of the slice table a lay reads (HullLayout.profAt). */
const SLICE_DY = 2;
/** The polygon's left and right crossing of the horizontal at y (figure units), or null. */
/** The slice's crossings at `y`, written into `out` (left, right; no tuple per row: audit 10 Dec). False when the row misses the cavity. */
function spanInto(poly: readonly (readonly [number, number])[], y: number, out: Float64Array, at: number): boolean {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!;
    if ((a[1] <= y && y < b[1]) || (b[1] <= y && y < a[1])) { const x = a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]); if (x < lo) lo = x; if (x > hi) hi = x; }
  }
  if (!(hi > lo)) return false;
  out[at] = lo; out[at + 1] = hi;
  return true;
}

/** How far the front and back reach from MID (scene units): the aspect times the deepest wall distance (R, scene units), times `small` (a first film, radius R under SMALL_R, is a thin lens) and the
 *  living switch (0 is a flat pool). R grows with the volume and the cavity's bulge, so the depth scales with severity without a second volume curve. */
export function hullThickness(R: number, living: number, half = R): { tf: number; tb: number } {
  const r = Math.max(0, half) / UNITS_PER_SCENE, k = smooth01(0, HULL.SMALL_R, R) * Math.min(1, Math.max(0, living));
  return { tf: Math.min(HULL.TF_MAX, HULL.ASPECT_F * r) * k, tb: Math.min(HULL.TB_MAX, HULL.ASPECT_B * r) * k };
}

/** The squared distance from (x, y) to the wall's segment `k` (from point k - 1 to point k). */
function segD2(wx: Float64Array, wy: Float64Array, k: number, x: number, y: number): number {
  const ax = wx[k - 1]!, ay = wy[k - 1]!, bx = wx[k]! - ax, by = wy[k]! - ay, l2 = bx * bx + by * by;
  const tt = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by) / l2)) : 0;
  const px = ax + tt * bx, py = ay + tt * by;
  return (x - px) * (x - px) + (y - py) * (y - py);
}

export class HullLayout {
  readonly geometry = new BufferGeometry();
  /** The attributes' arrays, kept for the tests (and never reallocated). */
  readonly pos = new Float32Array(VERTS * 3); readonly aD = new Float32Array(VERTS); readonly aW = new Float32Array(VERTS);
  readonly aG = new Float32Array(VERTS * 2); readonly aK = new Float32Array(VERTS); readonly aLid = new Float32Array(VERTS);
  /** The body's share of its reach at each vertex (hullSlice), 0 on the wall. */
  readonly aE = new Float32Array(VERTS);
  /** The widest slice's half width before the inset (figure units), `A0` of hullSlice: hullThickness's `half`. 0 while there is no water. */
  half = 0;
  /** The cavity's slices (left, right crossing) every SLICE_DY from slY0, slRows of them (figure units). */
  private sl = new Float64Array(0); private slY0 = 0; private slRows = 0;
  /** The water as laid: its left, bottom, right and top (scene units). */
  readonly box = new Float64Array(4);
  readonly index: Uint32Array;
  /** The deepest distance from the wall (figure units), `uR`; 0 while there is no water. */
  radius = 0;
  /** The wet wall as laid (figure units, left to right, flat x y pairs) and its point count, for the tap and the tests. */
  wall = new Float64Array(0); wallN = 0;
  private wx = new Float64Array(0); private wy = new Float64Array(0); private cum = new Float64Array(0);
  private readonly sx = new Float64Array(COLS); private readonly sy = new Float64Array(COLS);
  private readonly ex = new Float64Array(COLS); private readonly ey = new Float64Array(COLS);
  private readonly indexCount: number;
  constructor() {
    const idx: number[] = [];
    for (let i = 0; i < NS; i++) for (let j = 0; j < NT - 1; j++) {
      const a = i * NT + j, b = a + NT;
      idx.push(a, a + 1, b, a + 1, b + 1, b);                                          // front: outward (+z)
      const a2 = a + SHEET, b2 = b + SHEET;
      idx.push(a2, b2, a2 + 1, a2 + 1, b2, b2 + 1);                                    // back: outward (-z)
    }
    for (let i = 0; i < NS; i++) for (let k = 0; k < NK - 1; k++) {
      const a = 2 * SHEET + i * NK + k, b = a + NK;
      idx.push(a, a + 1, b, a + 1, b + 1, b);                                          // lid: upward (+y)
    }
    this.index = new Uint32Array(idx); this.indexCount = idx.length;
    for (let v = 0; v < SHEET; v++) { this.aK[v] = 1; this.aK[v + SHEET] = -1; }
    for (let i = 0; i < COLS; i++) for (let k = 0; k < NK; k++) { const v = 2 * SHEET + i * NK + k; this.aK[v] = -1 + (2 * k) / (NK - 1); this.aLid[v] = 1; }
    const g = this.geometry;
    g.setAttribute('position', new BufferAttribute(this.pos, 3));
    g.setAttribute('aD', new BufferAttribute(this.aD, 1));
    g.setAttribute('aW', new BufferAttribute(this.aW, 1));
    g.setAttribute('aG', new BufferAttribute(this.aG, 2));
    g.setAttribute('aK', new BufferAttribute(this.aK, 1));
    g.setAttribute('aLid', new BufferAttribute(this.aLid, 1));
    g.setAttribute('aE', new BufferAttribute(this.aE, 1));
    g.setIndex(new BufferAttribute(this.index, 1));
    g.setDrawRange(0, 0);
    for (let v = 0; v < VERTS; v++) this.pos[v * 3 + 2] = HULL.MID;
  }
  get vertexCount(): number { return VERTS; }
  get sheet(): number { return SHEET; }
  /** Lays the hull for the cavity `poly` (figure units) under the surface `surfaceY(x)` (figure units, clamped to the wall top by the caller). */
  lay(poly: readonly (readonly [number, number])[], surfaceY: (x: number) => number): void {
    for (const _ of this.laySteps(poly, surfaceY)) { /* (all of it at once) */ }
  }
  /** `lay` in steps of 16 columns, for the first pool made ahead (ascites.ts warmSteps): cold it is 10 ms in node. */
  *laySteps(poly: readonly (readonly [number, number])[], surfaceY: (x: number) => number): Generator<void, void, void> {
    const pts = wallBelow(poly, surfaceY), n = pts.length;
    if (n < 2) { this.radius = 0; this.half = 0; this.wallN = 0; this.geometry.setDrawRange(0, 0); return; }
    if (this.wx.length < n) { const c = n + 32; this.wx = new Float64Array(c); this.wy = new Float64Array(c); this.cum = new Float64Array(c); this.wall = new Float64Array(2 * c); }
    const wx = this.wx, wy = this.wy, cum = this.cum;
    const rev = pts[0]!.x > pts[n - 1]!.x;
    for (let k = 0; k < n; k++) { const p = pts[rev ? n - 1 - k : k]!; wx[k] = p.x; wy[k] = p.y; this.wall[2 * k] = p.x; this.wall[2 * k + 1] = p.y; }
    this.wallN = n;
    cum[0] = 0;
    for (let k = 1; k < n; k++) cum[k] = cum[k - 1]! + Math.hypot(wx[k]! - wx[k - 1]!, wy[k]! - wy[k - 1]!);
    const total = cum[n - 1]!;
    // the columns: W[i] by arc length, S[i] cosine-spaced in x between the two crossings (the ends are the crossings themselves)
    let seg = 0;
    for (let i = 0; i < COLS; i++) {
      const s = total * ease(i / NS);
      while (seg < n - 2 && cum[seg + 1]! < s) seg++;
      const l = cum[seg + 1]! - cum[seg]!, u = l > 0 ? Math.min(1, Math.max(0, (s - cum[seg]!) / l)) : 0;
      this.ex[i] = wx[seg]! + (wx[seg + 1]! - wx[seg]!) * u; this.ey[i] = wy[seg]! + (wy[seg + 1]! - wy[seg]!) * u;
      const x = wx[0]! + (wx[n - 1]! - wx[0]!) * ease(i / NS);
      this.sx[i] = x; this.sy[i] = i === 0 ? wy[0]! : i === NS ? wy[n - 1]! : surfaceY(x);
    }
    this.ex[0] = wx[0]!; this.ey[0] = wy[0]!; this.ex[NS] = wx[n - 1]!; this.ey[NS] = wy[n - 1]!;
    // the widest slice of the water (hullSlice's A0): its rows from the surface's highest point to the floor
    // (the slices are read once per lay into a table every SLICE_DY units and interpolated: a scan of the polygon per vertex would cost the lay its 1 ms budget)
    let yTop = Infinity, yBot = -Infinity, A0 = 0;
    for (let k = 0; k < n; k++) { yTop = Math.min(yTop, wy[k]!); yBot = Math.max(yBot, wy[k]!); }
    const y0 = Math.floor(yTop) - 2 * SLICE_DY, rows = Math.ceil((yBot - y0) / SLICE_DY) + 3;
    if (this.sl.length < rows * 2) this.sl = new Float64Array(rows * 2 + 64);
    for (let r = 0; r < rows; r++) {
      if (spanInto(poly, y0 + r * SLICE_DY, this.sl, 2 * r)) A0 = Math.max(A0, (this.sl[2 * r + 1]! - this.sl[2 * r]!) / 2 + CAVITY.INSET);
      else { this.sl[2 * r] = NaN; this.sl[2 * r + 1] = NaN; }
    }
    this.slY0 = y0; this.slRows = rows; this.half = A0;
    yield;
    const rd = A.ROW_DEPTHS, nd = rd.length;
    this.layR = 0; this.layHint = 0;
    for (let i = 0; i < COLS; i++) {
      this.layColumn(i, n, surfaceY, rd, nd);
      if (i % 4 === 3) yield;
    }
    const R = this.layR, b = this.box;
    this.radius = R;
    b[0] = b[1] = Infinity; b[2] = b[3] = -Infinity;
    for (let v = 0; v < SHEET * 3; v += 3) {
      const x = this.pos[v]!, y = this.pos[v + 1]!;
      b[0] = Math.min(b[0]!, x); b[1] = Math.min(b[1]!, y); b[2] = Math.max(b[2]!, x); b[3] = Math.max(b[3]!, y);
    }
    yield;
    // the round glass: each vertex's share of the reach and its slope (scene units: per scene unit across x and up y), capped as the old profile's was (8 / R)
    const cap = (8 * UNITS_PER_SCENE) / Math.max(R, 1e-3), at = (x: number, y: number): number => this.profAt(x, y);
    // (the front sheet only: the back sheet and the lid repeat its plate points, so they take its numbers; forward differences, one unit)
    for (let v = 0; v < SHEET; v++) {
      const x = xPlane(this.pos[v * 3]!), y = yPlane(this.pos[v * 3 + 1]!);
      const e = this.aW[v]! > 0 ? at(x, y) : 0;
      let gx = (at(x + 1, y) - e) * UNITS_PER_SCENE, gy = -(at(x, y + 1) - e) * UNITS_PER_SCENE;
      const m = Math.hypot(gx, gy); if (m > cap) { gx *= cap / m; gy *= cap / m; }
      this.aE[v] = e; this.aG[v * 2] = gx; this.aG[v * 2 + 1] = gy;
      this.aE[v + SHEET] = e; this.aG[(v + SHEET) * 2] = gx; this.aG[(v + SHEET) * 2 + 1] = gy;
      if (v % NT === 0) { const i = v / NT; for (let k = 0; k < NK; k++) { const w = 2 * SHEET + i * NK + k; this.aE[w] = e; this.aG[w * 2] = gx; this.aG[w * 2 + 1] = gy; } }
      if (v % (8 * NT) === 8 * NT - 1) yield;
    }
    this.geometry.setDrawRange(0, this.indexCount);
    for (const nm of ['position', 'aD', 'aW', 'aG', 'aE']) (this.geometry.getAttribute(nm) as BufferAttribute).needsUpdate = true;
    this.geometry.boundingSphere = null;
  }
  private layR = 0; private layHint = 0;
  /** One column of `lay`'s vertices (a method of its own, not inside the generator: the engine made the loop fast after its fourth lay, 55, 14, 12 and 10 ms, now it is fast sooner). */
  private layColumn(i: number, n: number, surfaceY: (x: number) => number, rd: readonly number[], nd: number): void {
    const wx = this.wx, wy = this.wy;
      const dx = this.ex[i]! - this.sx[i]!, dy = this.ey[i]! - this.sy[i]!, L = Math.hypot(dx, dy);
      const t5 = L > 0 ? Math.min(1, rd[nd - 1]! / L) : 1;
      for (let j = 0; j < NT; j++) {
        let t: number;
        if (j < nd) t = L > 0 ? Math.min(1, rd[j]! / L) : 1;
        else { const u = (j - (nd - 1)) / (NT - nd); t = t5 + (1 - t5) * (1 - (1 - u) * (1 - u)); }
        if (j === NT - 1) t = 1;
        const x = this.sx[i]! + dx * t, y = this.sy[i]! + dy * t, v = i * NT + j;
        // the distance to the nearest wall point (only the distance: the slope (aG) is the round glass's, written for every vertex below (a direction away from the wall was worked
        // out here and written, then always overwritten there; audit 10 Dec, 2.2). A segment whose nearer end in y is already farther than the best so far cannot win: skipped.
        // (the nearest segment of the vertex before it is tried first: a vertex's neighbour is nearly always nearest the same stretch of wall, which makes `best` small at once, and a segment whose
        //  bounding box lies farther than `best` is skipped without its distance; the minimum over the same segments, so the same number)
        let best = Infinity, bk = this.layHint;
        if (this.layHint > 0 && this.layHint < n) { const d2 = segD2(wx, wy, this.layHint, x, y); if (d2 < best) best = d2; }
        for (let k = 1; k < n; k++) {
          const ay = wy[k - 1]!, cy = wy[k]!, gap = y < ay && y < cy ? Math.min(ay, cy) - y : y > ay && y > cy ? y - Math.max(ay, cy) : 0;
          if (gap * gap >= best) continue;
          const ax0 = wx[k - 1]!, cx = wx[k]!, gx = x < ax0 && x < cx ? Math.min(ax0, cx) - x : x > ax0 && x > cx ? x - Math.max(ax0, cx) : 0;
          if (gx * gx >= best) continue;
          const d2 = segD2(wx, wy, k, x, y);
          if (d2 < best) { best = d2; bk = k; }
        }
        this.layHint = bk;
        let d = Math.sqrt(best);
        if (j === NT - 1 || i === 0 || i === NS) d = 0;
        this.setVertex(v, x, y, Math.max(0, y - surfaceY(x)), d);
        if (d > this.layR) this.layR = d;
        // the back sheet repeats the front's plate point; the lid takes the surface row (j = 0) at every depth step
        this.copyVertex(v, v + SHEET);
        if (j === 0) for (let k = 0; k < NK; k++) { const w = 2 * SHEET + i * NK + k; this.copyVertex(v, w); this.aD[w] = 0; }
      }
  }
  // (aG is not written here: the round glass's pass at the end of lay writes it for every vertex, front, back and lid)
  private setVertex(v: number, x2: number, y2: number, d: number, w: number): void {
    this.pos[v * 3] = x3(x2); this.pos[v * 3 + 1] = y3(y2); this.pos[v * 3 + 2] = HULL.MID;
    this.aD[v] = d; this.aW[v] = w;
  }
  private copyVertex(from: number, to: number): void {
    this.pos[to * 3] = this.pos[from * 3]!; this.pos[to * 3 + 1] = this.pos[from * 3 + 1]!; this.pos[to * 3 + 2] = HULL.MID;
    this.aD[to] = this.aD[from]!; this.aW[to] = this.aW[from]!;
  }
  /** The body's share of its reach at a plate point (hullSlice over the laid cavity), for the tap. */
  profAt(x: number, y: number): number {
    if (this.wallN < 2 || this.slRows < 2) return 0;
    const t = (y - this.slY0) / SLICE_DY, r = Math.floor(t);
    if (r < 0 || r + 1 >= this.slRows) return 0;
    const f = t - r, l0 = this.sl[2 * r]!, r0 = this.sl[2 * r + 1]!, l1 = this.sl[2 * r + 2]!, r1 = this.sl[2 * r + 3]!;
    if (Number.isNaN(l0) || Number.isNaN(l1)) return 0;
    return hullSlice(l0 + (l1 - l0) * f, r0 + (r1 - r0) * f, x, this.half);
  }
  /** Distance (figure units) from a point to the wet wall as laid. */
  wallDistance(x: number, y: number): number {
    let best = Infinity; const w = this.wall;
    for (let k = 1; k < this.wallN; k++) {
      const ax = w[2 * k - 2]!, ay = w[2 * k - 1]!, bx = w[2 * k]! - ax, by = w[2 * k + 1]! - ay, l2 = bx * bx + by * by;
      const t = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by) / l2)) : 0;
      best = Math.min(best, (x - ax - t * bx) ** 2 + (y - ay - t * by) ** 2);
    }
    return Math.sqrt(best);
  }
  dispose(): void { this.geometry.dispose(); }
}

/** A point or direction in the group's local frame (scene units). */
export interface V3 { x: number; y: number; z: number }
/** The tap (design section 8): walks the ray through the hull's z range. Each sample maps back to the plate by the inverse of the rest-ray slide (project from the rest eye `E` onto MID),
 *  and hits when `holds(x, y)` (figure units) accepts it and its z lies inside that point's [zB, zF]. Returns the first hit's point, or null. `th` is the body's current thickness (hullThickness). */
export function hullHit(ray: { origin: V3; direction: V3 }, E: V3, layout: HullLayout, holds: (x: number, y: number) => boolean, th: { tf: number; tb: number }, steps = 16): { x: number; y: number } | null {
  const o = ray.origin, d = ray.direction;
  if (!(Math.abs(d.z) > 1e-9) || layout.wallN < 2 || !(layout.radius > 0)) return null;
  const zHi = HULL.MID + Math.max(th.tf, 1e-4), zLo = HULL.MID - Math.max(th.tb, 1e-4);
  const tA = (zHi - o.z) / d.z, tB = (zLo - o.z) / d.z, t0 = Math.min(tA, tB), t1 = Math.max(tA, tB);
  if (t1 < 0) return null;
  for (let s = 0; s <= steps; s++) {
    const t = t0 + ((t1 - t0) * s) / steps;
    if (t < 0) continue;
    const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t;
    const k = (E.z - pz) / (E.z - HULL.MID);
    if (!(k > 1e-6)) continue;
    const mx = E.x + (px - E.x) / k, my = E.y + (py - E.y) / k;   // back to the plate point (scene x, y on MID)
    const x = xPlane(mx), y = yPlane(my);
    if (!holds(x, y)) continue;
    const prof = layout.profAt(x, y);
    if (pz <= HULL.MID + th.tf * prof + 1e-9 && pz >= HULL.MID - th.tb * prof - 1e-9) return { x, y };
  }
  return null;
}

// (fluidBase is re-exported so the tests build the same surface the layer does without reaching into copied/)
export { fluidBase };

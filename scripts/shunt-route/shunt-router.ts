// One way to lay every shunt from vein to vein (plan of 11 Dec, approved: "Good implement"). A shunt's course
//  1. lands on each of its veins at the best clear spot of a stretch the figure draws solid (Mohammad, 11 Dec: "Can't have the shunt join the faded portion of the vessel"),
//  2. finds a clear way: outside every organ (the liver only when an end lies inside it) and at least CLEAR off every vessel's wall,
//  3. is one smooth curve: it leaves each vein side-on, at least EXIT_DEG off the vein's line, and bends no tighter than KMIN of its own radii where there is room.
// A short shunt is first tried as one cubic straight from vein to vein (direct); else a search on a coarse grid finds the way and a clamped cubic B-spline is fitted to it,
// its control points pushed clear and then faired by the bending energy (the summed squared second differences), which shares a turn along the course instead of leaving it
// all at the last fixed exit point (the corner the earlier relaxation left on every short shunt).
// Pure: no three.js, no clock. Run in node by scripts/gen-shunt-courses.mjs; the app reads the courses it wrote (shunt-courses.generated.ts).
import { fieldAt, type OrganFields } from './organ-field.ts';

export type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V): number => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const arcOf = (c: readonly V[]): number[] => { const s = [0]; for (let i = 1; i < c.length; i++) s.push(s[i - 1]! + len(sub(c[i]!, c[i - 1]!))); return s; };
function pointAt(c: readonly V[], s: readonly number[], t: number): { p: V; d: V } {
  let i = 1;
  while (i < c.length - 1 && s[i]! < t) i++;
  const u = Math.max(0, Math.min(1, (t - s[i - 1]!) / (s[i]! - s[i - 1]! || 1)));
  return { p: add(c[i - 1]!, mul(sub(c[i]!, c[i - 1]!), u)), d: norm(sub(c[i]!, c[i - 1]!)) };
}

/** The least room left between a shunt's wall and any vessel's wall or organ (scene units: 2 mm). */
export const CLEAR = 0.009;
/** The tightest bend aimed for, in the shunt's own radii (the app's floor is 3: custom-course.ts BEND_R). */
export const KMIN = 4;
/** How far off its vein's line a shunt leaves it, at least (degrees). */
export const EXIT_DEG = 50;

/** A vessel the course must keep clear of. */
/** A vessel the course must keep clear of; `whole`, the whole vein it is a piece of (its pieces meet end to end: one vein, not a junction). */
export interface RouteVessel { readonly id: string; readonly pts: readonly V[]; readonly radius: number; readonly whole?: string }
interface Seg { a: V; b: V; r: number; id: string }
const HC = 0.05;
const segDist = (p: V, s: Seg): number => {
  const ab = sub(s.b, s.a), l2 = dot(ab, ab), u = l2 > 0 ? Math.max(0, Math.min(1, dot(sub(p, s.a), ab) / l2)) : 0;
  return len(sub(p, add(s.a, mul(ab, u))));
};

/** The organs and the vessels, ready for distance queries. */
export class RouteSpace {
  private readonly segs: Seg[] = [];
  private readonly hash = new Map<string, number[]>();
  readonly byId = new Map<string, RouteVessel>();
  /** The vessels that run mostly inside the liver: a shunt with an end on one may pass through the liver (decision 2, 11 Dec). */
  readonly intra = new Set<string>();
  readonly organs: OrganFields;
  readonly vessels: readonly RouteVessel[];
  constructor(organs: OrganFields, vessels: readonly RouteVessel[]) {
    this.organs = organs; this.vessels = vessels;
    for (const v of vessels) {
      this.byId.set(v.id, v);
      for (let i = 1; i < v.pts.length; i++) this.segs.push({ a: v.pts[i - 1]!, b: v.pts[i]!, r: v.radius, id: v.id });
      const liver = organs.fields.liver;
      if (liver) { let n = 0; for (const p of v.pts) if (fieldAt(liver, organs.grid, p[0], p[1], p[2]) < 0) n++; if (n / v.pts.length > 0.5) this.intra.add(v.id); }
    }
    this.segs.forEach((s, n) => {
      const lo = [0, 1, 2].map((k) => Math.floor((Math.min(s.a[k]!, s.b[k]!) - 0.1) / HC)), hi = [0, 1, 2].map((k) => Math.floor((Math.max(s.a[k]!, s.b[k]!) + 0.1) / HC));
      for (let i = lo[0]!; i <= hi[0]!; i++) for (let j = lo[1]!; j <= hi[1]!; j++) for (let k = lo[2]!; k <= hi[2]!; k++) {
        const key = `${i},${j},${k}`, list = this.hash.get(key);
        if (list) list.push(n); else this.hash.set(key, [n]);
      }
    });
  }
  /** Whether `a` and `b` are one vein: the same piece, or two pieces of one whole vein (end to end). */
  same(a: string, b: string): boolean {
    if (a === b) return true;
    const w = this.byId.get(a)?.whole;
    return w != null && this.byId.get(b)?.whole === w;
  }
  /** Distance from `p` to the nearest vessel wall not skipped, and whose (0.1 when none is that near). */
  vesselGap(p: V, skip: (id: string) => boolean): { g: number; id: string } {
    const list = this.hash.get(`${Math.floor(p[0] / HC)},${Math.floor(p[1] / HC)},${Math.floor(p[2] / HC)}`);
    let g = 0.1, id = '';
    if (list) for (const n of list) { const s = this.segs[n]!; if (skip(s.id)) continue; const d = segDist(p, s) - s.r; if (d < g) { g = d; id = s.id; } }
    return { g, id };
  }
  /** Signed distance from `p` to the nearest organ not allowed (negative inside it), and which. */
  organGap(p: V, allow: ReadonlySet<string>): { g: number; id: string } {
    let g = 1, id = '';
    for (const [k, f] of Object.entries(this.organs.fields)) { if (allow.has(k)) continue; const d = fieldAt(f, this.organs.grid, p[0], p[1], p[2]); if (d < g) { g = d; id = k; } }
    return { g, id };
  }
  /** The vessels whose course comes within a wall's reach of `p` (a junction there: they are not obstacles near the end). */
  nearIds(p: V): Set<string> {
    return new Set(this.vessels.filter((v) => v.pts.some((w) => len(sub(w, p)) < v.radius + 0.03)).map((v) => v.id));
  }
}

export interface ShuntQuery {
  readonly hostA: string; readonly hostB: string;
  /** the shunt's radius (scene units) */
  readonly r: number;
  /** the stretch of each host an end may land on, as shares of its length [from, to] (its solid stretch) */
  readonly spanA?: readonly [number, number]; readonly spanB?: readonly [number, number];
}
export interface Routed { readonly pts: V[]; readonly ok: boolean; readonly why: string; /** how near it comes to passing (judgeCourse; higher is better, 1 passes) */ readonly merit?: number }

const exitCone = (t: V, ax: V): V => {
  const c = dot(t, ax), lim = Math.cos((EXIT_DEG * Math.PI) / 180);
  if (Math.abs(c) <= lim) return t;
  const perp = norm(sub(t, mul(ax, c)));
  return norm(add(mul(perp, Math.sin((EXIT_DEG * Math.PI) / 180)), mul(ax, Math.sign(c) * lim)));
};

/** How a laid course stands, judged as tests/shunt-courses.test.ts judges it: its tightest bend (its own radii, over points about 0.008 apart, two either side), and the least
 *  room between its wall and any vessel's or organ's (the vessels its ends enter, and organs, not counted over each end's entry stretch). */
export function judgeCourse(space: RouteSpace, q: ShuntQuery, P: readonly V[]): { bend: number; vessel: number; organ: number; what: string } {
  const D = evenly(P, 0.008), s = arcOf(D), L = s[s.length - 1]!, r = q.r, A = space.byId.get(q.hostA)!, B = space.byId.get(q.hostB)!;
  const allow = new Set<string>(space.intra.has(q.hostA) || space.intra.has(q.hostB) ? ['liver'] : []);
  const near = [space.nearIds(D[0]!), space.nearIds(D[D.length - 1]!)];
  let bend = Infinity, vessel = Infinity, organ = Infinity, what = '';
  for (let i = 2; i < D.length - 2; i++) {
    const t1 = sub(D[i]!, D[i - 2]!), t2 = sub(D[i + 2]!, D[i]!), a = Math.acos(Math.max(-1, Math.min(1, dot(t1, t2) / (len(t1) * len(t2) || 1))));
    if (a > 1e-9) bend = Math.min(bend, (len(t1) + len(t2)) / 2 / a / r);
  }
  for (let i = 0; i < D.length; i++) {
    const inA = s[i]! < 1.6 * (A.radius + 2.5 * r), inB = L - s[i]! < 1.6 * (B.radius + 2.5 * r);
    const o = inA || inB ? null : space.organGap(D[i]!, allow);
    if (o && o.g - r < organ) { organ = o.g - r; if (organ < 0) what = `${o.id} at ${(s[i]! / L).toFixed(2)}`; }
    const skip = (id: string): boolean => ((inA || inB) && (space.same(id, A.id) || space.same(id, B.id))) || (inA && near[0]!.has(id)) || (inB && near[1]!.has(id));
    const v = space.vesselGap(D[i]!, skip);
    if (v.g - r < vessel) { vessel = v.g - r; if (vessel < 0) what = `${v.id} at ${(s[i]! / L).toFixed(2)}`; }
  }
  return { bend, vessel, organ, what };
}
/** A course `c` resampled evenly, about `step` apart. */
export function evenly(c: readonly V[], step: number): V[] {
  const s = arcOf(c), L = s[s.length - 1]!, n = Math.max(16, Math.ceil(L / step) + 1), out: V[] = [];
  for (let i = 0; i < n; i++) out.push(pointAt(c, s, (L * i) / (n - 1)).p);
  return out;
}
/** What a course must meet to be laid: no bend under BEND_FLOOR radii, its wall off every vessel's, and at most a hair into an organ's surface (the field is a centimetre grid). */
export const BEND_FLOOR = 3.05;
/** The hair a course may run into an organ's surface, on the field it is laid on (ORGAN_GRID): tests/shunt-courses.test.ts judges on that same field with this same give. */
export const ORGAN_GIVE = 0.004;
/** The organ field's grid, a centimetre: laid and judged on one field, so the laying and the check cannot disagree (on a 2 cm field the check read 2 to 4 mm deeper). */
export const ORGAN_GRID = 0.01;
const passes = (j: { bend: number; vessel: number; organ: number }): boolean => j.bend >= BEND_FLOOR && j.vessel >= 0 && j.organ >= -ORGAN_GIVE;
const merit = (j: { bend: number; vessel: number; organ: number }): number =>
  Math.min(1, j.bend / BEND_FLOOR) + 20 * Math.min(0, j.vessel) + 20 * Math.min(0, j.organ + ORGAN_GIVE) - 1e-3;

/** The course of one shunt between two veins: the ways below in turn, the first whose course passes (else the one that comes nearest): one cubic straight across, then the
 *  search, each first landing only where no other vessel joins the vein, then anywhere on its solid stretch. */
export function routeShunt(space: RouteSpace, q: ShuntQuery): Routed {
  let best: Routed | null = null;
  for (const [crowd, strict] of [[false, true], [true, true], [true, false]] as const) {
    for (const way of [routeDirect, routeSearch]) {
      const r = way(space, q, crowd, strict);
      if (!r || !r.pts.length) continue;
      const j = judgeCourse(space, q, r.pts);
      if (passes(j)) return { ...r, ok: true, merit: 1 };
      const m = merit(j);
      if (!best || m > best.merit!) best = { ...r, ok: false, merit: m, why: `${r.why}: bend ${j.bend.toFixed(1)}, vessel ${j.vessel.toFixed(3)}, organ ${j.organ.toFixed(3)} ${j.what}` };
    }
  }
  return best ?? { pts: [], ok: false, why: 'no way found', merit: -Infinity };
}

type Land = { p: V; d: V; skip: Set<string> };
function landings(space: RouteSpace, h: RouteVessel, span: readonly [number, number] | undefined, allow: ReadonlySet<string>, crowd: boolean, r: number): Land[] {
  const c = h.pts, s = arcOf(c), L = s[s.length - 1]!, [f0, f1] = span ?? [0.04, 0.96], out: Land[] = [];
  for (let t = f0 * L; t <= f1 * L + 1e-9; t += 0.015) {
    const { p, d } = pointAt(c, s, t);
    // (never a landing on a stretch of vein buried in an organ the shunt may not enter)
    if (space.organGap(p, allow).g < -0.002) continue;
    out.push({ p, d, skip: space.nearIds(p) });
  }
  // (first, only where no other vessel lies within the shunt's entry stretch: there nothing is kept clear of, and the shunt entered on top of a vessel that joins the vein
  //  there, the left gastric to lower cava shunt over the portocaval shunt's end; then anywhere on its stretch, when the vein has no such place)
  const entry = 1.6 * (h.radius + 2.5 * r);
  const free = out.filter((l) => space.vesselGap(l.p, (id) => space.same(id, h.id)).g > entry);
  return crowd || !free.length ? out : free;
}

/** A short shunt: one cubic from vein to vein, each end leaving side-on, over pairs of landings nearest first; of the first that clear everything with no bend under KMIN,
 *  the shortest and least turning. Null when none does (the search then lays it). */
function routeDirect(space: RouteSpace, q: ShuntQuery, crowd: boolean, _strict: boolean): Routed | null {
  const A = space.byId.get(q.hostA)!, B = space.byId.get(q.hostB)!, r = q.r, need = r + CLEAR;
  const allow = new Set<string>(space.intra.has(q.hostA) || space.intra.has(q.hostB) ? ['liver'] : []);
  const LA = landings(space, A, q.spanA, allow, crowd, r), LB = landings(space, B, q.spanB, allow, crowd, r);
  const pairs: [number, number, number][] = [];
  for (let i = 0; i < LA.length; i++) for (let j = 0; j < LB.length; j++) pairs.push([i, j, len(sub(LB[j]!.p, LA[i]!.p))]);
  pairs.sort((x, y) => x[2] - y[2]);
  if (!pairs.length || pairs[0]![2] > 0.7) return null;
  const eA = A.radius + 2.5 * r, eB = B.radius + 2.5 * r;
  let best: { pts: V[]; score: number } | null = null, found = 0, tried = 0;
  for (const [i, j, g] of pairs) {
    if (g > pairs[0]![2] * 1.6 + 0.05 || found >= 12 || tried > 4000) break;
    const a = LA[i]!, b = LB[j]!, ch = norm(sub(b.p, a.p));
    for (const lean of [0, 1]) {
      let nA = exitCone(ch, a.d), nB = exitCone(mul(ch, -1), b.d);
      if (lean) { nA = exitCone(norm(add(nA, ch)), a.d); nB = exitCone(norm(sub(nB, ch)), b.d); }
      for (const hk of [0.45, 0.65, 0.9]) {
        tried++;
        const h = hk * g, TA = mul(nA, 3 * h), TB = mul(nB, -3 * h), N = Math.max(24, Math.ceil(g / 0.008)), P: V[] = [];
        for (let k = 0; k <= N; k++) {
          const t = k / N, t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
          P.push([0, 1, 2].map((m) => h00 * a.p[m]! + h10 * TA[m]! + h01 * b.p[m]! + h11 * TB[m]!) as V);
        }
        let ok = true, turn = 0;
        for (let k = 1; k < N && ok; k++) {
          const u = sub(P[k]!, P[k - 1]!), v = sub(P[k + 1]!, P[k]!), lu = len(u), lv = len(v), ang = Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (lu * lv || 1))));
          turn += ang;
          if (ang > 1e-9 && (lu + lv) / 2 / ang < KMIN * r) ok = false;
        }
        if (!ok) continue;
        const s = arcOf(P), L = s[s.length - 1]!;
        for (let k = 0; k <= N && ok; k++) {
          const sA = s[k]!, sB = L - s[k]!;
          if (sA < eA || sB < eB) continue;
          const inA = sA < eA * 1.6, inB = sB < eB * 1.6;
          const skip = (id: string): boolean => ((inA || inB) && (space.same(id, A.id) || space.same(id, B.id))) || (inA && a.skip.has(id)) || (inB && b.skip.has(id));
          if (space.organGap(P[k]!, allow).g < need || space.vesselGap(P[k]!, skip).g < need) ok = false;
        }
        if (!ok) continue;
        found++;
        const score = L + 0.05 * turn;
        if (!best || score < best.score) best = { pts: P, score };
        break;
      }
    }
  }
  return best ? { pts: best.pts, ok: true, why: 'direct' } : null;
}

// ---- the search, the spline and its fairing
type Cand = { land: V; n: V; out: V; skip: Set<string>; e: number; d: V };
/** A clamped uniform cubic B-spline through control points `C`, `per` samples a span, with each sample's share along the spline. */
function sampleSpline(C: readonly V[], per: number): { p: V; u: number }[] {
  const n = C.length, P = [C[0]!, C[0]!, ...C, C[n - 1]!, C[n - 1]!], segs = P.length - 3, out: { p: V; u: number }[] = [];
  for (let sg = 0; sg < segs; sg++) for (let t = 0; t < per; t++) {
    const u = t / per, b0 = (1 - u) ** 3 / 6, b1 = (3 * u ** 3 - 6 * u * u + 4) / 6, b2 = (-3 * u ** 3 + 3 * u * u + 3 * u + 1) / 6, b3 = u ** 3 / 6;
    const a = P[sg]!, b = P[sg + 1]!, c = P[sg + 2]!, d = P[sg + 3]!;
    out.push({ p: [0, 1, 2].map((k) => b0 * a[k]! + b1 * b[k]! + b2 * c[k]! + b3 * d[k]!) as V, u: (sg + u) / segs });
  }
  out.push({ p: C[n - 1]!, u: 1 });
  return out;
}

function routeSearch(space: RouteSpace, q: ShuntQuery, crowd: boolean, strict: boolean): Routed {
  const A = space.byId.get(q.hostA)!, B = space.byId.get(q.hostB)!, r = q.r, need = r + CLEAR, margin = 0.006;
  const allow = new Set<string>(space.intra.has(q.hostA) || space.intra.has(q.hostB) ? ['liver'] : []);
  // landing candidates: along each host's allowed stretch every 0.015, 12 directions round its axis, tilted along it 0, 0.5 or 1 either way; the exit point must be free
  const cands = (h: RouteVessel, span: readonly [number, number] | undefined): Cand[] => {
    const out: Cand[] = [];
    for (const L of landings(space, h, span, allow, crowd, r)) {
      const u = norm(Math.abs(L.d[2]) < 0.9 ? cross(L.d, [0, 0, 1]) : cross(L.d, [1, 0, 0])), w = cross(L.d, u), e = h.radius + 2.5 * r;
      for (let k = 0; k < 12; k++) for (const tilt of [0, 0.5, -0.5, 1, -1]) {
        const a = (k / 12) * Math.PI * 2, n = norm(add(add(mul(u, Math.cos(a)), mul(w, Math.sin(a))), mul(L.d, tilt))), o = add(L.p, mul(n, e));
        // (the exit's whole line, out to where the spline leaves it, clear of every other vessel: the line is fixed, nothing later can move it off one)
        const line = (strict ? [0.5, 0.8, 1.2, 1.7] : [1]).map((k) => add(L.p, mul(n, k * e)));
        if (space.organGap(o, allow).g < need || line.some((x) => space.vesselGap(x, (id) => space.same(id, h.id)).g < need)) continue;
        out.push({ land: L.p, n, out: o, skip: L.skip, e, d: L.d });
      }
    }
    return out;
  };
  const CA = cands(A, q.spanA), CB = cands(B, q.spanB);
  if (!CA.length || !CB.length) return { pts: [], ok: false, why: `no landing (${CA.length}, ${CB.length})` };
  // A* on a 0.02 grid: from every exit of A to any exit of B, each step costing more the nearer it runs to a wall
  const G = 0.02, key = (i: number, j: number, k: number): string => `${i},${j},${k}`, centre = (i: number, j: number, k: number): V => [i * G, j * G, k * G];
  const cell = (p: V): [number, number, number] => [Math.round(p[0] / G), Math.round(p[1] / G), Math.round(p[2] / G)];
  const freeMemo = new Map<string, number>();
  const clearAt = (i: number, j: number, k: number): number => {
    const kk = key(i, j, k), hit = freeMemo.get(kk);
    if (hit != null) return hit;
    const p = centre(i, j, k), v = Math.min(space.organGap(p, allow).g, space.vesselGap(p, () => false).g);
    freeMemo.set(kk, v);
    return v;
  };
  const goals = new Map<string, Cand>();
  for (const c of CB) goals.set(key(...cell(c.out)), c);
  const goalPts = [...goals.values()].map((c) => c.out);
  const hfun = (p: V): number => { let m = Infinity; for (const g of goalPts) m = Math.min(m, len(sub(p, g))); return m; };
  type Node = { f: number; g: number; i: number; j: number; k: number };
  const open: Node[] = [], best = new Map<string, number>(), from = new Map<string, string | Cand>();
  const push = (n: Node): void => {
    open.push(n);
    let x = open.length - 1;
    while (x > 0) { const y = (x - 1) >> 1; if (open[y]!.f <= open[x]!.f) break; [open[x], open[y]] = [open[y]!, open[x]!]; x = y; }
  };
  const pop = (): Node => {
    const top = open[0]!, last = open.pop()!;
    if (open.length) {
      open[0] = last;
      let x = 0;
      for (;;) {
        const l = 2 * x + 1, rr = l + 1;
        let m = x;
        if (l < open.length && open[l]!.f < open[m]!.f) m = l;
        if (rr < open.length && open[rr]!.f < open[m]!.f) m = rr;
        if (m === x) break;
        [open[x], open[m]] = [open[m]!, open[x]!]; x = m;
      }
    }
    return top;
  };
  for (const c of CA) {
    const [i, j, k] = cell(c.out), kk = key(i, j, k);
    if ((best.get(kk) ?? Infinity) <= 0) continue;
    best.set(kk, 0); from.set(kk, c); push({ f: hfun(centre(i, j, k)), g: 0, i, j, k });
  }
  const cost = (d: number): number => 1 + 6 * Math.max(0, 1 - (d - need) / 0.06);
  let hit: string | null = null, expanded = 0;
  while (open.length && expanded < 400000) {
    const n = pop(), kk = key(n.i, n.j, n.k);
    if (n.g > (best.get(kk) ?? Infinity) + 1e-12) continue;
    expanded++;
    if (goals.has(kk)) { hit = kk; break; }
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (let dk = -1; dk <= 1; dk++) {
      if (!di && !dj && !dk) continue;
      const i = n.i + di, j = n.j + dj, k = n.k + dk, nk = key(i, j, k), d = clearAt(i, j, k);
      if (d < need && !goals.has(nk)) continue;
      const g = n.g + G * Math.hypot(di, dj, dk) * cost(d);
      if (g < (best.get(nk) ?? Infinity)) { best.set(nk, g); from.set(nk, kk); push({ f: g + hfun(centre(i, j, k)), g, i, j, k }); }
    }
  }
  if (!hit) return { pts: [], ok: false, why: `no way through (${expanded} cells)` };
  const path: V[] = [];
  let cur: string | Cand = hit, ca: Cand | null = null;
  while (typeof cur === 'string') {
    const [i, j, k] = cur.split(',').map(Number) as [number, number, number];
    path.unshift(centre(i, j, k));
    const nx: string | Cand = from.get(cur)!;
    if (typeof nx !== 'string') { ca = nx; break; }
    cur = nx;
  }
  // the exit at each landing: of the directions free there, the one nearest the way the path leaves
  const pick = (cs: Cand[], land: V, toward: V): Cand => {
    let b = cs[0]!, bd = -Infinity;
    for (const c of cs) { if (len(sub(c.land, land)) > 1e-9) continue; const d = dot(c.n, norm(sub(toward, c.land))); if (d > bd) { bd = d; b = c; } }
    return b;
  };
  const cA = pick(CA, ca!.land, path[Math.min(path.length - 1, 3)]!), cB = pick(CB, goals.get(hit)!.land, path[Math.max(0, path.length - 4)]!);
  const exitA = (k: number): V => add(cA.land, mul(cA.n, k * cA.e)), exitB = (k: number): V => add(cB.land, mul(cB.n, k * cB.e));
  // the spline's control points: two on each exit's line, the rest from the search's path every ~0.05
  let mid: V[] = [cA.out, ...path, goals.get(hit)!.out];
  {
    const s = arcOf(mid), L = s[s.length - 1]!, m = Math.max(1, Math.round(L / 0.05)), res: V[] = [];
    for (let i = 1; i < m; i++) res.push(pointAt(mid, s, (L * i) / m).p);
    mid = res;
  }
  let C: V[] = [cA.land, exitA(0.9), exitA(1.7), ...mid, exitB(1.7), exitB(0.9), cB.land];
  const fixed = (i: number): boolean => i < 2 || i > C.length - 3;
  const skipA = (id: string): boolean => space.same(id, A.id) || cA.skip.has(id), skipB = (id: string): boolean => space.same(id, B.id) || cB.skip.has(id);
  const gapAt = (p: V, sA: number, sB: number): number => {
    const inA = sA < cA.e * 1.6, inB = sB < cB.e * 1.6;
    const vg = space.vesselGap(p, (id) => (inA && skipA(id)) || (inB && skipB(id)) || ((inA || inB) && (space.same(id, A.id) || space.same(id, B.id)))).g;
    return Math.min(space.organGap(p, allow).g, vg);
  };
  // clearance: push the control points that shape a too-close sample away down the field, with a little smoothing
  const clearPush = (CC: V[], grad: V[], k: number): void => {
    const S = sampleSpline(CC, 6), s = arcOf(S.map((x) => x.p)), L = s[s.length - 1]!, n = CC.length, segs = n + 1;
    S.forEach((x, idx) => {
      const sA = s[idx]!, sB = L - s[idx]!, g = gapAt(x.p, sA, sB), want = need + margin;
      if (g >= want) return;
      const e = 0.004, gr = [0, 1, 2].map((m) => { const pp: V = [...x.p]; pp[m] += e; return (gapAt(pp, sA, sB) - g) / e; }) as V;
      const dir = norm(gr), seg = Math.min(segs - 1, Math.floor(x.u * segs));
      for (let c = seg - 2; c <= seg + 1; c++) if (c >= 0 && c < n && !fixed(c)) grad[c] = add(grad[c]!, mul(dir, (want - g) * k));
    });
  };
  for (let it = 0; it < 160; it++) {
    const grad: V[] = C.map(() => [0, 0, 0]);
    clearPush(C, grad, 0.9);
    for (let i = 1; i < C.length - 1; i++) if (!fixed(i)) grad[i] = add(grad[i]!, mul(sub(mul(add(C[i - 1]!, C[i + 1]!), 0.5), C[i]!), 0.25));
    C = C.map((c, i) => (fixed(i) ? c : add(c, grad[i]!)));
  }
  // the curvature floor: where the course bends tighter than KMIN of its radii, the control points that shape it are relaxed toward their neighbours
  const floor = (): void => {
    for (let it = 0; it < 1500; it++) {
      const S = sampleSpline(C, 8), n = C.length, segs = n + 1, hot = new Uint8Array(n);
      for (let i = 1; i < S.length - 1; i++) {
        const t1 = sub(S[i]!.p, S[i - 1]!.p), t2 = sub(S[i + 1]!.p, S[i]!.p), l1 = len(t1), l2 = len(t2);
        if (l1 < 1e-9 || l2 < 1e-9) continue;
        const ang = Math.acos(Math.max(-1, Math.min(1, dot(t1, t2) / (l1 * l2))));
        if ((l1 + l2) / 2 / Math.max(ang, 1e-9) >= KMIN * r) continue;
        const sg = Math.min(segs - 1, Math.floor(S[i]!.u * segs));
        for (let k = sg - 2; k <= sg + 1; k++) if (k >= 0 && k < n) hot[k] = 1;
      }
      let any = false;
      const next = C.map((c, i) => { if (fixed(i) || !hot[i]) return c; any = true; return add(mul(c, 0.5), mul(add(C[i - 1]!, C[i + 1]!), 0.25)); });
      if (!any) break;
      C = next;
    }
  };
  floor();
  // each exit turned toward where the course goes next, kept EXIT_DEG off its vein's line, then the floor once more
  for (let round = 0; round < 3; round++) {
    const m = C.length, nA = exitCone(norm(sub(C[4]!, C[0]!)), cA.d), nB = exitCone(norm(sub(C[m - 5]!, C[m - 1]!)), cB.d);
    C[1] = add(C[0]!, mul(nA, 0.9 * cA.e)); C[m - 2] = add(C[m - 1]!, mul(nB, 0.9 * cB.e));
    floor();
  }
  // the bending energy: every free control point down the gradient of the summed squared second differences, the clearance push every fourth round
  const rough = C.slice();
  for (let it = 0; it < 800; it++) {
    const n = C.length, D2: V[] = C.map((c, i) => (i === 0 || i === n - 1 ? [0, 0, 0] : sub(add(C[i - 1]!, C[i + 1]!), mul(c, 2))));
    const grad: V[] = C.map(() => [0, 0, 0]);
    for (let j = 1; j < n - 1; j++) {
      if (fixed(j)) continue;
      const g4 = add(add(j > 1 ? D2[j - 1]! : [0, 0, 0], j < n - 2 ? D2[j + 1]! : [0, 0, 0]), mul(D2[j]!, -2));
      grad[j] = mul(g4, -0.04);
    }
    if (it % 4 === 0) clearPush(C, grad, 1.8);
    C = C.map((c, i) => (fixed(i) ? c : add(c, grad[i]!)));
  }
  // the faired course is kept only where it is no worse: clear of everything, no tighter anywhere and not much longer (clear: at least half the CLEAR margin kept, a millimetre:
  //  a course that gave up its smooth line for the last hair of margin detoured and kinked, the inferior mesenteric to right hepatic vein's at a radius)
  const rate = (CC: V[]): { w: number; b: number; L: number } => {
    const P = sampleSpline(CC, 10).map((x) => x.p), s = arcOf(P), L = s[s.length - 1]!;
    let w = Infinity, b = Infinity;
    for (let i = 0; i < P.length; i++) w = Math.min(w, gapAt(P[i]!, s[i]!, L - s[i]!) - need);
    for (let i = 2; i < P.length - 2; i++) {
      const t1 = sub(P[i]!, P[i - 2]!), t2 = sub(P[i + 2]!, P[i]!), a = Math.acos(Math.max(-1, Math.min(1, dot(t1, t2) / (len(t1) * len(t2) || 1))));
      if (a > 1e-9) b = Math.min(b, (len(t1) + len(t2)) / 2 / a);
    }
    return { w, b: b / r, L };
  };
  const r0 = rate(rough), r1 = rate(C), clear = (x: { w: number }): boolean => x.w > -CLEAR / 2;
  if ((clear(r0) && !clear(r1)) || (clear(r0) === clear(r1) && (r0.b >= r1.b || r1.L > 1.3 * r0.L))) C = rough;
  let fin = C === rough ? r0 : r1;
  // a bend still tighter than the floor (the clearance push bent it back): the floor once more, kept when it is no less clear or still clear of every wall
  if (fin.b < KMIN) {
    const keep = C;
    floor();
    const r2 = rate(C);
    if (r2.b > fin.b && (clear(r2) || !clear(fin) || r2.w > -CLEAR)) fin = r2;
    else C = keep;
  }
  const pts = sampleSpline(C, 10).map((x) => x.p);
  return { pts, ok: clear(fin), why: clear(fin) ? 'search' : `gap ${fin.w.toFixed(3)}` };
}

/** The longest stretch of a vessel drawn solid, as shares of its length [from, to], from its opacity along it (`alphaAt(u, x, y)`), at least SOLID of the most its whole vein is
 *  drawn (a vein drawn receded along all its length, the cava at 0.45, is solid at that level: the shunt then fades into it). Null when it has none worth landing on. */
export const SOLID = 0.95;
export function solidSpan(pts: readonly V[], alphaAt: (u: number, x: number, y: number) => number, wholeMax: number): [number, number] | null {
  const N = 60, s = arcOf(pts), L = s[s.length - 1]!, th = SOLID * Math.min(1, wholeMax);
  let best: [number, number] | null = null, run: number | null = null;
  for (let i = 0; i <= N; i++) {
    const u = i / N, q = pointAt(pts, s, u * L).p, ok = alphaAt(u, q[0], q[1]) >= th - 1e-6;
    if (ok && run == null) run = u;
    if ((!ok || i === N) && run != null) { const e = ok ? u : (i - 1) / N; if (!best || e - run > best[1] - best[0]) best = [run, e]; run = null; }
  }
  return best && best[1] - best[0] > 0.04 ? best : null;
}

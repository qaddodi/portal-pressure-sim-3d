// Where a custom shunt (Add shunt: any portal vein to any systemic vein, or two portal veins; topology.js customShuntId) lies on the BODY figure, in 3D.
// Root cause (Mohammad, 1 Dec: "this supposed to be PV-MHV shunt ... doesn't even come close", "ALL SHUNTS"): the body course was the retired 2D plate's path
// (data.copied.ts CUSTOM_SHUNT_PATH) carried by the 2D map at one flat depth (TIER_Z.over). The figure has drawn the approved 3D placement since the new anatomy
// (b2ade224), so those paths ended 0.09 to 0.27 scene units (4 to 13 vein radii) from the veins they name, at the wrong depth (the PV to MHV shunt's hepatic
// end lay 0.139 off the middle hepatic vein). The course is now laid on the vessels the figure draws:
//   1. each end lands ON the named vein (the widest drawn vein at its engine station), on the half of it nearer that station, at the point nearest the other end
//      (a TIPS-like tract into the middle hepatic vein meets it where it is nearest the portal vein, not at its far tip);
//   2. it leaves and reaches each vein side-on (at least 60 degrees off the vein's axis at the mouth), along one smooth cubic between the two ends, at the ends' own depths;
//   3. it keeps clear of every other drawn vessel away from its ends, as the stents' and surgical shunts' tracts do (placed-network.ts THE TRACTS CROSS NOTHING).
// Pure numbers on NETWORK (no three.js): tests/custom-shunt-course.test.ts checks every custom shunt.
import { CUSTOM_EDGES } from './data.copied.ts';
import { NODES } from '../../engine/hales/portal/topology.js';
import { NETWORK, type NetVessel } from '../vessels/network.ts';
import type { Vec3 } from '../anatomy/vessels.ts';

type V = Vec3;
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V): number => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V): V => { const l = len(a); return l < 1e-12 ? [0, 0, 0] : mul(a, 1 / l); };
const smooth = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/** The spacing of the laid course (scene units), the stretch along it a push away from a vessel eases over, and the least it keeps from any other vessel, wall to wall. */
const STEP = 0.006, SPAN = 0.15, CLEAR = 0.009;
/** The tightest bend a course may make, in its own radii (docs/approved/anatomy-placement.md: about 3). */
export const BEND_R = 3;
/** The radius of the circle through three points (Infinity on a straight line). */
export function bendR(a: V, b: V, c: V): number {
  const ab = sub(b, a), ac = sub(c, a), x: V = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]], area = len(x) / 2;
  return area < 1e-12 ? Infinity : (len(ab) * len(sub(c, b)) * len(ac)) / (4 * area);
}
/** The least angle an end leaves or reaches its vein at (degrees). */
export const CUSTOM_MIN_DEG = 60;

/** The arc lengths along a polyline. */
function arcOf(c: readonly V[]): number[] {
  const s = [0];
  for (let i = 1; i < c.length; i++) s.push(s[i - 1]! + len(sub(c[i]!, c[i - 1]!)));
  return s;
}
/** A polyline resampled to `n` points, even in arc length. */
export function resample3(c: readonly V[], n: number): V[] {
  const s = arcOf(c), L = s[s.length - 1]!, out: V[] = [];
  let k = 1;
  for (let i = 0; i < n; i++) {
    const t = (L * i) / (n - 1);
    while (k < c.length - 1 && s[k]! < t) k++;
    const a = c[k - 1]!, b = c[k]!, seg = s[k]! - s[k - 1]!, u = seg > 0 ? Math.min(1, Math.max(0, (t - s[k - 1]!) / seg)) : 0;
    out.push(add(a, mul(sub(b, a), u)));
  }
  return out;
}
/** The nearest point of polyline `c` to `p`: the point, its distance, its arc length, and the segment's direction there. */
export function nearestOn(c: readonly V[], p: V): { at: V; d: number; s: number; dir: V } {
  let best = { at: c[0]!, d: Infinity, s: 0, dir: [1, 0, 0] as V }, s = 0;
  for (let i = 1; i < c.length; i++) {
    const a = c[i - 1]!, ab = sub(c[i]!, a), l2 = dot(ab, ab), u = l2 > 0 ? Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2)) : 0, q = add(a, mul(ab, u)), d = len(sub(p, q));
    if (d < best.d) best = { at: q, d, s: s + u * Math.sqrt(l2), dir: norm(ab) };
    s += Math.sqrt(l2);
  }
  return best;
}

/** A station's name (topology.js NODES). */
const stationName = (n: string): string | undefined => (NODES as { id: string; label?: string }[]).find((q) => q.id === n)?.label;
let drawnMemo: NetVessel[] | null = null;
const drawn = (): NetVessel[] => (drawnMemo ??= NETWORK.filter((v) => v.pts.length > 1 && v.kind !== 'liver'));
/** A station's name without its note ("Portal vein (main)" is the portal vein). */
const bare = (s: string | undefined): string => (s ?? '').replace(/\s*\(.*\)\s*$/, '').trim().toLowerCase();
/** The vein a custom shunt's end is sewn to at engine station `node` (`name`, the station's own name, topology.js nodeLabel): the drawn main vein there that the station names
 *  (the portal vein at "Portal vein (main)", the left renal vein at "Left renal vein", never the intrarenal veins or the brachiocephalic veins that meet there too), the widest
 *  when several do (the cava's two pieces); else the widest drawn main vein there (the iliac station: the cava's foot); else a drawn collateral that runs into it (the varices'
 *  stations VAR and GV have no main vein). Its course and which end is the station's. */
export function customHost(node: string, name?: string): { v: NetVessel; atStart: boolean } | null {
  const all = drawn().filter((v) => v.from === node || v.to === node);
  const main = all.filter((v) => v.kind !== 'shunt' && v.kind !== 'collateral'), want = bare(name);
  const named = want ? main.filter((v) => { const l = bare(v.label); return l.length > 0 && (l.startsWith(want) || want.startsWith(l)); }) : [];
  const pool = named.length ? named : main.length ? main : all.filter((v) => v.kind === 'collateral' && v.to === node);
  if (!pool.length) return null;
  const v = pool.reduce((m, o) => (o.radius > m.radius ? o : m));
  return { v, atStart: v.from === node };
}
/** The stretch of the host an end may land on: its half nearer the station. */
function hostHalf(h: { v: NetVessel; atStart: boolean }): V[] {
  const c = h.v.pts as V[], s = arcOf(c), L = s[s.length - 1]!;
  const keep = c.filter((_, i) => (h.atStart ? s[i]! <= L / 2 : s[i]! >= L / 2));
  return keep.length > 1 ? keep : c.slice();
}
/** The station's own point on its host. */
const stationOf = (h: { v: NetVessel; atStart: boolean }): V => (h.atStart ? h.v.pts[0]! : h.v.pts[h.v.pts.length - 1]!) as V;

/** The direction an end leaves its vein (`axis`, the vein's direction there) toward `toward`: at least CUSTOM_MIN_DEG off the axis, in the plane of the two. */
function leave(axis: V, toward: V): V {
  const d = norm(toward), along = dot(d, axis), perp = sub(d, mul(axis, along));
  if (len(perp) < 1e-6) return d;
  const p = norm(perp), ang = (Math.acos(Math.min(1, Math.abs(along))) * 180) / Math.PI;
  if (ang >= CUSTOM_MIN_DEG) return d;
  const k = Math.tan((CUSTOM_MIN_DEG * Math.PI) / 180);
  return norm(add(mul(axis, Math.sign(along) || 1), mul(p, k)));
}

/** Every drawn vessel as a thing to keep clear of: its course, radius and box. */
let obstacleMemo: Omit<Obstacle, 'end'>[] | null = null;
function obstacles(): Omit<Obstacle, 'end'>[] {
  return (obstacleMemo ??= drawn().map((v) => {
    const c = v.pts as V[], lo: V = [Infinity, Infinity, Infinity], hi: V = [-Infinity, -Infinity, -Infinity];
    for (const p of c) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k]!, p[k]!); hi[k] = Math.max(hi[k]!, p[k]!); }
    return { id: v.id, c, r: v.radius, lo, hi };
  }));
}

export interface CustomCourse { pts: V[]; hosts: readonly [string, string]; ends: readonly [V, V] }
const memo = new Map<string, CustomCourse | null>();

/** The body course of custom shunt `id` (tube radius `r`, scene units), flow order (portal end first), or null when a station has no drawn vein. */
export function customShuntCourse(id: string, r = 0.02): CustomCourse | null {
  const key = `${id}|${r.toFixed(4)}`;
  if (memo.has(key)) return memo.get(key)!;
  const out = lay(id, r);
  memo.set(key, out);
  return out;
}

function lay(id: string, r: number): CustomCourse | null {
  const c = CUSTOM_EDGES.find((q) => q[0] === id);
  if (!c) return null;
  const ha = customHost(c[1], stationName(c[1])), hb = customHost(c[2], stationName(c[2]));
  if (!ha || !hb || ha.v.id === hb.v.id) return null;
  const A = hostHalf(ha), B = hostHalf(hb);
  // 1. the two landings, each the point of its vein's near half nearest the other end (three rounds settle it: each moves less than a hair after the second)
  let a = nearestOn(A, stationOf(hb)), b = nearestOn(B, a.at);
  for (let i = 0; i < 3; i++) { a = nearestOn(A, b.at); b = nearestOn(B, a.at); }
  const pa = a.at, pb = b.at, gap = len(sub(pb, pa));
  // 2. one cubic between them, leaving and reaching each vein side-on; 3 and 4 below. When that course cannot be cleared of every other vessel with no corner tighter than BEND_R
  //    (the superior mesenteric vein's shunts up to the liver run between the portal trunk and the paraportal collateral beside it), it is laid again bowed out to one side, in front, then
  //    behind, a fifth and then a third of its span at most, and the first that clears is kept (else the clearest).
  const ta = leave(a.dir, sub(pb, pa)), tb = leave(b.dir, sub(pa, pb)), h = 0.4 * gap;
  const p1 = add(pa, mul(ta, h)), p2 = add(pb, mul(tb, h)), n = Math.max(12, Math.ceil(gap / STEP) + 1);
  const axis = norm(sub(pb, pa)), side0 = norm([-axis[1], axis[0], 0]), front = norm(sub([0, 0, 1], mul(axis, axis[2])));
  const bows: V[] = [[0, 0, 0]];
  for (const k of [0.2, 0.35]) for (const d of [front, mul(front, -1), side0, mul(side0, -1)]) bows.push(mul(d, k * gap));
  const atA = new Set(drawn().filter((v) => v.from === c[1] || v.to === c[1]).map((v) => v.id)), atB = new Set(drawn().filter((v) => v.from === c[2] || v.to === c[2]).map((v) => v.id));
  const zA = 3 * (ha.v.radius + r), zB = 3 * (hb.v.radius + r);
  const os = obstacles().map((o) => ({ ...o, end: atA.has(o.id) ? 0 : atB.has(o.id) ? 1 : -1 }));
  let best: { D: V[]; score: number } | null = null;
  for (const bow of bows) {
    const D = layOne(pa, p1, p2, pb, bow, n, r, zA, zB, os);
    const m = measure(D, r, zA, zB, os), score = Math.min(m.gap, 0) * 100 + Math.min(0, m.bend - BEND_R);
    if (!best || score > best.score) best = { D, score };
    if (score >= 0) break;
  }
  const D = best!.D;
  return { pts: D, hosts: [ha.v.id, hb.v.id], ends: [pa, pb] };
}

type Obstacle = { id: string; c: V[]; r: number; lo: V; hi: V; end: number };
/** One try at the course: the cubic from `pa` to `pb` (handles `p1`, `p2`) bowed out by `bow` at its middle, cleared and faired. */
function layOne(pa: V, p1: V, p2: V, pb: V, bow: V, n: number, r: number, zA: number, zB: number, os: Obstacle[]): V[] {
  let D: V[] = [];
  for (let i = 0; i <= 4 * n; i++) {
    const t = i / (4 * n), u = 1 - t;
    D.push(add(add(add(mul(pa, u * u * u), mul(p1, 3 * u * u * t)), add(mul(p2, 3 * u * t * t), mul(pb, t * t * t))), mul(bow, 4 * t * u)));
  }
  D = resample3(D, n);
  // 3. clear of every other drawn vessel away from its ends: the vessels at its two stations count only past three of the two radii from that end (it is entering them there)
  for (let round = 0; round < 200; round++) {
    const s = arcOf(D), L = s[s.length - 1]!;
    let worst = { gap: Infinity, i: -1, away: [0, 0, 0] as V };
    /** The vessels a point of the course comes within CLEAR of, each with how far and the way out. */
    const close = (i: number): { g: number; out: V }[] => {
      const p = D[i]!, hits: { g: number; out: V }[] = [];
      for (const o of os) {
        if ((o.end === 0 && s[i]! < 2 * zA) || (o.end === 1 && L - s[i]! < 2 * zB)) continue;
        const m = r + o.r + CLEAR;
        if (p[0] < o.lo[0] - m || p[0] > o.hi[0] + m || p[1] < o.lo[1] - m || p[1] > o.hi[1] + m || p[2] < o.lo[2] - m || p[2] > o.hi[2] + m) continue;
        const q = nearestOn(o.c, p), g = q.d - r - o.r;
        if (g < CLEAR) hits.push({ g, out: norm(sub(p, q.at)) });
      }
      return hits;
    };
    for (let i = 0; i < D.length; i++) {
      if (s[i]! < zA || L - s[i]! < zB) continue;
      const hits = close(i);
      if (!hits.length) continue;
      const g = Math.min(...hits.map((h) => h.g));
      if (g >= worst.gap) continue;
      // (the way out of all of them at once; between two vessels on either side it is not pushed from one into the other, it leaves square to both, toward the viewer)
      let away: V = [0, 0, 0];
      for (const h of hits) away = add(away, mul(h.out, CLEAR - h.g));
      const h0 = hits.find((h) => hits.some((k) => dot(h.out, k.out) < 0));
      if (h0) {
        const t = norm(sub(D[Math.min(D.length - 1, i + 1)]!, D[Math.max(0, i - 1)]!)), x = sub(h0.out, hits.find((h) => dot(h.out, h0.out) < 0)!.out);
        away = [t[1] * x[2] - t[2] * x[1], t[2] * x[0] - t[0] * x[2], t[0] * x[1] - t[1] * x[0]];
        if (away[2] < 0) away = mul(away, -1);
      }
      worst = { gap: g, i, away: norm(away) };
    }
    if (worst.gap >= CLEAR || worst.i < 0) break;
    const push = CLEAR + 0.001 - worst.gap, s0 = s[worst.i]!;
    D = D.map((p, i) => {
      const w = (1 - smooth(Math.abs(s[i]! - s0) / SPAN)) * smooth(s[i]! / zA) * smooth((L - s[i]!) / zB);
      return w > 0 ? add(p, mul(worst.away, push * w)) : p;
    });
    // (the push eases over SPAN either side, so the moved stretch stays round; step 4 fairs any corner left)
  }
  D[0] = pa; D[D.length - 1] = pb;
  // 4. no bend tighter than BEND_R of its own radii: a corner left by a push is relaxed round itself until it is, unless that would bring it into another vessel
  for (let round = 0; round < 80; round++) {
    const tight: number[] = [];
    for (let i = 2; i < D.length - 2; i++) if (bendR(D[i - 2]!, D[i]!, D[i + 2]!) < BEND_R * r) tight.push(i);
    if (!tight.length) break;
    const w = new Float64Array(D.length);
    for (const j of tight) for (let i = Math.max(1, j - 6); i <= Math.min(D.length - 2, j + 6); i++) w[i] = Math.max(w[i]!, 1 - Math.abs(i - j) / 7);
    const E = D.map((p, i) => (w[i]! > 0 ? add(mul(p, 1 - 0.5 * w[i]!), mul(add(D[i - 1]!, D[i + 1]!), 0.25 * w[i]!)) : p));
    const s = arcOf(E), L = s[s.length - 1]!;
    const hits = E.some((p, i) => w[i]! > 0 && s[i]! > zA && L - s[i]! > zB && os.some((o) => o.end === -1 && nearestOn(o.c, p).d - r - o.r < 0));
    if (hits) break;
    D = E;
  }
  return D;
}
/** How a course stands: its least wall-to-wall gap to any other vessel away from its ends (the vessels at its stations past twice their entry stretch), and its tightest bend in its own radii. */
export function measure(D: readonly V[], r: number, zA: number, zB: number, os: readonly Obstacle[]): { gap: number; bend: number } {
  const s = arcOf(D), L = s[s.length - 1]!;
  let gap = Infinity, bend = Infinity;
  for (let i = 0; i < D.length; i++) {
    if (i >= 2 && i < D.length - 2) bend = Math.min(bend, bendR(D[i - 2]!, D[i]!, D[i + 2]!) / r);
    if (s[i]! < zA || L - s[i]! < zB) continue;
    const p = D[i]!;
    for (const o of os) {
      if ((o.end === 0 && s[i]! < 2 * zA) || (o.end === 1 && L - s[i]! < 2 * zB)) continue;
      const m = r + o.r + CLEAR;
      if (p[0] < o.lo[0] - m || p[0] > o.hi[0] + m || p[1] < o.lo[1] - m || p[1] > o.hi[1] + m || p[2] < o.lo[2] - m || p[2] > o.hi[2] + m) continue;
      gap = Math.min(gap, nearestOn(o.c, p).d - r - o.r);
    }
  }
  return { gap, bend };
}

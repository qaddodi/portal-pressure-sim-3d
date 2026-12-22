// THE COURSES' GEOMETRY (geom.js denseCurve + relax: the mock's own): vectors, even sampling, relaxing, the bend floor and the cuts every stage of the placed network is made with.
// Pure functions of a course (points in scene units): each returns a new course and writes to none it is given.
export type V3 = [number, number, number];

/** The spacing of a course's points. */
export const STEP = 0.006;
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
// (not Math.hypot: V8 runs it about ten times slower, and it was a third of this network's load; the same to 1e-15)
export const len = (a: V3): number => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const smooth = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
export const rev = <T>(a: readonly T[]): T[] => a.slice().reverse();
/** A course's end point: its last (`end` 1) or its first. */
export const endOf = (D: readonly V3[], end: 0 | 1): V3 => (end ? D[D.length - 1]! : D[0]!);

/** The arc length at every point. */
export const arc = (D: readonly V3[]): number[] => {
  const s = [0];
  for (let i = 1; i < D.length; i++) s.push(s[i - 1]! + len(sub(D[i]!, D[i - 1]!)));
  return s;
};
export const lengthOf = (D: readonly V3[]): number => arc(D)[D.length - 1]!;
export const tangentAt = (D: readonly V3[], i: number): V3 => norm(sub(D[Math.min(D.length - 1, i + 3)]!, D[Math.max(0, i - 3)]!));

/** A dense smooth curve through the control points, evenly spaced. */
export function denseCurve(ctrl: readonly (readonly number[])[]): V3[] {
  const P = [ctrl[0]!, ...ctrl, ctrl[ctrl.length - 1]!], dense: V3[] = [];
  const gap = (a: readonly number[], b: readonly number[]): number => Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!);
  for (let i = 1; i < P.length - 2; i++) {
    const p0 = P[i - 1]!, p1 = P[i]!, p2 = P[i + 1]!, p3 = P[i + 2]!;
    const d1 = gap(p1, p2) || 1e-6, d0 = gap(p0, p1) || d1, d2 = gap(p2, p3) || d1;
    const m1 = [0, 1, 2].map((j) => ((p2[j]! - p0[j]!) / (d0 + d1)) * d1), m2 = [0, 1, 2].map((j) => ((p3[j]! - p1[j]!) / (d1 + d2)) * d1);
    const N = 30;
    for (let k = 0; k < N; k++) {
      const { h00, h10, h01, h11 } = basis(k / N);
      dense.push([0, 1, 2].map((j) => h00 * p1[j]! + h10 * m1[j]! + h01 * p2[j]! + h11 * m2[j]!) as V3);
    }
  }
  const last = ctrl[ctrl.length - 1]!;
  dense.push([last[0]!, last[1]!, last[2]!]);
  return resample(dense, STEP);
}
/** The cubic Hermite's four weights at `u`. */
function basis(u: number): { h00: number; h10: number; h01: number; h11: number } {
  const u2 = u * u, u3 = u2 * u;
  return { h00: 2 * u3 - 3 * u2 + 1, h10: u3 - 2 * u2 + u, h01: -2 * u3 + 3 * u2, h11: u3 - u2 };
}
/** The point at `u` of the cubic Hermite from A (heading tA) to B (heading tB), its headings `L` long. */
export function hermiteAt(u: number, A: V3, tA: V3, B: V3, tB: V3, L: number): V3 {
  const { h00, h10, h01, h11 } = basis(u);
  return [0, 1, 2].map((q) => h00 * A[q]! + h10 * tA[q]! * L + h01 * B[q]! + h11 * tB[q]! * L) as V3;
}
/** A cubic Hermite from A (heading tA) to B (heading tB), dense; `k` scales its headings. */
export function hermite(A: V3, tA: V3, B: V3, tB: V3, k = 1): V3[] {
  const L = len(sub(B, A)) * k, n = Math.max(12, Math.round((len(sub(B, A)) * 2) / STEP)), pts: V3[] = [];
  for (let i = 0; i <= n; i++) pts.push(hermiteAt(i / n, A, tA, B, tB, L));
  return resample(pts, STEP);
}

/** Even arc-length spacing near `step` (the ends kept). */
export function resample(p: readonly V3[], step: number): V3[] {
  const s = arc(p), L = s[s.length - 1]!, n = Math.max(2, Math.round(L / step)), out: V3[] = [];
  let j = 1;
  for (let i = 0; i <= n; i++) {
    const d = (L * i) / n;
    while (j < p.length - 1 && s[j]! < d) j++;
    out.push(between(p, s, j, d));
  }
  return out;
}
/** The point at arc length `d` on the step of `D` that ends at point `j` (held to that step). */
function between(D: readonly V3[], s: readonly number[], j: number, d: number): V3 {
  const u = (d - s[j - 1]!) / ((s[j]! - s[j - 1]!) || 1);
  return add(D[j - 1]!, mul(sub(D[j]!, D[j - 1]!), Math.min(1, Math.max(0, u))));
}
/** The point of course `D` at arc length `d` (`s`: its arc lengths, when the caller has them). */
export function pointAtS(D: readonly V3[], d: number, s: readonly number[] = arc(D)): V3 {
  let j = 1;
  while (j < D.length - 1 && s[j]! < d) j++;
  return between(D, s, j, d);
}
/** The first sample of `D` at or past arc length `d`. */
export const sampleAtS = (D: readonly V3[], d: number): V3 => D[Math.max(0, arc(D).findIndex((x) => x >= d))]!;
/** `D` cut at the shares `cuts` (by length): one course per stretch, each evenly spaced. */
export function cutAt(D: readonly V3[], cuts: readonly number[]): V3[][] {
  const s = arc(D), L = s[s.length - 1]!, bounds = [0, ...cuts, 1];
  return bounds.slice(1).map((to, i) => {
    const a = bounds[i]! * L, b = to * L, pts: V3[] = [pointAtS(D, a, s)];
    for (let j = 0; j < D.length; j++) if (s[j]! > a + 1e-9 && s[j]! < b - 1e-9) pts.push(D[j]!);
    pts.push(pointAtS(D, b, s));
    return resample(pts, STEP);
  });
}
/** Re-spaces the stretch of `D` between arc lengths `a` and `b` (widened to its points) to about STEP, keeping every point outside it. */
export function respace(D: V3[], a: number, b: number): V3[] {
  const s = arc(D), i0 = Math.max(0, s.findIndex((x) => x >= a) - 1);
  let i1 = s.findIndex((x) => x > b);
  i1 = i1 < 0 ? D.length - 1 : i1;
  if (i1 - i0 < 2) return D;
  return [...D.slice(0, i0), ...resample(D.slice(i0, i1 + 1), STEP), ...D.slice(i1 + 1)];
}

export function nearestIdx(D: readonly V3[], p: V3, lo = 0, hi = D.length - 1): { i: number; d: number } {
  let best = lo, bd = Infinity;
  for (let i = lo; i <= hi; i++) { const d = len(sub(D[i]!, p)); if (d < bd) { bd = d; best = i; } }
  return { i: best, d: bd };
}
/** The nearest point ON the polyline (between samples), with its arc length. */
export function nearestOn(D: readonly V3[], p: V3): { at: V3; s: number; d: number; i: number } {
  // (scalars, and the arc length summed on the way: it is asked for every point of a course at load)
  let sum = 0, bd = Infinity, bs = 0, bi = 0, at: V3 = D[0]!;
  for (let i = 1; i < D.length; i++) {
    const a = D[i - 1]!, b = D[i]!, x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l2 = x * x + y * y + z * z;
    const t = l2 ? Math.min(1, Math.max(0, ((p[0] - a[0]) * x + (p[1] - a[1]) * y + (p[2] - a[2]) * z) / l2)) : 0;
    const qx = a[0] + x * t, qy = a[1] + y * t, qz = a[2] + z * t, dx = p[0] - qx, dy = p[1] - qy, dz = p[2] - qz;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz), to = sum + Math.sqrt(l2);
    if (d < bd) { bd = d; bs = sum + t * (to - sum); bi = t < 0.5 ? i - 1 : i; at = [qx, qy, qz]; }
    sum = to;
  }
  return { at, s: bs, d: bd, i: bi };
}

/** Laplacian relax, `w(i)` the share each point takes (0 holds it); the two ends are always held. */
export function relax(D: V3[], iters: number, w: (i: number) => number = () => 1): V3[] {
  const n = D.length, W = D.map((_, i) => (i === 0 || i === n - 1 ? 0 : w(i)));
  // (two flat buffers swapped, not a new array a point each pass: this runs at load, 400 passes over a joined course)
  let A = new Float64Array(n * 3), B = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) A[i * 3 + j] = B[i * 3 + j] = D[i]![j]!;
  for (let it = 0; it < iters; it++) {
    for (let i = 1; i < n - 1; i++) {
      const k = W[i]!;
      if (k <= 0) continue;
      for (let j = i * 3; j < i * 3 + 3; j++) B[j] = A[j]! + k * (0.25 * A[j - 3]! - 0.5 * A[j]! + 0.25 * A[j + 3]!);
    }
    const t = A; A = B; B = t;
  }
  return iters ? D.map((_, i): V3 => [A[i * 3]!, A[i * 3 + 1]!, A[i * 3 + 2]!]) : D;
}

/** THE BEND FLOOR (Mohammad, 24 Nov: "all blood vessels run organically smoothly"): a course turns no more than this many degrees over any 0.01 of its length
 *  (tests/anatomy/smooth.ts measures 0.01 steps, bar 12), and its turning changes gradually. */
export const FAIR_TURN = 8.5;
/** The stretch round a bend, or outside a zone, over which the fairing eases to nothing. */
export const FAIR_SPAN = 0.05;
const ang = (a: V3, b: V3): number => {
  const l = len(a) * len(b);
  return l < 1e-12 ? 0 : (Math.acos(Math.max(-1, Math.min(1, dot(a, b) / l))) * 180) / Math.PI;
};
/** Where a course breaks the bend floor, the stretch round it is relaxed (and only there), its ends held, until it does not.
 *  `zone`: the stretch (arc length, [from, to]) the fairing may move; the rest, and the joins made there, keep their places and headings. */
export function fair(D: V3[], zone: readonly [number, number] = [-Infinity, Infinity]): V3[] {
  const k = Math.max(1, Math.round(0.01 / STEP));
  const zw = (sv: number): number => {
    if (sv < zone[0]) return 1 - smooth((zone[0] - sv) / FAIR_SPAN);
    return sv > zone[1] ? 1 - smooth((sv - zone[1]) / FAIR_SPAN) : 1;
  };
  for (let round = 0; round < 120; round++) {
    const s = arc(D), n = D.length, T = new Float64Array(n), bad: number[] = [], w = new Float64Array(n);
    for (let i = k; i < n - k; i++) T[i] = ang(sub(D[i]!, D[i - k]!), sub(D[i + k]!, D[i]!));
    for (let i = k; i < n - k; i++) if (zw(s[i]!) > 0 && (T[i]! > FAIR_TURN || (i > k && Math.abs(T[i]! - T[i - 1]!) * k > 5))) bad.push(i);
    if (!bad.length) break;
    for (const j of bad) for (let i = 0; i < n; i++) {
      const d = Math.abs(s[i]! - s[j]!);
      if (d < FAIR_SPAN) w[i] = Math.max(w[i]!, 1 - smooth(d / FAIR_SPAN));
    }
    D = relax(D, 6, (i) => w[i]! * zw(s[i]!));
  }
  return D;
}

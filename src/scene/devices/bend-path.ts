// THE ONE PATH BUILDER FOR EVERY CATHETER, TUBE, WIRE AND SCOPE (owner, 26 Nov 2026: the Blakemore tube turned into the stomach at the GE junction in an acute kink; "real catheters bend
// smoothly, they don't kink like that").
// Root cause: each device laid its own path from its anatomy waypoints (the tamponade tube from the 2D app's bend of 16 figure units, the catheters from a Gaussian over the route, the
// scope from a Gaussian over
// the 2D way) and none of them had to answer for how sharply it turned, so a corner in the anatomy became a corner in the tube. Here is the one rule: a device has a MINIMUM BEND RADIUS,
// and a path that is
// built for it is relaxed until no stretch of it turns more tightly than that. Every device path goes through `limitBend`; `tests/device-bends.test.ts` samples every device's path with
// `minBendRadius` and fails
// if any turns more tightly than its device's radius (`DEVICE_BEND_RADII`).
//
// The unit of a radius is the device's own shaft radius ("radii"): a stiff 18 Fr tamponade tube turns far more gently than a soft 5 Fr catheter, so each device states its own number. A
// bend is measured over a
// window of arc length (`h`) either side of a sample, as the angle between the two chords, so the noise of a few samples never reads as a kink and a kink never hides in the samples' spacing.

export type V3 = readonly [number, number, number];

/** The least radius (shaft radii) a device's centreline may bend with, by device. A device that has no entry may not build a path. */
export const DEVICE_BEND_RADII = {
  /** the IR catheters and their sheaths, wires and needles (HVPG, TIPS, DIPS, BRTO, BATO, PPG): a soft shaft in a vein, which the lumen's room can round only so far */
  catheter: 5,
  /** the endoscope's insertion tube (the oesophagus, the cardia and the stomach): its way was already round (about 9.5 radii at the tightest, the glue slide's turn under the fundus),
      and this holds it */
  scope: 9,
  /** the Sengstaken-Blakemore / Minnesota tube: stiff, turning from the oesophagus into the stomach over about one and a half of the oesophagus's widths, never an elbow (the scope's tube
      is the next stiffest). 30 radii, not 75: the wider turn ran the tube along the cardia's thin wall, where no round balloon on it fits inside the lumen (owner, 26 Nov 2026) */
  tamponade: 30,
} as const;
export type DeviceKind = keyof typeof DEVICE_BEND_RADII;

const sub = (a: V3, b: V3): [number, number, number] => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: ArrayLike<number>): number => Math.hypot(a[0]!, a[1]!, a[2]!);
const angle = (a: ArrayLike<number>, b: ArrayLike<number>): number => {
  const la = len(a), lb = len(b);
  if (la < 1e-12 || lb < 1e-12) return 0;
  return Math.acos(Math.min(1, Math.max(-1, (a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!) / (la * lb))));
};

/** The cumulative arc length at each sample. */
export function arcOf(pts: readonly V3[]): Float64Array {
  const c = new Float64Array(pts.length);
  for (let i = 1; i < pts.length; i++) c[i] = c[i - 1]! + len(sub(pts[i]!, pts[i - 1]!));
  return c;
}

/** The point at arc length `s` along a path whose samples are at arc lengths `cum` (clamped to its ends). */
export function pointAtArc(pts: readonly V3[], cum: ArrayLike<number>, s: number, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const n = pts.length, g = Math.min(cum[n - 1]!, Math.max(0, s));
  let i = 1, hi = n - 1;
  while (i < hi) { const m = (i + hi) >> 1; if (cum[m]! < g) i = m + 1; else hi = m; }
  return atSeg(pts, cum, i, g, out);
}
/** The point at arc length g (already clamped) on segment i (samples i-1 to i). */
function atSeg(pts: readonly V3[], cum: ArrayLike<number>, i: number, g: number, out: [number, number, number]): [number, number, number] {
  const s0 = cum[i - 1]!, s1 = cum[i]!, u = s1 > s0 ? (g - s0) / (s1 - s0) : 0, p = pts[i - 1]!, q = pts[i]!;
  out[0] = p[0] + (q[0] - p[0]) * u; out[1] = p[1] + (q[1] - p[1]) * u; out[2] = p[2] + (q[2] - p[2]) * u;
  return out;
}

type Win = { a: [number, number, number]; b: [number, number, number]; half: number };
/** Scratch points for a window's two ends (bendRadii, limitBend). */
const WA: [number, number, number] = [0, 0, 0], WB: [number, number, number] = [0, 0, 0];

/** The two ends of a sample's window: the points `h` of arc length behind and ahead of it on the path itself (not the nearest samples, so the window moves smoothly along the path
    whatever the samples' spacing); near an end the window is cut short on both sides alike. */
function windowOf(pts: readonly V3[], cum: Float64Array, i: number, h: number, oa?: [number, number, number], ob?: [number, number, number]): Win {
  const total = cum[pts.length - 1]!, hh = Math.min(h, cum[i]!, total - cum[i]!);
  return { a: pointAtArc(pts, cum, cum[i]! - hh, oa), b: pointAtArc(pts, cum, cum[i]! + hh, ob), half: hh };
}

/**
 * The radius of the path's bend at every sample over a window `h` of arc length (the path's own units): the angle between the chord that ends at the sample and the chord that starts
 * at it, each about `h` long, and
 * the radius of the circle that turns that far in that length. Infinity where the path is straight, and within half a window of an end, where there is no chord to read a bend from.
 */
export function bendRadii(pts: readonly V3[], h: number, cum: Float64Array = arcOf(pts)): Float64Array {
  const n = pts.length, out = new Float64Array(n).fill(Infinity), total = cum[n - 1]!;
  let ia = 1, ib = 1;
  // (the same arithmetic as windowOf, sub, len and angle, without a new array per sample: the live catheter path reads this every pass, route3d setLive)
  for (let i = 1; i < n - 1; i++) {
    const c = cum[i]!, half = Math.min(h, c, total - c);
    if (!(half >= 0.5 * h)) continue;
    // (each end's segment found by a pointer that only moves forward: both ends move forward with i, and the first sample at or past the end is the one pointAtArc's search finds)
    const ga = Math.min(total, Math.max(0, c - half)), gb = Math.min(total, Math.max(0, c + half));
    while (ia < n - 1 && cum[ia]! < ga) ia++;
    while (ib < n - 1 && cum[ib]! < gb) ib++;
    const a = atSeg(pts, cum, ia, ga, WA), b = atSeg(pts, cum, ib, gb, WB), p = pts[i]!;
    const ux = p[0] - a[0], uy = p[1] - a[1], uz = p[2] - a[2], vx = b[0] - p[0], vy = b[1] - p[1], vz = b[2] - p[2];
    const la = Math.hypot(ux, uy, uz), lb = Math.hypot(vx, vy, vz);
    const th = la < 1e-12 || lb < 1e-12 ? 0 : Math.acos(Math.min(1, Math.max(-1, (ux * vx + uy * vy + uz * vz) / (la * lb))));
    if (th > 1e-9) out[i] = (0.5 * (la + lb)) / th;
  }
  return out;
}

/** The window a bend is measured over for a path and a radius: a third of the radius, never under three samples (what `limitBend` uses, so a test measures a path as the builder did). */
export function bendWindow(pts: readonly V3[], minR: number): number {
  return Math.max(minR / 3, (3 * (arcOf(pts)[pts.length - 1] ?? 0)) / Math.max(1, pts.length - 1));
}

/** The tightest bend of the path over window `h`, and where (the sample), over the samples `from` to `to` (exclusive). Infinity for a straight path. */
export function minBendRadius(pts: readonly V3[], h: number, from = 0, to = pts.length): { radius: number; at: number } {
  const r = bendRadii(pts, h);
  let radius = Infinity, at = -1;
  for (let i = Math.max(0, from); i < Math.min(pts.length, to); i++) if (r[i]! < radius) { radius = r[i]!; at = i; }
  return { radius, at };
}

export interface BendLimit {
  /** the least radius the path may bend with, in the path's units */
  minR: number;
  /** how far a sample may move from where it was (the path's units): a number for all, or one per sample (the room the lumen leaves beyond the shaft). Default: unbounded. */
  room?: number | ArrayLike<number>;
  /** where each sample's room is measured from (default: where the sample began): the vessel's own centreline, when the path has already been rounded off it once */
  anchor?: readonly V3[];
  /** a move the path must not make (it would leave the lumen, the wall): called with the sample and where it would go; a move that is not allowed is shortened until it is, or dropped */
  allow?: (i: number, p: V3) => boolean;
  /** the first and last samples stay where they are (default true: the entry and the tip's goal are the anatomy's) */
  pinEnds?: boolean;
  /** the window the bend is measured over (default `bendWindow`: a third of the radius, but never under three samples) */
  window?: number;
  /** the most passes (default 3000) */
  passes?: number;
  /** how near the limit is near enough: 0.97 of it (default) */
  tolerance?: number;
  /** SETTLED (the path's units): the passes stop once no sample moved farther than this in a pass (default 0: they go on until a pass moves nothing at all). See route3d's live path. */
  settle?: number;
  /** limitBendSteps: the passes in one step (default: the whole relaxation is one step) */
  yieldEvery?: number;
  /** limitBendSteps: a step also ends once it has run this many milliseconds (checked between passes): a pass costs what its route's length and lumen lookups make it, from a fraction of a millisecond to several, so a count of passes cannot hold a step to a time */
  yieldMs?: number;
}

/** Passes `limitBend` has made (tests count the work a path takes). */
export const bendPasses = { n: 0 };

/**
 * Relaxes a path until no stretch of it bends tighter than `minR`: every sample whose bend (over the window) is too tight moves toward the middle of its window's two ends, by no more
 * than its room and only where
 * `allow` says it may, and the passes go on until none is too tight (or a pass moves nothing: the room is spent, and what is left is the least the room can give). Returns a new path
 * of the same samples (an index
 * still names the same place along it, so a caller that tracks lengths by index keeps its lengths); the input is not changed.
 */
export function limitBend(pts: readonly V3[], o: BendLimit): V3[] {
  const g = limitBendSteps(pts, o);
  for (;;) { const s = g.next(); if (s.done) return s.value; }
}
/** limitBend a step at a time: a step ends every `o.yieldEvery` passes (none when it is not given), so the quiet background can lay a long relaxation ahead. The same path. */
export function* limitBendSteps(pts: readonly V3[], o: BendLimit): Generator<void, V3[], void> {
  const n = pts.length;
  const P = pts.map((p) => [p[0], p[1], p[2]] as [number, number, number]);
  if (n < 3) return P;
  const pin = o.pinEnds !== false, tol = o.tolerance ?? 0.97, passes = o.passes ?? 3000, settleAt = o.settle ?? 0;
  const h = o.window ?? bendWindow(pts, o.minR);
  const room = (i: number): number => (o.room == null ? Infinity : typeof o.room === 'number' ? o.room : o.room[i] ?? Infinity);
  const lo = pin ? 1 : 0, hi = pin ? n - 1 : n;
  let stepAt = o.yieldMs ? performance.now() : 0;
  for (let pass = 0; pass < passes; pass++) {
    if (pass > 0 && ((o.yieldEvery && pass % o.yieldEvery === 0) || (o.yieldMs && performance.now() - stepAt >= o.yieldMs))) { yield; if (o.yieldMs) stepAt = performance.now(); }
    bendPasses.n++;
    const cum = arcOf(P), r = bendRadii(P, h, cum);
    let worst = Infinity;
    for (let i = lo; i < hi; i++) worst = Math.min(worst, r[i]!);
    if (worst >= o.minR * tol) break;
    const next: [number, number, number][] = P.map((p) => [p[0], p[1], p[2]]);
    let moved = 0, most = 0;
    // How much each sample is asked to move: the tighter its own bend, the more (half the way when it is a fraction too tight, all the way at an elbow), and the ask falls off smoothly with
    // the arc length from a
    // sample that is too tight (a Gaussian a window wide), so the stretch that moves has no end where the path begins to turn: the corner would only be handed on to where the move stops.
    const ask = new Float64Array(n);
    for (let i = lo; i < hi; i++) if (r[i]! < o.minR * tol) ask[i] = Math.min(1, 0.5 + 0.5 * (1 - r[i]! / o.minR));
    // (each sample's weight is the most any asking sample within 2.5 windows gives it; read from the asking samples outward, the same terms and the same greatest, without visiting
    // every pair that has no ask)
    const weight = new Float64Array(n);
    for (let j = 0; j < n; j++) {
      if (!ask[j]) continue;
      for (let i = j; i >= 0 && cum[j]! - cum[i]! <= 2.5 * h; i--) weight[i] = Math.max(weight[i]!, ask[j]! * Math.exp(-((cum[j]! - cum[i]!) ** 2) / (2 * h * h)));
      for (let i = j + 1; i < n && cum[i]! - cum[j]! <= 2.5 * h; i++) weight[i] = Math.max(weight[i]!, ask[j]! * Math.exp(-((cum[i]! - cum[j]!) ** 2) / (2 * h * h)));
    }
    for (let i = 1; i < n - 1; i++) {
      // (never more than half the way to the middle of the window: a move of the whole way, made by every sample at once, overshoots and the path rings)
      const f = 0.5 * weight[i]!;
      if (i < lo || i >= hi || f < 1e-4) continue;
      const { a, b } = windowOf(P, cum, i, h, WA, WB), goal: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      let d: [number, number, number] = [(goal[0] - P[i]![0]) * f, (goal[1] - P[i]![1]) * f, (goal[2] - P[i]![2]) * f];
      // (and never further from where the sample began than its room)
      const o0 = o.anchor?.[i] ?? pts[i]!, rm = room(i);
      // (ok: the last move tried passed both checks, so the check after the loop, the same move, need not ask `allow` again: it is the costly one, a lumen lookup)
      let ok = false;
      for (let k = 0; k < 8; k++) {
        const q: [number, number, number] = [P[i]![0] + d[0], P[i]![1] + d[1], P[i]![2] + d[2]];
        const off = len(sub(q, o0));
        if (off > rm) { const g = Math.max(0, (rm - len(sub(P[i]!, o0))) / Math.max(len(d), 1e-12)); d = [d[0] * g, d[1] * g, d[2] * g]; continue; }
        if (o.allow && !o.allow(i, q)) { d = [d[0] * 0.6, d[1] * 0.6, d[2] * 0.6]; continue; }
        ok = true;
        break;
      }
      const q: V3 = [P[i]![0] + d[0], P[i]![1] + d[1], P[i]![2] + d[2]];
      if ((!ok && (len(sub(q, o0)) > rm + 1e-12 || (o.allow && !o.allow(i, q)))) || len(d) < 1e-14) continue;
      const m = len(d);
      next[i] = [q[0], q[1], q[2]]; moved += m; if (m > most) most = m;
    }
    if (moved < 1e-13) break;
    for (let i = 0; i < n; i++) P[i] = next[i]!;
    if (most < settleAt) break;
  }
  return P;
}


/**
 * A sparse path of corners rounded exactly: each interior waypoint is replaced by a circular arc of radius `radius` tangent to both its legs (the arc's tangent length is radius *
 * tan(turn / 2), cut down only where
 * a leg is too short to hold it, which rounds that corner less: the caller checks `minBendRadius` when it matters). Sampled about every `step`. The same rule as `limitBend` for a path
 * laid from a few waypoints rather
 * than from many samples: a straight leg stays straight, a corner is one arc, and a path through the arc's tangent point passes it with the leg's own direction.
 */
export function filletPath(corners: readonly V3[], radius: number, step: number): V3[] {
  const out: V3[] = [];
  const push = (p: V3): void => { out.push([p[0], p[1], p[2]]); };
  push(corners[0]!);
  for (let i = 1; i < corners.length - 1; i++) {
    const a = corners[i - 1]!, b = corners[i]!, c = corners[i + 1]!, u = sub(b, a), v = sub(c, b), lu = len(u), lv = len(v);
    const turn = angle(u, v);
    if (turn < 1e-6 || lu < 1e-12 || lv < 1e-12) { push(b); continue; }
    const t = Math.min(radius * Math.tan(turn / 2), 0.5 * lu, 0.5 * lv), r = t / Math.tan(turn / 2);
    const p0: V3 = [b[0] - (u[0] / lu) * t, b[1] - (u[1] / lu) * t, b[2] - (u[2] / lu) * t], p1: V3 = [b[0] + (v[0] / lv) * t, b[1] + (v[1] / lv) * t, b[2] + (v[2] / lv) * t];
    // (the straight run in to the arc, sampled)
    const prev = out[out.length - 1]!, runIn = len(sub(p0, prev)), nIn = Math.max(1, Math.ceil(runIn / step));
    for (let k = 1; k <= nIn; k++) push([prev[0] + ((p0[0] - prev[0]) * k) / nIn, prev[1] + ((p0[1] - prev[1]) * k) / nIn, prev[2] + ((p0[2] - prev[2]) * k) / nIn]);
    // the arc: from direction u to direction v about the axis u x v, a circle of radius r whose centre lies toward the corner's inside
    const eu: V3 = [u[0] / lu, u[1] / lu, u[2] / lu], ev: V3 = [v[0] / lv, v[1] / lv, v[2] / lv];
    const nn = Math.max(2, Math.ceil((r * turn) / step));
    for (let k = 1; k < nn; k++) {
      const ph = (turn * k) / nn;
      // the position on the arc: p0 + r * (sin(ph) * eu + (1 - cos(ph)) * w), w the unit sideways step toward v's side
      const wx = ev[0] - eu[0] * Math.cos(turn), wy = ev[1] - eu[1] * Math.cos(turn), wz = ev[2] - eu[2] * Math.cos(turn), wl = Math.hypot(wx, wy, wz) || 1;
      const sn = Math.sin(ph), cs = 1 - Math.cos(ph);
      push([p0[0] + r * (sn * eu[0] + cs * (wx / wl)), p0[1] + r * (sn * eu[1] + cs * (wy / wl)), p0[2] + r * (sn * eu[2] + cs * (wz / wl))]);
    }
    push(p1);
  }
  const last = corners[corners.length - 1]!, from = out[out.length - 1]!, run = len(sub(last, from)), n = Math.max(1, Math.ceil(run / step));
  for (let k = 1; k <= n; k++) push([from[0] + ((last[0] - from[0]) * k) / n, from[1] + ((last[1] - from[1]) * k) / n, from[2] + ((last[2] - from[2]) * k) / n]);
  return out;
}

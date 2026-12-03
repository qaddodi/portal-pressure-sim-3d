// The nearest segment of a polyline to a point, found exactly as the plain scan finds it (the FIRST segment, in order, at the least distance; the same arithmetic per segment), without
// looking at most of the segments. The polyline is cut into runs of RUN segments, each held in a ball; a run whose ball is farther than a distance already reached cannot hold the nearest,
// so it is passed over. Root cause of a 46 ms slide step on the iPhone (?perf at 7ea7faee, Carvedilol: the first HVPG close-up laid its catheter route, and every sample of the
// route's rounding asked each of its vessels' centrelines, hundreds of segments each, for the nearest point: 57 ms of the step in node, 34 ms of it in that scan).

/** Segments in a run. */
const RUN = 16;
type P3 = readonly [number, number, number];
/** A polyline's runs: centre and radius of each run's ball (x, y, z, r). */
export interface SegRuns { pts: readonly P3[]; balls: Float64Array; runs: number }

export function segRuns(pts: readonly P3[]): SegRuns {
  const segs = Math.max(0, pts.length - 1), runs = Math.ceil(segs / RUN), balls = new Float64Array(runs * 4);
  for (let k = 0; k < runs; k++) {
    const i0 = k * RUN, i1 = Math.min(pts.length - 1, (k + 1) * RUN);   // (points i0..i1: the run's segments are i0+1..i1)
    let x = 0, y = 0, z = 0;
    for (let i = i0; i <= i1; i++) { x += pts[i]![0]; y += pts[i]![1]; z += pts[i]![2]; }
    const m = i1 - i0 + 1; x /= m; y /= m; z /= m;
    let r = 0;
    for (let i = i0; i <= i1; i++) r = Math.max(r, Math.hypot(pts[i]![0] - x, pts[i]![1] - y, pts[i]![2] - z));
    balls[k * 4] = x; balls[k * 4 + 1] = y; balls[k * 4 + 2] = z; balls[k * 4 + 3] = r;
  }
  return { pts, balls, runs };
}

/** The result of `nearestSeg`: the segment (its end index i, from pts[i-1] to pts[i]), the share along it, the distance and the point. */
export interface SegHit { i: number; u: number; dist: number; x: number; y: number; z: number }

/** Scans segments i0+1..i1 as the plain loop does, keeping the first at the least distance below `best.dist`. The squared distance is read first and the segment is passed over when it is
    plainly farther than the best (by more than any rounding between Math.hypot and the square: SLACK), so Math.hypot, the plain loop's own distance, runs only where it could win. */
function scan(pts: readonly P3[], i0: number, i1: number, x: number, y: number, z: number, best: SegHit): void {
  let cut = best.dist * best.dist * SLACK;
  for (let i = Math.max(1, i0 + 1); i <= i1; i++) {
    const a = pts[i - 1]!, b = pts[i]!, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz;
    const u = l2 > 0 ? Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l2)) : 0;
    const cx = a[0] + dx * u, cy = a[1] + dy * u, cz = a[2] + dz * u, ex = x - cx, ey = y - cy, ez = z - cz;
    if (ex * ex + ey * ey + ez * ez > cut) continue;
    const d = Math.hypot(ex, ey, ez);
    if (d < best.dist) { best.i = i; best.u = u; best.dist = d; best.x = cx; best.y = cy; best.z = cz; cut = d * d * SLACK; }
  }
}
/** How much farther (squared) a candidate must be before it is passed over unread: far above the rounding of a square against Math.hypot (a few parts in 1e16). */
const SLACK = 1 + 1e-9;
/** Each run's lower bound for the point being asked (kept between the two passes, so each ball is measured once). */
let lbs = new Float64Array(64);

/** The nearest segment to (x, y, z): the same answer as scanning every segment in order with `<`; null for a polyline of fewer than two points. */
export function nearestSeg(s: SegRuns, x: number, y: number, z: number): SegHit | null {
  const { pts, balls, runs } = s;
  if (pts.length < 2) return null;
  // (a distance the answer cannot exceed: the nearest point of the run whose ball is nearest)
  if (lbs.length < runs) lbs = new Float64Array(2 * runs);
  let k0 = 0, lb0 = Infinity;
  for (let k = 0; k < runs; k++) {
    const lb = Math.hypot(x - balls[k * 4]!, y - balls[k * 4 + 1]!, z - balls[k * 4 + 2]!) - balls[k * 4 + 3]!;
    lbs[k] = lb;
    if (lb < lb0) { lb0 = lb; k0 = k; }
  }
  const probe: SegHit = { i: 0, u: 0, dist: Infinity, x: 0, y: 0, z: 0 };
  scan(pts, k0 * RUN, Math.min(pts.length - 1, (k0 + 1) * RUN), x, y, z, probe);
  // (then every run that could hold a point as near, IN ORDER, with the plain loop's own rule, so a tie goes to the first segment as before; the slack covers rounding in the ball's bound)
  const bound = probe.dist + 1e-9 * (1 + probe.dist);
  const best: SegHit = { i: 0, u: 0, dist: Infinity, x: 0, y: 0, z: 0 };
  for (let k = 0; k < runs; k++) {
    if (lbs[k]! > bound) continue;
    scan(pts, k * RUN, Math.min(pts.length - 1, (k + 1) * RUN), x, y, z, best);
  }
  return best;
}

/** A distance the nearest segment cannot be nearer than: the nearest of the runs' balls (the same bound nearestSeg passes runs over by), less a rounding slack. */
export function nearBound(s: SegRuns, x: number, y: number, z: number): number {
  const { balls, runs } = s;
  let lb = Infinity;
  for (let k = 0; k < runs; k++) lb = Math.min(lb, Math.hypot(x - balls[k * 4]!, y - balls[k * 4 + 1]!, z - balls[k * 4 + 2]!) - balls[k * 4 + 3]!);
  return lb - 1e-9 * (1 + Math.abs(lb));
}

// The rings the body draws of a tube. A tube is built with the rings the Circuit's corners ask (circuit/course.ts slicesFor), many times what its short
// course in the body needs: 1,656 rings for the rectal collaterals against 300. The body draws its own share of them; the map, and the change to it, all.
import { MAX_RING_TURN_DEG, ringsForBends, type TubeRun } from './tubes.ts';
import { REST, bodyTubularOf, coursesOf } from './shape.ts';
import type { NetVessel } from './network.ts';

/** Rings the body draws for each its own rule counts: room for a coil and for a close look. */
const BODY_ROOM = 2;

/** The rings each tube of a vessel is drawn with in the body; a divided vein's dense stretch keeps its own count. */
export function bodyRingsOf(v: NetVessel): number[] {
  const rest = coursesOf(v, REST);
  return bodyTubularOf(v, 0).map((n, i) => {
    const c = rest[i]!;
    return c.dense ? Infinity : Math.ceil(BODY_ROOM * ringsForBends(c.pts, c.radius, n, MAX_RING_TURN_DEG));
  });
}

/** The triangles of `index` with each run's tube drawn on `rings[i]` of its rings (its two ends always), its caps whole; null where that saves nothing. */
export function thinnedIndex(index: ArrayLike<number>, runs: readonly TubeRun[], rings: readonly number[]): number[] | null {
  if (!runs.some((r, i) => rings[i]! < r.tubular)) return null;
  const out: number[] = [];
  let at = 0;
  runs.forEach((r, i) => {
    const per = r.radial + 1, n = r.tubular, m = Math.min(n, rings[i]!), ring = (k: number): number => r.tubeStart + Math.round((k * n) / m) * per;
    for (let k = 1; k <= m; k++) for (let j = 1; j <= r.radial; j++) {
      const p = ring(k - 1), q = ring(k);
      out.push(p + j - 1, q + j - 1, p + j, q + j - 1, q + j, p + j);
    }
    at += n * r.radial * 6;
    for (const end = r.capStart + 2 * r.capCount; at < index.length && index[at]! < end; at++) out.push(index[at]!);
  });
  return out;
}

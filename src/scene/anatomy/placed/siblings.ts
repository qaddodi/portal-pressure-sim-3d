// ENDS THAT OPEN SIDE BY SIDE at one node: which they are, and the bow that sets each off the node's own end.
import { STEP, add, arc, dot, endOf, fair, mul, nearestOn, norm, resample, sub, tangentAt, type V3 } from './curve.ts';
import type { Land, Stop } from './landings.ts';
import type { Courses, End } from './wholes.ts';

/** An end within this of its node's own end (degrees) runs beside it. */
const PARALLEL_DEG = 30;
/** How far off its sibling an end beside it leaves (degrees), the share of the course from that end the bow spans, and the bow's steps and most (shares of the course's length). */
const SIBLING_DEG = 60, BOW_SPAN = 0.7, BOW_STEP = 0.05, BOW_MAX = 4;

/** An end that opens beside its node's own end. */
export interface Sibling { o: Land; owner: Land }

/** The heading a course leaves its end by. */
function endDir(C: Courses, id: string, end: End): V3 {
  const D = C[id]!, k = Math.min(D.length - 1, 6);
  return norm(end ? sub(D[D.length - 1 - k]!, D[D.length - 1]!) : sub(D[k]!, D[0]!));
}
const angleDeg = (a: V3, b: V3): number => (Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) * 180) / Math.PI;

/** Marks the ends that run beside their stop's own end (the spontaneous and the distal splenorenal shunts). Such an end opens at its own node as an arm of the same skin; sent on to the next node or
 *  the wall past it, its mouth went 0.24 to 0.54 from where the placement draws it (C6, 25 Nov; tests/landing-frozen.test.ts, tests/overlaps.test.ts). */
export function runBeside(C: Courses, stops: readonly Stop[], siblings: Sibling[], beside: Set<string>): void {
  for (const x of stops) for (const o of x.others) {
    if (!x.land || angleDeg(endDir(C, o.id, o.end), endDir(C, x.land.id, x.land.end)) >= PARALLEL_DEG) continue;
    x.beside.push(o);
    siblings.push({ o, owner: x.land });
    beside.add(`${o.id}|${x.land.id}`).add(`${x.land.id}|${o.id}`);
  }
}

/** SIBLINGS APART (Mohammad, 25 Nov: every end opens where the placement draws it, smoothly): two tracts that leave one mouth on one line overlap, and no skin can take both, so each end beside
 *  its sibling bows off it. The mouths stay where they are, and a course's two ends are judged apart. */
export function bowSiblings(C: Courses, siblings: readonly Sibling[]): void {
  const bows = new Map<string, { end: End; N: V3; sib: V3 }[]>();
  for (const { o, owner } of siblings) {
    const own = endDir(C, o.id, o.end), sib = endDir(C, owner.id, owner.end);
    if (angleDeg(own, sib) >= SIBLING_DEG) continue;
    // (pushed along the normal of the plane of the host's axis and the sibling's heading, on the side the end already leans to)
    const H = C[o.w]!, ax = tangentAt(H, nearestOn(H, endOf(C[o.id]!, o.end)).i);
    let N = norm([ax[1] * sib[2] - ax[2] * sib[1], ax[2] * sib[0] - ax[0] * sib[2], ax[0] * sib[1] - ax[1] * sib[0]]);
    if (dot(N, own) < 0) N = mul(N, -1);
    bows.set(o.id, [...(bows.get(o.id) ?? []), { end: o.end, N, sib }]);
  }
  // (nothing at the mouth, the heading turned there, and nothing, with no turn, from BOW_SPAN on: over the whole course it bowed too far and left a thin ridge in SVD's crotch)
  const b = (u: number): number => (u < BOW_SPAN ? u * (1 - u / BOW_SPAN) * (1 - u / BOW_SPAN) : 0);
  for (const [id, es] of bows) {
    const D = C[id]!, sD = arc(D), L = sD[sD.length - 1]!, A = es.map(() => 0);
    const bowed = (): V3[] => D.map((p, i) => es.reduce((q, e, k) => add(q, mul(e.N, A[k]! * L * b(e.end ? 1 - sD[i]! / L : sD[i]! / L))), p));
    es.forEach((e, k) => {
      while (A[k]! < BOW_MAX) {
        A[k] = A[k]! + BOW_STEP;
        C[id] = bowed();
        if (angleDeg(endDir(C, id, e.end), e.sib) >= SIBLING_DEG) break;
      }
    });
    C[id] = resample(fair(bowed()), STEP);
  }
}

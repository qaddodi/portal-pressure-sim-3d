// STAGE 4, THE TRACTS: the sewn shunts' ends turned off their hosts, every stent's and shunt's tract cleared of what lies between its ends, and the routed courses laid over, last.
import { DRAWN_COURSES } from '../drawn-courses.ts';
import { SEWN_COURSES } from '../sewn-courses.generated.ts';
import {
  FAIR_SPAN, STEP, add, arc, dot, endOf, fair, hermiteAt, len, mul, nearestOn, norm, resample, respace, rev, smooth, sub, tangentAt, type V3,
} from './curve.ts';
import type { Drawn } from './pieces.ts';
import { SEWN_ENDS, atNode, edgeById, rOf, wholeOf, type Courses, type End } from './wholes.ts';

/** The stents and surgical shunts: tracts laid between two ends. */
const TRACTS = ['TIPS', 'DIPS', 'S_PC', 'S_MC', 'S_DSR', 'REX'] as const;
/** The least a tract keeps from any other drawn vessel, wall to wall, away from its own ends (scene units), and the stretch along it over which a push away eases out. */
const TRACT_CLEAR = 0.009, TRACT_SPAN = 0.1;
/** The least angle a sewn end leaves its host's through axis at (degrees), measured over its first SEWN_HEAD_R radii; an end that leaves nearer is turned out. */
export const SEWN_MIN = 45, SEWN_HEAD_R = 3;
/** The angle such an end is turned out to at its mouth, and how far along (scene units) it is back on its own course (so its first stretch is left between SEWN_MIN and this). */
const SEWN_TURN = 80, SEWN_SPAN = 0.35;

/** A SEWN END LEAVES ITS HOST (Mohammad, 26 Nov: "mesorex shunt is completely broken"): a surgical shunt's end is sewn onto its host's side, so one that leaves nearer than SEWN_MIN to the host's
 *  through axis reads as a second tube along the vein. It turns out at its mouth, which stays, and eases back onto its own course. */
export function turnSewnEnds(C: Courses, edge: Drawn['edge']): void {
  for (const id of SEWN_ENDS) for (const end of [0, 1] as const) {
    const D = end ? rev(edge[id]!) : edge[id]!.slice(), host = sewnHost(C, edge, id, end, D[0]!), F = host && turnOut(D, host, rOf(id));
    if (F) edge[id] = end ? rev(F) : F;
  }
}
/** The drawn vessel whose wall the mouth `P0` is on, at its node or on its side. Its whole course is its THROUGH axis, so a mouth at a run-on node is judged against the vein going on. */
function sewnHost(C: Courses, edge: Drawn['edge'], id: string, end: End, P0: V3): V3[] | undefined {
  const e = edgeById.get(id)!;
  let host: { D: V3[]; d: number } | null = null;
  for (const c of atNode(end ? e.to : e.from, id)) {
    const k = edgeById.get(c.piece)?.kind;
    if (k === 'collateral' || k === 'shunt' || k === 'liver') continue;
    const D = C[c.whole] ?? edge[c.piece];
    if (!D) continue;
    const { d } = nearestOn(D, P0);
    if (d < 1.5 * rOf(c.whole) && (!host || d < host.d)) host = { D, d };
  }
  return host?.D;
}
/** `D` (its mouth first, radius `r`) turned out of `host`'s axis, or undefined when it already leaves at SEWN_MIN or more. */
function turnOut(D: V3[], host: readonly V3[], r: number): V3[] | undefined {
  const P0 = D[0]!, tp = tangentAt(host, nearestOn(host, P0).i), s = arc(D);
  const at = (d: number): number => Math.max(1, s.findIndex((x) => x >= d));
  const h0 = norm(sub(D[at(SEWN_HEAD_R * r)]!, P0)), c0 = dot(h0, tp);
  if (Math.acos(Math.min(1, Math.abs(c0))) * 180 / Math.PI >= SEWN_MIN) return undefined;
  // (the turn's direction: its heading on the screen, square to the host's axis. Turned toward the viewer, the bypass still lay over the vein from the front, wall on wall)
  const f: V3 = [h0[0], h0[1], 0], n0 = sub(f, mul(tp, dot(f, tp)));
  if (len(n0) < 1e-6) return undefined;
  const n = norm(n0), a = (SEWN_TURN * Math.PI) / 180, t0 = norm(add(mul(tp, Math.sign(c0) * Math.cos(a)), mul(n, Math.sin(a))));
  const k = at(SEWN_SPAN), Pk = D[k]!, tk = tangentAt(D, k), L = len(sub(Pk, P0)), m = Math.max(8, Math.round(L / STEP)), lead: V3[] = [];
  for (let i = 0; i < m; i++) lead.push(hermiteAt(i / m, P0, t0, Pk, tk, L));
  // (only the new lead is spaced afresh: the rest keeps its own points, so the far mouth's weld is laid on the very samples it was before)
  return fair([...resample([...lead, Pk], STEP).slice(0, -1), ...D.slice(k)], [SEWN_SPAN, SEWN_SPAN + FAIR_SPAN]);
}

/** A vessel a tract must clear: its course, its radius, and which of the tract's two ends it meets it at (-1: neither). */
interface Obstacle { c: V3[]; r: number; end: number }
/** A tract's radius and its reach at each end (arc length): `inner`, inside its hosts' lumens, and `enter`, where it is entering them. */
interface Tract { r: number; inner: readonly [number, number]; enter: readonly [number, number] }

/** THE TRACTS CROSS NOTHING (Mohammad, 24 Nov): where a tract comes within TRACT_CLEAR of another drawn vessel away from its own two ends (the TIPS ran through the right hepatic artery), the
 *  stretch round there moves straight away from it until it clears, then is faired. `beside`: the pairs that converge on one mouth, which is no crossing. */
export function clearTracts(drawn: Drawn, beside: ReadonlySet<string>): void {
  for (const id of TRACTS) {
    const { tract, obstacles } = surroundings(drawn, beside, id);
    drawn.edge[id] = clearOf(drawn.edge[id]!, tract, obstacles);
  }
}
const drawnRadius = (id: string): number => rOf(wholeOf(id) ?? (DRAWN_COURSES[id] ? id : '')) || 0.005;
/** The tract `id` and every vessel drawn round it. The vessels it opens into, those that meet them at its two nodes, and their draw-only branches, count only away from its ends: within three
 *  of the two radii of an end the tract is entering them. */
function surroundings({ edge, split, caudate, caudateR }: Drawn, beside: ReadonlySet<string>, id: string): { tract: Tract; obstacles: Obstacle[] } {
  const r = rOf(id), e = edgeById.get(id)!;
  const at = (node: string): Set<string> => new Set(atNode(node, id).map((c) => c.piece));
  const near0 = at(e.from), near1 = at(e.to), hostR = (n: Set<string>): number => Math.max(0, ...[...n].map(drawnRadius));
  const endOfPiece = (o: string): number => (near0.has(o) ? 0 : near1.has(o) ? 1 : -1);
  const others = Object.entries(edge).filter(([o]) => o !== id && edgeById.get(o)?.kind !== 'liver' && !beside.has(`${id}|${o}`));
  const obstacles = [
    ...others.map(([o, c]) => ({ c, r: drawnRadius(o), end: endOfPiece(o) })),
    ...Object.entries(split).map(([h, sp]) => ({ c: sp.side, r: 0.6 * drawnRadius(h), end: endOfPiece(h) })),
    ...caudate.map((c, i) => ({ c, r: caudateR[i] ?? 0.009, end: -1 })),
  ];
  const inner = [hostR(near0) + r, hostR(near1) + r] as const;
  return { tract: { r, inner, enter: [3 * inner[0], 3 * inner[1]] }, obstacles };
}
/** Course `D` pushed off its worst crossing, round after round, until it clears every obstacle. */
function clearOf(D: V3[], tract: Tract, obstacles: readonly Obstacle[]): V3[] {
  const { inner } = tract;
  for (let round = 0; round < 60; round++) {
    const s = arc(D), L = s[s.length - 1]!, worst = worstGap(D, s, tract, obstacles);
    if (worst.gap >= TRACT_CLEAR) break;
    const push = TRACT_CLEAR + 0.001 - worst.gap, s0 = s[worst.i]!;
    D = D.map((p, i) => {
      const w = (1 - smooth(Math.abs(s[i]! - s0) / TRACT_SPAN)) * smooth(s[i]! / inner[0]) * smooth((L - s[i]!) / inner[1]);
      return w > 0 ? add(p, mul(worst.away, push * w)) : p;
    });
    // (faired and re-spaced only round the stretch it moved: the rest keeps its points, so a change at one end of a tract never re-lays the weld at its other)
    const zone = [s0 - TRACT_SPAN - FAIR_SPAN, s0 + TRACT_SPAN + FAIR_SPAN] as const;
    D = respace(fair(D, zone), zone[0] - FAIR_SPAN, zone[1] + FAIR_SPAN);
  }
  return D;
}
/** Where `D` comes nearest an obstacle, wall to wall: the gap, the point, and the way out. */
function worstGap(D: readonly V3[], s: readonly number[], { r, inner, enter }: Tract, obstacles: readonly Obstacle[]): { gap: number; i: number; away: V3 } {
  const L = s[s.length - 1]!;
  let worst: { gap: number; i: number; away: V3 } = { gap: Infinity, i: -1, away: [0, 0, 0] };
  for (let i = 0; i < D.length; i++) {
    if (s[i]! < inner[0] || L - s[i]! < inner[1]) continue;
    for (const o of obstacles) {
      if ((o.end === 0 && s[i]! < enter[0]) || (o.end === 1 && L - s[i]! < enter[1])) continue;
      const h = nearestOn(o.c, D[i]!), gap = h.d - r - o.r;
      if (gap < worst.gap) worst = { gap, i, away: norm(sub(D[i]!, h.at)) };
    }
  }
  return worst;
}

/** THE MESO-REX AND THE DSRS RE-LAID (Mohammad, 11 Dec: card 4 = A, "Do it"; "Shorter stump, smooth run-on"): a sewn shunt with a routed course (scripts/shunt-route/sewn-route.ts) takes it here,
 *  last, so nothing above moves with it. One laid for other mouths is left out until the table is laid again (tests/sewn-courses.test.ts). Returns every sewn shunt's two mouths, for the generator. */
export function laySewnCourses(edge: Drawn['edge']): Record<string, readonly [V3, V3]> {
  const mouths: Record<string, readonly [V3, V3]> = {};
  for (const id of SEWN_ENDS) {
    const D = edge[id], c = SEWN_COURSES[id];
    if (!D) continue;
    const a = endOf(D, 0), b = endOf(D, 1);
    mouths[id] = [a, b];
    if (!c || c.length < 2 || len(sub(c[0] as V3, a)) > 1e-4 || len(sub(c[c.length - 1] as V3, b)) > 1e-4) continue;
    const P = c.map((p): V3 => [p[0], p[1], p[2]]);
    P[0] = a; P[P.length - 1] = b;
    const R = resample(P, STEP);
    R[0] = a; R[R.length - 1] = b;
    edge[id] = R;
  }
  return mouths;
}

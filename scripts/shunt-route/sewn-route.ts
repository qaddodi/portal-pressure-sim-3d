// The course of the surgical shunt the owner had re-laid (11 Dec, card 4 = A, mocks 1 and 2 of 01-app-mocks-sheet-1.png, then "Do it"): the Meso-Rex bypass, from the superior
// mesenteric vein to the recessus of Rex, one sweep beside the portal vein (it hooked off the SMV and braided round the portal vein: 258 degrees of turn, tightest bend 3.2 of its radii).
// (The distal splenorenal shunt of the same mocks is not re-laid: its start cannot run straight on from the splenic vein while the divided vein's stump is drawn along that line; a
// choice for the owner, /mnt/project-files/shunt-routing-11dec/dsrs-options/.)
// It keeps both its mouths exactly where the placement puts them (placed-network.ts PLACED_SEWN_MOUTHS), so the welds and junction skins at its ends are laid where they were;
// only the way between them is new. Pure: no three.js, no clock. Run by scripts/gen-sewn-courses.mjs.
import { SEWN_FRONT_FROM, SEWN_FRONT_GAP } from '../../src/scene/anatomy/placed-network.ts';
import { CLEAR, RouteSpace, arcOf, evenly, judgeCourse, routeShunt, type ShuntQuery, type V } from './shunt-router.ts';

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V): number => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V): V => mul(a, 1 / (len(a) || 1));
const smooth = (x: number): number => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

/** The ids re-laid here. */
export const SEWN_RELAID = ['REX'] as const;

/** The drawn vessel (not a shunt or collateral) whose centreline passes nearest `p`, and the share of its length there. */
export function hostAt(space: RouteSpace, p: V, skip: ReadonlySet<string>): { id: string; u: number; d: number } {
  let best = { id: '', u: 0, d: Infinity };
  for (const v of space.vessels) {
    if (skip.has(v.id)) continue;
    const s = arcOf(v.pts), L = s[s.length - 1]!;
    for (let i = 0; i < v.pts.length; i++) { const d = len(sub(v.pts[i]!, p)); if (d < best.d) best = { id: v.id, u: s[i]! / L, d }; }
  }
  return best;
}

/** `P` moved so its ends lie exactly on `a` and `b`, the move easing out over `reach` from each end. */
export function pinEnds(P: readonly V[], a: V, b: V, reach = 0.05): V[] {
  const s = arcOf(P), L = s[s.length - 1]!, d0 = sub(a, P[0]!), d1 = sub(b, P[P.length - 1]!);
  return P.map((p, i) => add(add(p, mul(d0, 1 - smooth(s[i]! / reach))), mul(d1, 1 - smooth((L - s[i]!) / reach))));
}

/** The whole vein a host piece is part of, as one course (the piece alone when it is whole). */
function wholeCourse(space: RouteSpace, id: string): V[] {
  const w = space.byId.get(id)?.whole;
  if (!w) return [...space.byId.get(id)!.pts];
  return space.vessels.filter((v) => v.whole === w).flatMap((v, i) => (i ? v.pts.slice(1) : [...v.pts]));
}
/** THE GRAFT NEVER LIES ALONG ITS HOST ON THE SCREEN (Mohammad, 26 Nov, of the Meso-Rex: "a second tube beside it"; placed-network.ts SEWN_FRONT_GAP). The figure is seen from the front,
 *  so a graft laid in front of the vein it leaves, clear of it in depth, still reads as a second tube on top of it. Each host's whole course, stood up through the depth as a fence of
 *  stand-in vessels (a step of 0.03 in depth over 0.3 either way), at the host's radius and SEWN_FRONT_GAP of the graft's, is kept clear like any vessel, except within SEWN_FRONT_FROM of
 *  the two radii of the mouth on the screen, where the graft leaves it. */
function fenced(space: RouteSpace, hosts: readonly { id: string; mouth: V }[], r: number): RouteSpace {
  const extra = [];
  for (const { id, mouth } of hosts) {
    const C = wholeCourse(space, id), hr = space.byId.get(id)!.radius, from = SEWN_FRONT_FROM * (r + hr);
    // (the host's course, cut where it passes within `from` of the mouth on the screen: a fence in runs)
    const runs: V[][] = [[]];
    for (const p of C) {
      if (Math.hypot(p[0] - mouth[0], p[1] - mouth[1]) < from) { if (runs.at(-1)!.length) runs.push([]); continue; }
      runs.at(-1)!.push(p);
    }
    for (const [k, run] of runs.filter((x) => x.length > 1).entries()) for (let dz = -0.3; dz <= 0.3001; dz += 0.03) {
      extra.push({ id: `fence:${id}:${k}:${dz.toFixed(2)}`, pts: run.map((p): V => [p[0], p[1], p[2] + dz]), radius: hr + SEWN_FRONT_GAP * r });
    }
  }
  return new RouteSpace(space.organs, [...space.vessels, ...extra]);
}
/** The whole vein the Meso-Rex is laid in front of: the portal trunk. At the trunk's middle height the graft's centre passes at least REX_FRONT_DZ in front of the trunk's centreline
 *  (it runs in front of the trunk and the pancreas: tests/shunt-continuity.test.ts), over REX_FRONT_BAND either side of that height. */
export const REX_IN_FRONT_OF = 'pv', REX_FRONT_DZ = 0.05, REX_FRONT_BAND = 0.08;
/** A wall of stand-in vessels across the body behind that depth, over the band: a way behind it is closed, so the graft passes in front. */
function frontFence(space: RouteSpace, r: number): RouteSpace {
  const pv = wholeCourse(space, space.vessels.find((v) => v.whole === REX_IN_FRONT_OF)!.id), mid = pv[Math.floor(pv.length / 2)]!, w = 0.004, extra = [];
  const top = mid[2] + REX_FRONT_DZ - (w + r + CLEAR);
  for (let y = mid[1] - REX_FRONT_BAND; y <= mid[1] + REX_FRONT_BAND + 1e-9; y += 0.02) for (let z = top; z >= top - 0.5; z -= 0.02) {
    extra.push({ id: `front:${y.toFixed(2)}:${z.toFixed(2)}`, pts: [[-0.8, y, z], [0.8, y, z]] as V[], radius: w });
  }
  return new RouteSpace(space.organs, [...space.vessels, ...extra]);
}
/** The Meso-Rex bypass: the router, its ends held to their two mouths (a landing span of one point on each host), kept off its two hosts on the screen (fenced) and in front of the portal trunk (frontFence). */
export function routeRex(space: RouteSpace, a: V, b: V, r: number, skip: ReadonlySet<string>): { pts: V[]; q: ShuntQuery; why: string; ok: boolean } {
  const A = hostAt(space, a, skip), B = hostAt(space, b, skip);
  const q: ShuntQuery = { hostA: A.id, hostB: B.id, r, spanA: [A.u, A.u], spanB: [B.u, B.u] };
  const R = routeShunt(fenced(frontFence(space, r), [{ id: A.id, mouth: a }, { id: B.id, mouth: b }], r), q);
  return { pts: R.pts.length ? pinEnds(R.pts, a, b) : [], q, why: R.why, ok: R.ok };
}

/** The least bend over a 0.02 step (degrees) that has a side a reversal is read from. */
export const FLIP_DEG = 3;
/** How a re-laid course stands: its tightest bend (radii), its room to vessels and organs, its whole turn (degrees) and how often its bend changes side (reversals: the
 *  braid round the portal vein was 4). */
export function sewnStats(space: RouteSpace, q: ShuntQuery, P: readonly V[]): { bend: number; vessel: number; organ: number; turn: number; flips: number } {
  const j = judgeCourse(space, q, P), D = evenly(P, 0.02);
  let turn = 0, flips = 0, prev: V | null = null;
  for (let i = 1; i < D.length - 1; i++) {
    const u = sub(D[i]!, D[i - 1]!), v = sub(D[i + 1]!, D[i]!);
    const a = Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (len(u) * len(v) || 1))));
    turn += a;
    // (read on steps of 0.02 whatever the course is sampled at; a reversal is a bend one way followed by one the other way, each of at least FLIP_DEG over its step, which the eye
    //  reads as a back and forth. On a gentle stretch the plane of the bend turns as the course twists (torsion): that is no reversal, and a bend under FLIP_DEG has no side to read.)
    const c: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (a < (FLIP_DEG * Math.PI) / 180) continue;
    if (prev && dot(norm(c), prev) < -0.5) flips++;
    prev = norm(c);
  }
  return { bend: j.bend, vessel: j.vessel, organ: j.organ, turn: (turn * 180) / Math.PI, flips };
}

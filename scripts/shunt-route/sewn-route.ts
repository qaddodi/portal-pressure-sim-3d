// The courses of the two surgical shunts the owner had re-laid (11 Dec, card 4 = A, mocks 1 to 4 of 01-app-mocks-sheet-1.png, then "Do it"):
//  - the Meso-Rex bypass, from the superior mesenteric vein to the recessus of Rex: one sweep beside the portal vein (it hooked off the SMV and braided round the portal vein:
//    258 degrees of turn, tightest bend 3.2 of its radii);
//  - the distal splenorenal shunt (owner's pick, 11 Dec, "Shorter stump, smooth run-on", then "Build it" on 06-dsrs-stump-mock-sheet.png): the spleen side of the divided splenic vein
//    runs on into the shunt with no kink (it carries the vein's own heading at SVD: the divided vein IS the shunt's start, an end-to-side anastomosis only at the renal vein) and lands
//    on the front of the left renal vein. It left at 57 degrees, a kink, because running on it lay along the divided stretch; that stretch and the shunt are never drawn together
//    (skin-set.ts, the welded skin without the vein's cut end), and the tied stump is drawn a little shorter (divide.ts) so the run-on clears it.
// Each keeps both its mouths exactly where the placement puts them (placed-network.ts PLACED_SEWN_MOUTHS), so the welds and junction skins at its ends are laid where they were;
// only the way between them is new. Pure: no three.js, no clock. Run by scripts/gen-sewn-courses.mjs.
import { DIVIDED } from '../../src/scene/vessels/divide.ts';
import { SEWN_FRONT_FROM, SEWN_FRONT_GAP } from '../../src/scene/anatomy/placed-network.ts';
import { RouteSpace as Space } from './shunt-router.ts';
import { CLEAR, KMIN, EXIT_DEG, arcOf, evenly, judgeCourse, routeShunt, type RouteSpace, type ShuntQuery, type V } from './shunt-router.ts';

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V): number => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V): V => mul(a, 1 / (len(a) || 1));
const smooth = (x: number): number => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

/** The ids re-laid here. */
export const SEWN_RELAID = ['REX', 'S_DSR'] as const;
/** The vein the DSRS's start carries on: the spleen side of the divided splenic vein, which ends at SVD. */
export const DSRS_FROM_VEIN = 'V_SPL_1';
/** The vein the DSRS lands on at LRV_S, and the way its end faces out of it (the front: the figure is seen from the front, and from behind the end was hidden by the kidney). */
export const DSRS_TO_VEIN = 'V_KID_L';
const FRONT: V = [0, 0, 1];
/** A course's heading at its last point, over its last `reach` of length (scene units): the way it is going where it ends. */
export function endHeading(c: readonly V[], reach = 0.012): V {
  const s = arcOf(c), L = s[s.length - 1]!;
  let i = c.length - 2;
  while (i > 0 && L - s[i]! < reach) i--;
  return norm(sub(c[c.length - 1]!, c[i]!));
}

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
  return new Space(space.organs, [...space.vessels, ...extra]);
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
  return new Space(space.organs, [...space.vessels, ...extra]);
}
/** The Meso-Rex bypass: the router, its ends held to their two mouths (a landing span of one point on each host), kept off its two hosts on the screen (fenced) and in front of the portal trunk (frontFence). */
export function routeRex(space: RouteSpace, a: V, b: V, r: number, skip: ReadonlySet<string>): { pts: V[]; q: ShuntQuery; why: string; ok: boolean } {
  const A = hostAt(space, a, skip), B = hostAt(space, b, skip);
  const q: ShuntQuery = { hostA: A.id, hostB: B.id, r, spanA: [A.u, A.u], spanB: [B.u, B.u] };
  const R = routeShunt(fenced(frontFence(space, r), [{ id: A.id, mouth: a }, { id: B.id, mouth: b }], r), q);
  return { pts: R.pts.length ? pinEnds(R.pts, a, b) : [], q, why: R.why, ok: R.ok };
}

/** The heading the DSRS carries on: the splenic vein's over its last DSRS_RUN_REACH as it comes to the division (the approved mock's: its very last step already bends toward the
 *  confluence, and carried on, the shunt ran along the divided vein's stump and its skin merged with the inferior mesenteric vein's junction). */
export const DSRS_RUN_REACH = 0.036;
export const dsrsRunOn = (space: RouteSpace): V => endHeading(space.byId.get(DSRS_FROM_VEIN)!.pts, DSRS_RUN_REACH);
/** How far the DSRS's start may lean off the splenic vein's heading toward the renal vein (degrees): the divided vein's stump (divide.ts DIVIDED, SV_MID past its cut) lies on that
 *  heading further on, so the least lean of these whose course clears the stump is taken (0 today: the run-on); within the skin's through rule (skin/through.ts THROUGH_DEG, 35) the
 *  vein and the shunt read as one run with no kink. */
export const DSRS_LEANS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60] as const;
/** The divided vein's piece the DSRS leaves at SVD (the stump). */
export const DSRS_STUMP = DIVIDED.find(([shunt]) => shunt === 'S_DSR')![1];
/** Where the drawn stump begins, as a share of the divided vein's length from SVD: the stretch before it is cut away while the shunt is drawn (divide.ts divideOf, fitted to the
 *  next junction's seam by fitStump). The course is laid to clear the stump from here on; tests/sewn-courses.test.ts fails if the stump the app draws starts nearer SVD than this. */
export const DSRS_STUMP_FROM = 0.47;
/** The least gap, wall to wall, between the course `P` (radius `r`) and the drawn stump: the divided vein from DSRS_STUMP_FROM of its length on. */
export function stumpGap(space: RouteSpace, P: readonly V[], r: number, from: number = DSRS_STUMP_FROM): number {
  const st = space.byId.get(DSRS_STUMP)!, sp = st.pts, ss = arcOf(sp), L = ss[ss.length - 1]!;
  let g = Infinity;
  for (const p of P) for (let k = 0; k < sp.length; k++) if (ss[k]! >= from * L) g = Math.min(g, len(sub(p, sp[k]!)) - r - st.radius);
  return g;
}
/** The distal splenorenal shunt: one cubic from SVD, leaving along the splenic vein's heading there leaned the least of DSRS_LEANS that clears the stump, onto the front of the renal
 *  vein at LRV_S, leaving it at least EXIT_DEG off its line; of those that bend no tighter than KMIN radii, the one clearest of everything, then shortest and least turning. */
export function routeDsrs(space: RouteSpace, a: V, b: V, r: number): { pts: V[]; q: ShuntQuery; why: string; ok: boolean; lean: number } {
  const KID = space.byId.get(DSRS_TO_VEIN)!, run = dsrsRunOn(space), ax = endHeading(KID.pts, 0.036);
  const q: ShuntQuery = { hostA: DSRS_FROM_VEIN, hostB: DSRS_TO_VEIN, r };
  const lim = Math.cos((EXIT_DEG * Math.PI) / 180);
  // (the lean turns the heading toward the renal vein's mouth, in the plane of the two)
  const toB = norm(sub(b, a)), side = norm(sub(toB, mul(run, dot(toB, run))));
  type Best = { pts: V[]; score: number; worst: number; lean: number };
  let best = null as Best | null;
  for (const lean of DSRS_LEANS) {
    const th = (lean * Math.PI) / 180, tA = norm(add(mul(run, Math.cos(th)), mul(side, Math.sin(th))));
    for (const tilt of [0, 0.2, 0.4, 0.6, 0.8, -0.2]) for (const sd of [0, 0.25, 0.5, -0.25, -0.5]) {
      // (the end's heading out of the renal vein: its front, leaned toward the splenic vein by `tilt` and along the renal vein by `sd`)
      const nB = norm(add(add(FRONT, mul(norm(sub(a, b)), tilt)), mul(ax, sd)));
      if (dot(nB, FRONT) < 0.5 || Math.abs(dot(nB, ax)) > lim) continue;
      for (const hA of [0.3, 0.45, 0.6, 0.8, 1.0]) for (const hB of [0.3, 0.45, 0.6, 0.8]) {
        const g = len(sub(b, a)), TA = mul(tA, 3 * hA * g), TB = mul(nB, -3 * hB * g), N = 80, P: V[] = [];
        for (let i = 0; i <= N; i++) {
          const t = i / N, t2 = t * t, t3 = t2 * t;
          P.push([0, 1, 2].map((c) => (2 * t3 - 3 * t2 + 1) * a[c]! + (t3 - 2 * t2 + t) * TA[c]! + (-2 * t3 + 3 * t2) * b[c]! + (t3 - t2) * TB[c]!) as V);
        }
        const j = judgeCourse(space, q, P);
        if (j.bend < KMIN || stumpGap(space, P, r) < 0) continue;
        let turn = 0;
        for (let i = 1; i < N; i++) { const u = sub(P[i]!, P[i - 1]!), v = sub(P[i + 1]!, P[i]!); turn += Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (len(u) * len(v) || 1)))); }
        const s = arcOf(P), worst = Math.min(j.vessel, j.organ + 0.004), score = s[N]! + 0.05 * turn - Math.min(0, worst) * 50 - Math.min(worst, CLEAR) * 2;
        if (!best || score < best.score) best = { pts: P, score, worst, lean };
      }
    }
    if (best && best.worst >= 0) break;
  }
  if (!best) return { pts: [], q, why: 'no cubic bends gently enough and clears the stump', ok: false, lean: NaN };
  return { pts: best.pts, q, why: `cubic, leaning ${best.lean} degrees`, ok: best.worst >= 0, lean: best.lean };
}

/** The least bend over a 0.02 step (degrees) that has a side a reversal is read from. */
export const FLIP_DEG = 3;
/** How a re-laid course stands: its tightest bend (radii), its room to vessels and organs, its whole turn (degrees) and how often its bend changes side (reversals: the
 *  braid round the portal vein was 4), and the angle (degrees) between its first heading and `along` when given (the DSRS's run-on: 0 is no kink). */
export function sewnStats(space: RouteSpace, q: ShuntQuery, P: readonly V[], along?: V): { bend: number; vessel: number; organ: number; turn: number; flips: number; runOn: number } {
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
  const h0 = norm(sub(P[1]!, P[0]!));
  const runOn = along ? (Math.acos(Math.max(-1, Math.min(1, dot(h0, norm(along))))) * 180) / Math.PI : 0;
  return { bend: j.bend, vessel: j.vessel, organ: j.organ, turn: (turn * 180) / Math.PI, flips, runOn };
}

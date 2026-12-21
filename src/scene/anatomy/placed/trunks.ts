// STAGE 1, THE MAIN VESSELS: every placed course made dense and relaxed as the mock makes it, the run-ons joined end to end, and the main vessels' branches landed on their hosts
// (in the mock's order, parents first). Run-ons come first: they rewrite both courses' ends, so every branch lands on the courses as they stand.
import { PLACED_JOINS, PLACED_ORGANS } from '../placement.generated.ts';
import { DRAWN_COURSES } from '../drawn-courses.ts';
import { aroundEso, onEso } from '../eso-wall.ts';
import { WHOLE_PIECES } from '../whole-pieces.ts';
import { STEP, arc, denseCurve, endOf, fair, lengthOf, nearestOn, relax, rev, smooth, type V3 } from './curve.ts';
import { branch, runOn } from './joins.ts';
import { HV_OSTIA, edgeById, nodeOfWholeEnd, rOf, type Courses } from './wholes.ts';

interface Join { readonly v: string; readonly to: string; readonly end?: 0 | 1; readonly runon?: boolean }
/** The placement's own list of which end of which vessel joins which. */
export const JOINS: readonly Join[] = PLACED_JOINS.joins;

/** The wholes that open into the cava at the hepatic confluence, IVCS: their arrival lies in the cava's plane (joins.ts arrival `flat`). */
const HEPATIC_WHOLES: ReadonlySet<string> = new Set(['rhv', 'mhv', 'lhv']);
/** The common trunk's length, from where the middle hepatic vein meets the left one to the cava's wall, in the left hepatic vein's radii (the anatomy's 1 to 1.5 cm). */
export const HV_TRUNK_R = 3;
/** How long a carried trunk is, in its radii (the figure's right portal trunk, bifurcation to split: 8.3), and how far past the TIPS's mouth its second branch leaves (one more arm of
 *  that node's skin, RPV_T). */
const TRUNK_R = 8, SPLIT_PAST = 3;
/** How far from the TIPS's mouth the right hepatic vein splits, in its radii: a junction of its own in the middle of the vein (skin/inventory.ts SKIN_REACH, the figure's 8.6).
 *  At 7.5 the TIPS's skin and the split's crowded the piece between them and the TIPS was not welded; at 12.5 it crowds the cava's. */
const RHV_SPLIT = 10;
/** The right hepatic vein's trunk from the TIPS's mouth to the cava at least (the cava's junction is crowded: five arms). */
const RHV_MIN = 0.26;
/** Where the varices' courses ease onto the oesophagus's wall above the cardia, and off it where the drain turns toward the azygos (scene y, from and to). */
const ESO_IN = [1.02, 1.1] as const, ESO_OUT = [1.5, 1.58] as const;

/** A course as drawn, made dense, relaxed and faired. */
export const layCourse = (ctrl: readonly (readonly number[])[]): V3[] => fair(relax(denseCurve(ctrl), PLACED_JOINS.relax ?? 40));

/** Every whole vessel's course with the main vessels joined, and the common trunk of the middle and left hepatic veins. */
export function mainCourses(): { courses: Courses; hvTrunk: { at: V3; length: number } } {
  const C: Courses = {};
  for (const [k, c] of Object.entries(DRAWN_COURSES)) C[k] = layCourse(c);
  runOn(C, 'smv', 1, 'pv', 0);
  runOn(C, 'pv', 1, 'rpv', 0);
  runOn(C, 'ha', 1, 'rha', 0);
  runOn(C, 'ivc', 1, 'svc', 1, 'mid');
  sinkIntoAtrium(C);
  runOn(C, 'lgv', 0, 'C1a', 0);
  runOn(C, 'C1a', 1, 'C1b', 0, 'mid');
  layVarices(C);
  runOn(C, 'C2', 1, 'C5', 0, 'mid');
  runOn(C, 'EPI_ILI', 0, 'EPI_SVC', 0, 'mid');
  // the draw-only through branches run on from their trunk (one tube to the tip)
  runOn(C, 'rpv', 1, 'rpvp', 0);
  runOn(C, 'rhv', 0, 'rhvb', 0);
  carryTrunk(C, 'rpv', 'rpvp', true, (TRUNK_R + SPLIT_PAST) * rOf('rpv'));
  carryTrunk(C, 'rhv', 'rhvb', false, Math.max(lengthOf(C.rhv!), RHV_MIN) + RHV_SPLIT * rOf('rhv'));
  landMainBranches(C);
  return { courses: C, hvTrunk: openHepaticOstia(C) };
}

/** THE ATRIUM'S DEPTH: the cava and the SVC end in the right atrium at the depth the placed organ has (placement A's heart-ra, its centre zc), each on one monotone slope over its last
 *  stretch (no dip behind the heart on the way in: tests/b3-smooth-joins.test.ts); the run-on point meets there from both sides. */
function sinkIntoAtrium(C: Courses): void {
  const zA = PLACED_ORGANS.A['heart-ra'].zc;
  for (const [w, W] of [['ivc', 0.2], ['svc', 0.25]] as const) {
    const D = C[w]!, sD = arc(D), L = sD[sD.length - 1]!, k = Math.max(0, sD.findIndex((x) => x >= L - W)), span = L - sD[k]!;
    // (a cubic in depth from the course's own depth and slope where the stretch starts to the atrium's depth, level at the end: unbroken where it starts, monotone, and the two meet level)
    const z0 = D[k]![2], j = Math.min(D.length - 1, k + 3), i0 = Math.max(0, k - 3);
    const m0 = ((D[j]![2] - D[i0]![2]) / Math.max(1e-9, sD[j]! - sD[i0]!)) * span;
    C[w] = D.map((p, i) => {
      if (i < k) return p;
      const t = (sD[i]! - sD[k]!) / span, t2 = t * t, t3 = t2 * t;
      return [p[0], p[1], (2 * t3 - 3 * t2 + 1) * z0 + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * zA] as V3;
    });
  }
}

/** THE VARICES ON THE OESOPHAGUS'S WALL, AS ONE RUN (Mohammad, 24 and 25 Nov: "varices should be surrounding the esophagus", "one vein not two"): the coronary vein's run (C1a, whose
 *  strands are the varices) and the drain (C1b) lie their own radius beyond the tube's wall, and C1a is carried on along C1b as far as the tube goes. */
function layVarices(C: Courses): void {
  // (each point moves straight out from the axis, so the course keeps its side of the tube; eased in above the cardia, where the run-on keeps its place, and out where the drain turns off)
  const w = (y: number): number => smooth((y - ESO_IN[0]) / (ESO_IN[1] - ESO_IN[0])) * (1 - smooth((y - ESO_OUT[0]) / (ESO_OUT[1] - ESO_OUT[0])));
  for (const k of ['C1a', 'C1b']) C[k] = C[k]!.map((p): V3 => {
    const k0 = w(p[1]);
    if (k0 <= 0) return p;
    const a = aroundEso(p);
    return onEso(p[1], a.th, a.out + (rOf('C1a') - a.out) * k0);
  });
  // (the engine cuts the route at VAR, mid-oesophagus, where the strands pinched into one trunk: the join moves to the turn-off, and the engine's two edges and their numbers are unchanged)
  const A = C.C1a!, B = C.C1b!, k = Math.max(1, B.findIndex((p) => p[1] >= ESO_OUT[0]));
  if (k < B.length - 1 - Math.ceil(0.1 / STEP)) { C.C1a = [...A, ...B.slice(1, k + 1)]; C.C1b = B.slice(k); }
}

/** THE TRUNKS CARRIED ON (Mohammad, 24 Nov: no old-style join may ship): a piece shorter than about four of its radii a side has no skin ring clear of the blends, so a trunk shorter than
 *  `need` runs on along its through branch (one placed curve, the same tube) until it is long enough, and its split moves to the new end. */
function carryTrunk(C: Courses, trunk: string, through: string, atEnd: boolean, need: number): void {
  const T = C[trunk]!, B = C[through]!, have = lengthOf(T), sB = arc(B);
  if (have >= need) return;
  const k = Math.max(1, Math.min(B.length - 1 - Math.ceil(0.1 / STEP), sB.findIndex((x) => x >= need - have)));
  const moved = B.slice(0, k + 1);
  C[trunk] = atEnd ? [...T, ...moved.slice(1)] : [...rev(moved), ...T.slice(1)];
  C[through] = B.slice(k);
}

/** Every main vessel that ends on another's side lands on it, in the placement's order; the side branches land on their carried trunk's split. */
function landMainBranches(C: Courses): void {
  const split = { rpv: endOf(C.rpv!, 1), rhv: endOf(C.rhv!, 0) };
  for (const jn of JOINS) {
    if (jn.runon || jn.end == null) continue;
    if (['rpvp', 'rhvb', 'rha'].includes(jn.v) || (jn.v === 'rpv' && jn.to === 'pv')) continue;   // (run-ons)
    if (jn.v === 'rpva') { branch(C, 'rpva', 0, 'rpv', [...C.rpv!, ...C.rpvp!.slice(1)], split.rpv); continue; }
    if (jn.v === 'rhva') { branch(C, 'rhva', 0, 'rhv', [...rev(C.rhvb!), ...C.rhv!.slice(1)].reverse(), split.rhv); continue; }
    if (jn.v === HV_OSTIA.mouth || jn.v === HV_OSTIA.joiner) continue;   // (the common trunk: openHepaticOstia)
    branch(C, jn.v, jn.end, jn.to, undefined, hostEndOf(C, jn.v, jn.end, jn.to), HEPATIC_WHOLES.has(jn.v));
  }
}
/** The host's own end, when a main vessel's engine node is that end (the splenic vein at the confluence): it lands exactly there. A landing a hair beside it put the confluence's arms at
 *  three depths, 0.00026 apart, and the skin's ink needs one. */
function hostEndOf(C: Courses, v: string, end: 0 | 1, host: string): V3 | undefined {
  const hp = WHOLE_PIECES[host], node = WHOLE_PIECES[v] ? nodeOfWholeEnd(v, end) : undefined;
  if (!hp || !node) return undefined;
  if (edgeById.get(hp[0]!)!.from === node) return endOf(C[host]!, 0);
  return edgeById.get(hp[hp.length - 1]!)!.to === node ? endOf(C[host]!, 1) : undefined;
}

/** TWO OSTIA (HV_OSTIA): the left hepatic vein lands on the cava where its placement ends, and the middle one on the left one's course HV_TRUNK_R of its radii back from the cava's wall,
 *  so the two share one tube. (When all three opened at one point of the cava's axis, the crowded arms notched the junction's skin.) Returns the common trunk. */
function openHepaticOstia(C: Courses): { at: V3; length: number } {
  const { host, mouth, joiner, own } = HV_OSTIA;
  branch(C, mouth, 1, host, undefined, undefined, true);
  const T = C[mouth]!, sT = arc(T), H = C[host]!, R = rOf(host);
  let k = T.length - 1;
  while (k > 0 && nearestOn(H, T[k]!).d < R) k--;   // (where the trunk crosses the cava's wall)
  const want = sT[k]! - HV_TRUNK_R * rOf(mouth);
  let j = 1;
  while (j < k && sT[j + 1]! <= want) j++;   // (the last point at least the trunk's length back)
  branch(C, joiner, 1, mouth, undefined, T[j]!);
  // (the right hepatic vein's end meets the node at the node's own depth, the skin's one tier (skin/inventory.ts tierSpread): its last 3 cava radii take up the few thousandths between)
  const O = C[own]!, dz = T[T.length - 1]![2]! - O[O.length - 1]![2]!, sO = arc(O), tot = sO[sO.length - 1]!, reach = 3 * R;
  C[own] = O.map((p, i) => [p[0]!, p[1]!, p[2]! + dz * smooth(1 - (tot - sO[i]!) / reach)] as V3);
  return { at: T[j]!, length: sT[k]! - sT[j]! };
}

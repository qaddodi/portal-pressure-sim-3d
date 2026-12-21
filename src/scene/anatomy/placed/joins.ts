// HOW TWO COURSES MEET: end to end as one curve (runOn), or one landing on the other's side along its flow (branch; geom.js joinEnd, the mock's Y-merge).
import {
  FAIR_SPAN, STEP, add, arc, dot, endOf, fair, hermiteAt, len, lengthOf, mul, nearestIdx, nearestOn, norm, relax, resample, rev, smooth, sub, tangentAt, type V3,
} from './curve.ts';
import { rOf, type Courses, type End } from './wholes.ts';

/** How far either side of a run-on the joined course is relaxed (scene units), and the most of each course that may be. */
export const RUNON_WINDOW = 0.12;
const RUNON_SHARE = 0.4;
/** The most a branch's approach (its chord to the landing) may be off the host's flow before the landing moves on along it. */
const MERGE_MAX = 60;
/** The least a branch's arrival is off its host's axis; a branch wider than its host arrives their width ratio times this off it.
 *  (C6, 1.34 times the renal vein, slid in at 40 and left a wall crotch whose normals turned 84 degrees between neighbours; at 54 it is 74.) */
const MERGE_MIN = 40;
/** How far back along a branch its course may be re-routed to reach a landing the trunk sets. */
const FORCE_REACH = 0.35;

/** Vessel `a`'s end `ea` and `b`'s end `eb` meet end to end: the two become one smooth curve, split again at the node. `a` keeps its end where it is (it is the trunk), or the two
 *  meet midway (`mid`); the stretch of `b` that lies back along `a` is cut away. Both courses are rewritten. */
export function runOn(C: Courses, a: string, ea: End, b: string, eb: End, meet: 'a' | 'mid' = 'a'): void {
  let A = ea ? C[a]! : rev(C[a]!);   // (A ends at the node)
  let B = eb ? rev(C[b]!) : C[b]!;   // (B starts at it)
  let N = meet === 'mid' ? mul(add(A[A.length - 1]!, B[0]!), 0.5) : A[A.length - 1]!;
  // the stretch of B that runs back along A (it starts part-way down A: a doubled tube): B starts where it passes nearest the node
  const kB = nearestIdx(B, N, 0, Math.floor(B.length * 0.5)).i;
  if (kB > 0) B = B.slice(kB);
  // the same for A, when B's start lies back along A
  const kA = nearestIdx(A, B[0]!, Math.floor(A.length * 0.5), A.length - 1).i;
  if (meet === 'mid' && kA < A.length - 1) A = A.slice(0, kA + 1);
  if (meet === 'mid') N = mul(add(A[A.length - 1]!, B[0]!), 0.5);
  // ease each end onto the node over a short stretch, then join and relax the joined course round the node
  A = easeOnto(A, 1, N);
  B = easeOnto(B, 0, N);
  const J = [...A, ...B.slice(1)], at = A.length - 1, sJ = arc(J), s0 = sJ[at]!;
  const wa = Math.min(RUNON_WINDOW, RUNON_SHARE * lengthOf(A)), wb = Math.min(RUNON_WINDOW, RUNON_SHARE * lengthOf(B));
  const R = relax(J, 400, (i) => { const d = sJ[i]! - s0, w = d < 0 ? -d / wa : d / wb; return 1 - smooth(w); });
  // (faired only round the join: the courses' far ends, and the joins already made there, keep their headings)
  const F = fair(R, [s0 - wa, s0 + wb]);
  A = resample(F.slice(0, at + 1), STEP);
  B = resample(F.slice(at), STEP);
  C[a] = ea ? A : rev(A);
  C[b] = eb ? rev(B) : B;
}
/** `D` with its end moved onto `N`, the move easing out over a short stretch. */
function easeOnto(D: V3[], end: End, N: V3): V3[] {
  const s = arc(D), L = s[s.length - 1]!, reach = Math.min(0.06, 0.3 * L), d = sub(N, endOf(D, end));
  return D.map((p, i) => add(p, mul(d, 1 - smooth((end ? L - s[i]! : s[i]!) / reach))));
}

/** Vessel `v`'s end `end` joins host course `h` as a branch: a tributary when its flow ends there, a branch leaving when it starts there.
 *  `hostCourse`: the host's course when it is not the host's own; `force`: the landing, when a node or the trunk sets it; `flat`: joinEnd's. */
export function branch(C: Courses, v: string, end: End, host: string, hostCourse?: V3[], force?: V3, flat = false): void {
  const P = hostCourse ?? C[host]!, D = C[v]!;
  const R = joinEnd(end ? D : rev(D), end ? P : rev(P), rOf(host), rOf(v), force, flat);
  // (faired only over the stretch the merge re-routed and a little more: the far end, and whatever join it has, keeps its heading)
  const m = Math.round((3.2 * rOf(host) + 3 * rOf(v) + 0.1 + (force ? FORCE_REACH : 0)) / STEP);
  const F = fair(R, [lengthOf(R) - m * STEP, Infinity]);
  C[v] = end ? F : rev(F);
}

/** `D` (its join end last) arrives on `P`'s centreline (`P` in the sense the flow should merge along) at an acute angle along its flow: its last stretch is laid again as one cubic. */
function joinEnd(D: V3[], P: readonly V3[], rP: number, rD: number, force?: V3, flat = false): V3[] {
  const hit = nearestOn(P, force ?? D[D.length - 1]!), { k, cut } = rerouteFrom(D, P, hit, 3.2 * rP + 3 * rD, !!force);
  const P0 = D[k]!, t0 = tangentAt(D, k);
  const { at: Jp, flow: tp } = force ? { at: hit.at, flow: tangentAt(P, hit.i) } : forwardLanding(P, hit, P0, rP);
  const t1 = arrival(norm(sub(Jp, P0)), t0, tp, MERGE_MIN * Math.max(1, rD / rP), flat);
  const L = len(sub(Jp, P0)), n = Math.max(4, Math.round(L / STEP)), out = D.slice(0, k + 1);
  for (let i = 1; i <= n; i++) out.push(hermiteAt(i / n, P0, t0, Jp, t1, L));
  // (relaxed round the old corner at P0, the end held on the host: the bend into the merge is gradual, not a Hermite's sudden start)
  const s = arc(out), sk = s[k]!, w = Math.max(0.04, 0.6 * cut), tot = s[s.length - 1]!;
  return resample(relax(out, 200, (i) => Math.min(1 - smooth(Math.abs(s[i]! - sk) / w), smooth((tot - s[i]!) / (0.5 * L)))), STEP);
}
/** The point of `D` its re-routed stretch starts at, `cut` back from its end. A landing the trunk sets (`forced`) is approached from far enough back that the branch comes at it
 *  within MERGE_MAX of the host's flow: the stretch is longer, never a reversal. */
function rerouteFrom(D: readonly V3[], P: readonly V3[], hit: { at: V3; i: number }, reach: number, forced: boolean): { k: number; cut: number } {
  let k = D.length - 1, acc = 0;
  const back = (): void => { acc += len(sub(D[k]!, D[k - 1]!)); k--; };
  while (k > 1 && acc < reach) back();
  if (!forced) return { k, cut: reach };
  const tf = tangentAt(P, hit.i);
  while (k > 1 && acc < FORCE_REACH && dot(norm(sub(hit.at, D[k]!)), tf) < Math.cos((MERGE_MAX * Math.PI) / 180)) back();
  return { k, cut: acc };
}
/** AGAINST THE FLOW: a course that comes at its landing from downstream (the varices' drain over the azygos arch) could only merge as a hairpin, so the landing moves on along the
 *  host's flow to the first place the chord from `P0` is within MERGE_MAX of it, or the best within reach (Mohammad, 24 Nov: "no hairpin, no reversal"). */
function forwardLanding(P: readonly V3[], hit: { at: V3; i: number }, P0: V3, rP: number): { at: V3; flow: V3 } {
  const here = { at: hit.at, flow: tangentAt(P, hit.i) }, along = dot(norm(sub(here.at, P0)), here.flow);
  if (!(along < 0)) return here;
  const last = P.length - 1 - Math.ceil((2 * rP) / STEP);
  let bj = -1, bc = -Infinity;
  for (let j = hit.i + 1; j <= last; j++) {
    const c = dot(norm(sub(P[j]!, P0)), tangentAt(P, j));
    if (c > bc) { bc = c; bj = j; }
    if (c >= Math.cos((MERGE_MAX * Math.PI) / 180)) break;
  }
  return bj >= 0 && bc > along ? { at: P[bj]!, flow: tangentAt(P, bj) } : here;
}
/** A branch's heading where it lands: along the host's flow `tp`, but at least `least` degrees off its axis in the plane of the approach (a branch that slid in at 20 degrees, the DIPS
 *  on the cava, left a crotch too thin for its skin; the figure's own merges are 40 to 60). */
function arrival(chord: V3, t0: V3, tp: V3, least: number, flat: boolean): V3 {
  let t1 = norm(add(chord, mul(tp, 0.9)));
  if (dot(t1, tp) > Math.cos((least * Math.PI) / 180)) {
    let n = sub(chord, mul(tp, dot(chord, tp)));
    if (len(n) < 1e-6) n = sub(t0, mul(tp, dot(t0, tp)));
    if (len(n) > 1e-6) { n = norm(n); const a = (least * Math.PI) / 180; t1 = norm(add(mul(tp, Math.cos(a)), mul(n, Math.sin(a)))); }
  }
  if (!flat) return t1;
  // IN THE HOST'S PLANE AT THE MOUTH (the hepatic confluence's heavy ink, Mohammad 24 Nov): a hepatic vein that dived into the cava from in front drew its rim across the cava's lumen, so it takes
  // the cava's depth slope and opens from the side. Every other branch keeps its depth: flattened, the portal ones moved PVH so the DIPS's skin had no ring clear of the blend.
  const hx = Math.hypot(t1[0], t1[1]), px = Math.hypot(tp[0], tp[1]);
  return px > 1e-6 ? norm([t1[0], t1[1], (tp[2] * hx) / px]) : t1;
}

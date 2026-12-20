// A vessel's tubes at its present shape: its own course (coiled as it opens), the strands of a braided collateral, or a fan of tributaries. Built from the
// figure's own courses and rules (coil.ts, coil-table.ts); the scene rewrites a vessel's positions in place when the shape moves (VesselObject.reshape).
import { CatmullRomCurve3, Vector3 } from '../math/plain3.ts';
import { FAN_TIP_FROM, fanCaps, fanLensRanges, fanTips } from './feeder-fan.ts';
import type { Vec3 } from '../anatomy/vessels.ts';
import { len3, x3, y3 } from '../figure-frame.ts';
import { TIER_Z } from '../figure-frame.ts';
import { WEAVE, WRAP, coilCourses, varixDOfSize, varixSizeOfSpread, type Pin, type WallGap } from './coil.ts';
import { widthSwell } from './live-width.ts';
import { NETWORK, NETWORK_BY_ID, NODE_Z, SEGMENT_OF, SVC_TRIBUTARY_IDS, cutEnd, type NetVessel } from './network.ts';
import { LIVER_BRANCH_HOSTS, SPLIT_AT, TIP } from './liver-branches.ts';
import { CAV, cavChannels, cavGrowth } from './cav.ts';
import { BEAD_LAMBDA_FUNDAL, BEAD_MAX, BEAD_SITE, beadLambda } from './varix-bead.js';
import { STRAND_FROM_BASE } from './coil-table.ts';
import { setSmoothJoins, smoothJoinsOn } from './join-mode.ts';
import { ATTACH_REACH, BURY, CEIL, END_SHARE, SMOOTH, isPlain } from './smooth-joins.ts';
import { PLACED_LIVER_FADE_HOST, fadeOf, hostRanges } from './fades.ts';
import { PHASE_2_NODES } from './skin/nodes.ts';
import { ROWS, endProfileFor, endShare, type HostAxis, type ShuntEnd } from './shunt-ends.ts';
import { isPermanent } from './skin/permanent.ts';
import type { Vec3 as SkinVec3 } from './skin/types.ts';
import { DIVIDED, PINCH_W, divideOf } from './divide.ts';
import { UNITS_PER_SCENE } from '../figure-frame.ts';
import { fanEnd, fanOrder, leaveAsBundle } from './strand-fan.ts';
import { blendLead, fairBends, smoothRun } from './bend.ts';

const lenPlane = (pts: readonly (readonly [number, number])[]): number => {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  return l;
};
/** the vessels the bands strangle (topology code C1: the coronary vein to the varices, and the varices to the azygos) */
const BANDED = new Set(['C1a', 'C1b']);
/** A collateral meets other vessels at its ends: where the vessel it runs into is thinner than it is, it narrows to that vessel's calibre over its end (Mohammad, 20 Nov: "coronary vein into EV is not smoothly connected": the varices'
 *  strands ended as wide as their own trunk on a thinner vein, a blunt shoulder; the same step stood where the azygos collateral meets the azygos and where the paraumbilical vein meets the epigastric vein). Where it runs into a wider one it is a branch off a wall and keeps its own. */
const NARROWS_INTO_NEIGHBOUR = (v: NetVessel): boolean => v.kind === 'collateral' && v.id !== 'C8' && v.id !== 'C5';
/** The varices' strands part over this share of the course (the strands' own braid starts at 0.22): the easing from the vein's calibre to the columns' takes as long as they take to part, so no pinch shows between. */
const FAN_SPAN: readonly [number, number] = [0.42, 0.3];
const FAN_IDS: ReadonlySet<string> = new Set(['C1a']);
/** The share of `v`'s own radius it narrows to at `end`, 1 where it does not. */
const narrowTo = (v: NetVessel, end: 0 | 1): number => {
  if (!NARROWS_INTO_NEIGHBOUR(v)) return 1;
  const node = end ? v.to : v.from;
  let r = 0;
  for (const o of NETWORK) if (o !== v && !o.feeder && (o.from === node || o.to === node)) r = Math.max(r, o.radius);
  return r > 0 && r < 0.9 * v.radius ? r / v.radius : 1;
};
/** Varices are drawn thicker than strands so they read at fit zoom on a phone (Mohammad, 20 Nov: "esophageal varices should be more prominent in anatomy view"); banding and beads work on top. */
export const VARIX_THICK = 1.22;
/** How much thicker than VARIX_THICK a varix's strands grow with its size (coil.ts varixSize, 0 at 2 mm to 1 at 7 mm), on top of the shader's swell, which alone made a large varix barely 1.6 times a threshold one (Mohammad, 25 Nov: "the esophageal
 *  varices should be more sensitive to pressure and appear thicker with earlier pressure cuz even grade 3 seem not that full on anatomy view"). The growth comes early (1 - (1 - size)^2: half of it by 3.5 mm, 84% at the 5 mm cut-off): a small varix
 *  is already a column, a large one is plainly large, and a full one is a fat cord on the wall. */
export const VARIX_SIZE_THICK = 0.6;
/** The width a varix's strands are drawn at against VARIX_THICK's, at its size `size` (0 to 1). */
export const varixThickK = (size: number): number => { const u = Math.min(1, Math.max(0, size)); return 1 + VARIX_SIZE_THICK * (1 - (1 - u) * (1 - u)); };
/** THE PRESSURE'S SHARE of a varix's width (Mohammad, 25 Nov: "the varices need to be more prominent/thick with such high pressure", Schistosomiasis at 17.2 mmHg, where the size alone had them barely as wide as the left gastric vein feeding them). The size (mm) tops out at 7 and a 6 mm varix is
 *  already 0.8 of it, so the pressure the varix stands at (the engine's varix wall pressure, metrics.varix.ptm) thickens the strands on top: nothing under VARIX_PRESS_FROM mmHg, filling out from there and whole by VARIX_PRESS_FULL (smoothstep), where a strand is VARIX_PRESS_THICK times
 *  what the size gave it, about twice the vein that feeds it (a 6 mm varix's strand is as wide as that vein at rest). The strands still lie their own drawn radius off the oesophagus's wall (wallGap), three of them on the tube without touching one another. */
export const VARIX_PRESS_FROM = 10, VARIX_PRESS_FULL = 15, VARIX_PRESS_THICK = 1.9;
/** The pressure's ramp, 0 to 1, at a varix wall pressure of `mmHg`: smoothstep from VARIX_PRESS_FROM to VARIX_PRESS_FULL (0 for a pressure that is not a number). */
export const varixPressRamp = (mmHg: number | undefined): number => { if (mmHg == null || !Number.isFinite(mmHg)) return 0; const t = Math.min(1, Math.max(0, (mmHg - VARIX_PRESS_FROM) / (VARIX_PRESS_FULL - VARIX_PRESS_FROM))); return t * t * (3 - 2 * t); };
/** The width a varix's strands are drawn at against what the size alone gave them, at the eased ramp `prs` (0 to 1). */
export const varixPressK = (prs: number): number => 1 + (VARIX_PRESS_THICK - 1) * Math.min(1, Math.max(0, prs));
/** What a banded strand keeps of its width: a closed varix is a thin sclerosed cord, never gone (Mohammad, 20 Nov: banding left "stumps" and floating bands). The varices shrink as each band closes one, and the path from the coronary vein to the azygos stays one tube end to end. */
export const BANDED_CORD = 0.28;
/** Placed: a host that runs on into the liver and fades there narrows progressively to `tip` of its width, from `from` (a share of the whole host's drawn length, where its fade starts: fades.ts
 *  PLACED_LIVER_FADE_HOST) to its end (the left portal vein: Mohammad, 25 Nov, "taper a bit more and fade earlier"). It starts past the meso-Rex landing and the umbilical vein's root, so both
 *  meet the vein at its full width. Written along the WHOLE host, as its fade is, and given to each piece as the stretch of it that piece covers (tubes.ts `along`), so a row added to the
 *  engine's junction table, which cuts the host into one more piece, cannot move the look: a taper keyed to the last piece began at that piece's first node
 *  instead, and the vein faded before it narrowed. */
export const LIVER_TAPER: Readonly<Record<string, { tip: number; from: number }>> = { PVH_L: { tip: 0.4, from: PLACED_LIVER_FADE_HOST.PVH_L![0] } };
/** The narrowing along its host that piece `id` wears (tubes.ts `along`), or none: the piece's stretch of the host and the taper's start and tip. */
export function liverTaperOf(id: string): AlongTaper | undefined {
  const host = hostOf(id), lt = LIVER_TAPER[host], r = lt && hostRanges(host)[id];
  return lt && r && r[1] > lt.from ? { p: r[0], q: r[1], from: lt.from, tip: lt.tip } : undefined;
}
/** Whether end `e` of vessel `id` is the outer end of its segment (it meets another vessel, not its own other half): true for a vessel that is not in a segment. */
export const outerEnd = (id: string, e: 0 | 1): boolean => { const seg = SEGMENT_OF.get(id); return !seg || (e === 0 ? seg[0] === id : seg[seg.length - 1] === id); };
/** How far strand `i` of `n` has opened at the varix's spread `spr` (coil.ts varixSpreadK: 0.55 for a resting vein to 1 for a full varix), 0 to 1: the strands open one after another (V2, Mohammad 22 Nov), the last of the list first (the bands close the first), each over
 *  45% of the growth, and never all at once; a full varix has them all open, as at rest. The last starts by STRAND_OPEN_LAST of the size (4 mm), so a small varix already shows two columns and a large one (5 mm) three, the third half open
 *  (Mohammad, 25 Nov: "more sensitive to pressure ... thicker with earlier pressure"; it started at 0.55, 4.75 mm, so a large varix showed two). */
export const STRAND_OPEN_LAST = 0.4;
export const strandOpen = (i: number, n: number, spr: number): number => {
  const size = varixSizeOfSpread(spr), start = n > 1 ? STRAND_OPEN_LAST * (1 - i / (n - 1)) : 0;
  return smooth((size - start) / 0.45);
};
/** What of strand `i`'s width is drawn: all of it as far as it has opened (`open`), a banded strand at least a sclerosed cord (`cord`, BANDED_CORD of the strand at the size it is drawn) and nothing more once a band has closed it. */
const strandLive = (banded: boolean, open: number, i: number, bands: number, cord = BANDED_CORD): number => (banded ? Math.max(cord, Math.min(1, Math.max(0, i + 1 - bands)) * open) : 1);
/** whether a vessel beads (varix-bead.js BEAD_SITE): its strands do, and the gastrorenal shunt itself does */
export const beadsOn = (id: string): boolean => !!(BEAD_SITE as Record<string, string>)[id];
import { type AlongTaper, type Buried, type Course, type DenseRings, MAX_TRUNK_RING_TURN_DEG, radiusAtU, ringsForBends, sewnAt, tubularFor } from './tubes.ts';
import { hostOf, piecesOf } from '../anatomy/whole-pieces.ts';

export interface ShapeState { wig: number; spr: number; /** how far the varix's pressure has thickened its strands, 0 to 1 (varixPressRamp, eased) */ prs: number; /** how far the collaterals are recruited, 0 to 1 (the cavernoma's channels grow with it) */ rec: number; /** the varix's beading, 0 to 0.35 (varix-bead.js) */ bead: number; /** the bands on the esophageal varices, eased (band-ease.js) */ bands: number; /** strands drawn (a closed, dotted collateral has none) */ strandsOn: boolean; /** a feeder group's 0 to 1 live share */ live: number; /** the stretch at each end (share of the course, from its start and from its end) that stays as at rest, because a junction skin stands on it: coil.ts `pinCourse`; absent: none */ pin?: Pin }
/** Fundal varices' strands are this much wider than usual trunk shares (Mohammad, 25 Nov: "are small" next to the shunt, so the EUS needle missed): the widest is 4/5 of the gastrorenal shunt. */
export const GV_STRAND_K = 1.6;
export const REST: ShapeState = { wig: 0, spr: 1, prs: 0, rec: 1, bead: 0, bands: 0, strandsOn: true, live: 1 };
/** The shape a junction skin is meshed on at a vessel's end: for a vessel whose seam is held (`pin`), the rest shape with only what still reaches the seam, and its live share (the bands are held off it too: the tube keeps its rest width inside the held stretch, `held` r0, and thins past it); coil, spread, bead, the strands being on or off and the recruitment never do (they are held off the seam, or the end is the same tube whether or not they are on). So the skin neither plans nor rebuilds for them. A vessel with no pin is meshed on its own shape. */
export const seamState = (s: ShapeState | undefined): ShapeState => (!s || !s.pin ? (s ?? REST) : { ...REST, live: s.live, pin: s.pin });

const smooth = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** The course in the scene: x and y by the one linear map; depth is the vessel's tier between, easing over its first and last quarter to the depth of the node it meets, so
 *  joined vessels meet at one depth (a vessel in front and one behind it would otherwise stand apart in a turned view). */
/** The steepest a vessel's depth may change along its course (rise per unit run, about 50 degrees at the steepest point of the ease): a tube diving at the camera is shaded by its normals, not by its colour. */
export const DEPTH_SLOPE_CAP = 1.2;
const to3 = (pts: readonly (readonly [number, number])[], z: number, from?: number, to?: number, shareFrom = 0.25, shareTo = 0.25, through = false, along?: readonly (readonly [number, number])[], depth?: Depth): Vec3[] => {
  // THE APPROVED PLACEMENT: the course has its own depth (anatomy/placed-network.ts), point for point along its rest course, so no tier, no ease to a node and no lift: depth is where the vessel is
  if (depth) return placedTo3(pts, depth, along);
  // (the easing runs over the share of the course's LENGTH, not of its point count: a course whose points are bunched (the umbilical vein's leave-the-wall bend) would otherwise climb to its tier within the bend, a tube
  //  diving at the camera, whose shading is a dark patch (20 Nov, the eyes' crops of 4089d1a))
  // (`along`: the course the depth is spread over, when it is not `pts` itself: a coiling vessel's depth runs along its course AT REST, so a point of it keeps its depth as the course lengthens. Otherwise the coil moved every point's depth, and the held end
  //  of a skinned collateral with it)
  const lenOn = along ?? pts, cum = [0]; for (let i = 1; i < lenOn.length; i++) cum.push(cum[i - 1]! + Math.hypot(lenOn[i]![0] - lenOn[i - 1]![0], lenOn[i]![1] - lenOn[i - 1]![1]));
  const total = cum[cum.length - 1]! || 1;
  // (and a change of depth never runs steeper than DEPTH_SLOPE_CAP: a short course between far tiers eases over more of itself than a quarter)
  const wide = (dz: number, share: number): number => Math.min(0.5, Math.max(share, (1.5 * Math.abs(dz)) / (DEPTH_SLOPE_CAP * len3(total))));
  const sf = from == null ? shareFrom : wide(from - z, shareFrom), st = to == null ? shareTo : wide(to - z, shareTo);
  return pts.map(([x, y], i): Vec3 => {
    const u = cum[i]! / total;
    // (`through`: smooth joins, a vessel that ends in the right atrium: no level of its own, one gentle slope from the depth it starts at to the atrium's)
    if (through && to != null) { const z0 = from ?? z; return [x3(x), y3(y), z0 + (to - z0) * smooth(u)]; }
    const zz = z + (from == null ? 0 : (from - z) * (1 - smooth(u / sf))) + (to == null ? 0 : (to - z) * (1 - smooth((1 - u) / st)));
    return [x3(x), y3(y), zz];
  });
};

/** A course's own depths (the approved placement): `z[i]` at the share `u[i]` of its rest course's length. */
export interface Depth { u: readonly number[]; z: readonly number[] }
const depthCache = new WeakMap<object, Depth>();
/** The depth profile of a placed coil plan, or undefined (today's tiers). */
function depthOf(plan: NetVessel['plan']): Depth | undefined {
  if (!plan || plan.kind !== 'coil' || !plan.z) return undefined;
  let d = depthCache.get(plan);
  if (!d) { d = profile(plan.base, plan.z); depthCache.set(plan, d); }
  return d;
}
const profile = (pts: readonly (readonly [number, number])[], z: readonly number[]): Depth => {
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const L = cum[cum.length - 1]! || 1;
  return { u: cum.map((c) => c / L), z };
};
const zAt = (d: Depth, u: number): number => {
  const U = d.u, n = U.length;
  if (u <= 0) return d.z[0]!;
  if (u >= 1) return d.z[n - 1]!;
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (U[m]! <= u) lo = m; else hi = m; }
  const t = (u - U[lo]!) / ((U[hi]! - U[lo]!) || 1);
  return d.z[lo]! + (d.z[hi]! - d.z[lo]!) * t;
};
function placedTo3(pts: readonly (readonly [number, number])[], d: Depth, along?: readonly (readonly [number, number])[]): Vec3[] {
  const on = along ?? pts;
  // (point for point when the course has the profile's own points (a course at rest, or coiled: a coil moves x and y only), else by the share of the rest course's length)
  if (on.length === d.z.length) return pts.map(([x, y], i): Vec3 => [x3(x), y3(y), d.z[i]!]);
  const u = profile(on, []).u;
  return pts.map(([x, y], i): Vec3 => [x3(x), y3(y), zAt(d, u[Math.min(i, u.length - 1)]!)]);
}
/** Placed: the share of a course each end's taper takes, so the width changes by at most about 4.5% of itself in 0.01 of length (tests/anatomy/smooth.ts `widen`, bar 6%): the smoothstep's steepest slope is 1.5 times its mean. Never under the share asked, never over half. */
export const TAPER_LEN_K = (1.5 * 0.01) / 0.045;
function lengthSpans(pts: readonly Vec3[], t: readonly [number, number], sp: readonly [number, number] | undefined): readonly [number, number] {
  let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1], pts[i]![2] - pts[i - 1]![2]);
  const need = (k: number): number => (L > 0 ? (TAPER_LEN_K * Math.abs(1 - k)) / Math.min(1, k) / L : 0.3);
  const base = sp ?? [0.3, 0.3];
  // (the two together never more than 95% of the course, shared in proportion)
  const s0 = Math.max(base[0], need(t[0])), s1 = Math.max(base[1], need(t[1])), k = s0 + s1 > 0.95 ? 0.95 / (s0 + s1) : 1;
  return [Math.min(0.9, s0 * k), Math.min(0.9, s1 * k)];
}
/** A tributary's course in the scene: its own depths where it has them (the approved placement), else the host's tier plus its `dz`. */
const fanTo3 = (f: { pts: readonly (readonly [number, number])[]; dz?: readonly number[]; zs?: readonly number[] }, z: number): Vec3[] =>
  f.zs ? f.pts.map(([x, y], i): Vec3 => [x3(x), y3(y), f.zs![i] ?? f.zs![f.zs!.length - 1]!]) : f.dz ? to3(f.pts, z).map((p, i): Vec3 => [p[0], p[1], p[2] + f.dz![i]!]) : to3(f.pts, z);

/** The depth each end eases to: none. The pieces of a vessel are cut from one placed course, and every join already meets in 3D (the figure's tiers eased each end to its node's depth). */
function depthEnds(_v: NetVessel): { zf: number | undefined; zt: number | undefined; sf: number; st: number; through: boolean } {
  return { zf: undefined, zt: undefined, sf: END_SHARE, st: END_SHARE, through: false };
}

/** The 3D course of an edge with every end's depth, before any end is fitted to a trunk: what a branch ends on (smooth joins). */
const baseCache = new Map<string, Vec3[]>();
function baseCourse(v: NetVessel): Vec3[] {
  let c = baseCache.get(v.id);
  if (!c) {
    const plan = v.plan!;
    const base = plan.kind === 'coil' ? plan.base : [];
    const d = depthEnds(v);
    c = to3(base, TIER_Z[v.tier], d.zf, d.zt, d.sf, d.st, d.through, undefined, depthOf(plan));
    baseCache.set(v.id, c);
  }
  return c;
}
const nearestOn = (p: Vec3, poly: readonly Vec3[]): { at: Vec3; d: number } => {
  let best = Infinity, at: Vec3 = poly[0]!;
  for (let i = 1; i < poly.length; i++) {
    const a = poly[i - 1]!, b = poly[i]!;
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
    const t = Math.max(0, Math.min(1, (ap[0]! * ab[0]! + ap[1]! * ab[1]! + ap[2]! * ab[2]!) / (ab[0]! ** 2 + ab[1]! ** 2 + ab[2]! ** 2 || 1)));
    const q: Vec3 = [a[0] + t * ab[0]!, a[1] + t * ab[1]!, a[2] + t * ab[2]!], d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    if (d < best) { best = d; at = q; }
  }
  return { at, d: best };
};

/** What a branch's end is fitted to: where it ends, and the trunk's radius, so the tube's collar and cap stay inside it. */
export type { Buried } from './tubes.ts';
/** Smooth joins: a branch's end moves onto the centreline of the trunk it ends on (the nearest of its candidates, if within `ATTACH_REACH` of that trunk's radii), easing back to its course over
 *  its first or last quarter, so no gap shows between its last ring and the trunk's wall; the radius its collar and cap may take is returned, so they never stand out of the trunk's far side. */
export function fitEnds(v: NetVessel, pts: Vec3[]): { pts: Vec3[]; buried: readonly [Buried | null, Buried | null] } {
  const sm = SMOOTH.get(v.id), buried: [Buried | null, Buried | null] = [null, null];
  if (!sm) return { pts, buried };
  if (!isPlain(v)) {
    // a collateral or a shunt keeps its own course (its strands braid along it), but its fillet is never wider than the trunk it ends on
    for (const end of [0, 1] as const) { const r = sm.hostR[end]; if (r && v.flare?.[end]) buried[end] = { max: CEIL * r, d0: 0.5 * r, d1: 0.85 * r, ceil: CEIL * r }; }
    return { pts, buried };
  }
  const out = pts.map((p): Vec3 => [p[0], p[1], p[2]]), n = out.length;
  for (const end of [0, 1] as const) {
    const cands = sm.attach[end];
    if (!cands) continue;
    const p = end ? out[n - 1]! : out[0]!;
    let best: { at: Vec3; d: number; r: number } | null = null;
    for (const id of cands) {
      const h = NETWORK_BY_ID.get(id);
      if (!h || !isPlain(h)) continue;
      const hit = nearestOn(p, baseCourse(h));
      if (!best || hit.d / h.radius < best.d / best.r) best = { at: hit.at, d: hit.d, r: h.radius };
    }
    if (!best || best.d > ATTACH_REACH * best.r) continue;
    // THE JUNCTION IS A FORK (the one construction every junction has, liver-branches.ts): the branch ends on the host's centreline at its OWN width, a little behind the host so the host's wall covers its start, and leaves at its angle. No collar, no
    // buried ring: the outline of the two together is the outline of their union (neighbour.ts), exactly, so there is no pad, knot or broken line where they meet (Mohammad, 20 Nov: "the coronary vein and the SMV SV junctions still suck").
    // (a THIN branch ending at a skinned node is not tucked: the skin owns that join and judges an arm's depth against the host's axis, so a branch tucked two of its own radii behind it was held out of the skin's outline at the host's front wall and the host's ink ran across its mouth: the epigastric vein into the superior cava, Mohammad 22 Nov)
    const skinned = PHASE_2_NODES.has(end ? v.to : v.from) && v.radius < THIN_ARM * best.r;
    const tuck = skinned ? JUNCTION_TUCK_MIN : best.r > v.radius ? Math.max(JUNCTION_TUCK_MIN, Math.min(JUNCTION_TUCK, 0.8 * (best.r - v.radius))) : JUNCTION_TUCK_MIN;
    const delta = [best.at[0] - p[0], best.at[1] - p[1], best.at[2] - p[2] - tuck];
    for (let i = 0; i < n; i++) {
      const u = end ? (n - 1 - i) / Math.max(1, n - 1) : i / Math.max(1, n - 1), w = 1 - smooth(u / END_SHARE);
      if (w <= 0) continue;
      out[i]![0] += delta[0]! * w; out[i]![1] += delta[1]! * w; out[i]![2] += delta[2]! * w;
    }
    buried[end] = null;
  }
  return { pts: out, buried };
}
/** How far behind its host's axis a branch ends (scene units): the host's wall covers the branch's start, as a side branch's does (liver-branches.ts Z_TUCK), but never more than the room the host's width leaves, so the branch's end ball stays inside it. */
export const JUNCTION_TUCK = 0.02;
export const JUNCTION_TUCK_MIN = 0.002;
/** A branch under this share of its host's radius is a thin arm of the host's skin (see fitEnds). */
export const THIN_ARM = 0.5;
const minR = len3(0.35);
const CAV_MEET = 1 / 7;

const restCoils = new Map<string, ReturnType<typeof coilCourses>>();
/** A coiling vessel's courses at rest (no coil, no spread, no pin). */
function restCoil(v: NetVessel): ReturnType<typeof coilCourses> {
  let r = restCoils.get(v.id);
  if (!r) { const p = v.plan as unknown as { base: [number, number][]; coils: boolean }; r = coilCourses(v.id, p.base, p.coils, 0, 1); restCoils.set(v.id, r); }
  return r;
}
const restLens = new Map<string, number[]>();
/** The courses' lengths with the vessel at rest (no coil, no pin), by course: what the held rings of a pinned course are spaced by (tubes.ts `hold`). */
function restLensOf(v: NetVessel, s: ShapeState): number[] {
  const key = `${v.id}|${s.strandsOn ? 1 : 0}|${s.rec.toFixed(2)}`;
  let l = restLens.get(key);
  if (!l) {
    l = coursesOf(v, { ...s, wig: 0, spr: 1, bead: 0, pin: undefined }).map((c) => new CatmullRomCurve3(c.pts.map((p) => new Vector3(p[0], p[1], p[2]))).getLength());
    restLens.set(key, l);
  }
  return l;
}
/** A pinned vessel's courses carry their rest length and the held share at each end, so the tube spaces its rings from the ends as at rest (tubes.ts `hold`). */
function held(v: NetVessel, s: ShapeState, cs: Course[]): Course[] {
  const lens = restLensOf(v, s), [a, b] = s.pin!;
  // (the bands thin a course everywhere, so inside the held stretch the width stays as at rest: the seam, and the skin on it, never see a band)
  const r0 = BANDED.has(v.id) && s.bands > 0 ? coursesOf(v, { ...s, bands: 0, pin: undefined }).map((c) => c.radius) : null;
  return cs.map((c, i) => ({ ...c, hold: { len: lens[i] ?? lens[0]!, a, b, ...(r0 && r0[i] != null ? { r0: r0[i] } : {}) } }));
}

// THE BEND FLOOR (bend.ts): a course bends no tighter than BEND_MIN_R radii of its tube. The plan's hooks and depth dives are faired here, once per course (a clear course is returned as it was).
// A coiling vessel's course moves with the wiggle, so only its ends are faired, and by the displacement the fairing gives its course AT REST (the same at every wiggle: the held ends under a skin, and the skin's own rest course, agree).
/** The courses faired: the surgical shunts, which the owner reported (S_PC 0.7, S_MC 0.8, S_DSR 0.9 radii by the spline). The nine other courses under the floor (hepatic veins, C5, C6, the strands) stay as they were: the junction tables read their exact places (a collateral's landing on the azygos, tests/shunt-ends.test.ts), so they need a plan of their own. */
export const FAIRED: ReadonlySet<string> = new Set(['S_PC', 'S_MC', 'S_DSR']);
let unfaired = false;
const fairCache = new Map<string, { sig: string; pts: Vec3[] }>();
const fairDelta = new Map<string, { n: number; d: Vec3[] } | null>();
const FAIR_ENDS_R = 12;
const sigOf = (p: readonly Vec3[]): string => { let a = 0, b = 0, c = 0; for (let i = 0; i < p.length; i++) { const w = i + 1; a += p[i]![0] * w; b += p[i]![1] * w; c += p[i]![2] * w; } return `${p.length}|${a}|${b}|${c}`; };
/**
 * The last points of the vein a faired course runs on from (the plain vein that ends at its start node and points the way it
 * leaves: the splenic vein into the Warren shunt), for the joint's bend (bend.ts blendLead); none when no vein does. That vein
 * is not faired itself, so there is no recursion.
 */
function runOnTail(v: NetVessel): readonly Vec3[] {
  let best: readonly Vec3[] = [], bestDot = 0.5;
  const first = v.pts[0], next = v.pts.find((q, i) => i > 0 && Math.hypot(q[0] - v.pts[0]![0], q[1] - v.pts[0]![1]) > 1e-6);
  if (!first || !next) return best;
  for (const o of NETWORK) {
    if (o.id === v.id || o.to !== v.from || o.kind !== 'vein' || FAIRED.has(o.id)) continue;
    const c = coursesOf(o, REST)[0]?.pts as Vec3[] | undefined;
    if (!c || c.length < 3) continue;
    const e = c[c.length - 1]!, a = c[Math.max(0, c.length - 4)]!, tx = e[0] - a[0], ty = e[1] - a[1], sx = next[0] - first[0], sy = next[1] - first[1];
    const dot = (tx * sx + ty * sy) / ((Math.hypot(tx, ty) * Math.hypot(sx, sy)) || 1);
    if (dot > bestDot) { bestDot = dot; best = c; }
  }
  return best;
}
function fairMain(v: NetVessel, m: Vec3[], coils: boolean): Vec3[] {
  const R = v.radius;
  if (unfaired || !(R > 0) || !FAIRED.has(v.id)) return m;
  if (!coils) {
    const sig = sigOf(m), hit = fairCache.get(v.id);
    if (hit && hit.sig === sig) return hit.pts;
    const tail = runOnTail(v), pts = fairBends(blendLead(smoothRun(m, tail, R), tail, R), R);
    fairCache.set(v.id, { sig, pts });
    return pts;
  }
  let dl = fairDelta.get(v.id);
  if (dl === undefined) {
    unfaired = true;
    let rest: Vec3[] | undefined;
    try { rest = coursesOf(v, REST)[0]?.pts as Vec3[] | undefined; } finally { unfaired = false; }
    const f = rest ? fairBends(rest, R, FAIR_ENDS_R * R) : undefined;
    dl = rest && f && f !== rest ? { n: rest.length, d: f.map((q, i): Vec3 => [q[0] - rest![i]![0], q[1] - rest![i]![1], q[2] - rest![i]![2]]) } : null;
    fairDelta.set(v.id, dl);
  }
  return dl && dl.n === m.length ? m.map((q, i): Vec3 => [q[0] + dl!.d[i]![0], q[1] + dl!.d[i]![1], q[2] + dl!.d[i]![2]]) : m;
}

/** The courses (the vessel's own first) at `s`; a divided vein's own course carries its dense rings at the cut end (`denseRingsOf`). */
export function coursesOf(v: NetVessel, s: ShapeState): Course[] {
  const cs = coursesOfRaw(v, s), dn = denseRingsOf(v);
  return dn && cs.length ? [{ ...cs[0]!, dense: dn }, ...cs.slice(1)] : cs;
}

/** How far apart (figure units) the rings of a divided vein's stump stand: the splenic stump's spacing since 22 Nov (twelve to each of a coil's usual rings, tubularFor's 30 a scene unit at room
 *  1: 0.83 units, seven over
  *  its round end). Only the stump's stretch is built that dense (Mohammad, 5 Dec: "dense rings only near the tie"): the coronary vein, a long thin coil, at that spacing end to end was 427
  *  rings and a 6 ms reshape. */
export const STUMP_RING_STEP = UNITS_PER_SCENE / (30 * 12);
const denseMemo = new Map<string, DenseRings | null>();
/** The dense rings of a divided vein's own course (tubes.ts `dense`): from its cut end, the stretch to a pinch and a width past its tie (divide.ts divideOf), at STUMP_RING_STEP; null for any
 *  other vessel.
 *  Read on its course at rest, so the rings never move with a coil. */
export function denseRingsOf(v: NetVessel): DenseRings | null {
  if (denseMemo.has(v.id)) return denseMemo.get(v.id)!;
  const e = DIVIDED.find(([, vein]) => vein === v.id), dv = e ? divideOf(e[0], v.id) : null;
  let out: DenseRings | null = null;
  if (e && dv) {
    const was = smoothJoinsOn();
    setSmoothJoins(false);
    const c = (() => { try { return coursesOfRaw(v, REST)[0]; } finally { setSmoothJoins(was); } })();
    let len = 0;
    if (c) for (let i = 1; i < c.pts.length; i++) len += Math.hypot(c.pts[i]![0] - c.pts[i - 1]![0], c.pts[i]![1] - c.pts[i - 1]![1], c.pts[i]![2] - c.pts[i - 1]![2]);
    const units = len * UNITS_PER_SCENE, D = Math.min(units, dv.tie + 2 * PINCH_W + 2 * v.radius * UNITS_PER_SCENE);
    if (units > 0) out = { end: e[2], d: D / units, n: Math.ceil(D / STUMP_RING_STEP) };
  }
  denseMemo.set(v.id, out);
  return out;
}

function coursesOfRaw(v: NetVessel, s: ShapeState): Course[] {
  const plan = v.plan!, z = TIER_Z[v.tier];
  if (plan.kind === 'coil') {
    // the bands: each one closes a channel of the varices' plexus (strand i is live while the count is under i + 1) and the rest shrink (stage-tubes.js widthWrites: 0.14 a band, to four)
    const banded = BANDED.has(v.id), rad = banded ? v.radius * (1 - 0.14 * Math.min(4, s.bands)) : v.radius;
    // (the varices' strands are thicker the bigger the varix: its size rides on the eased spread, so it eases with it and costs no build of its own)
    const thickK = banded ? varixThickK(varixSizeOfSpread(s.spr)) * varixPressK(s.prs) : 1, thick = banded ? VARIX_THICK * thickK : 1;
    // (a closed strand is a cord of one width whatever the varix's size or pressure: BANDED_CORD of the full strand's width, so the thickening never thins a cord)
    const cord = BANDED_CORD * (banded ? varixThickK(1) / thickK : 1);
    // (the strands round the oesophagus lie their drawn radius out from its wall (the width built, the shader's swell at the varix's size and half the bead), so they touch it at every size: never in it, never off it)
    const wallGap: WallGap | undefined = WRAP.has(v.id) ? (i, n, k) => {
      const vsz = varixSizeOfSpread(s.spr), live = strandLive(banded, FAN_IDS.has(v.id) ? strandOpen(i, n, s.spr) : 1, i, s.bands, cord);
      return Math.max(minR, rad * k * thick) * live * widthSwell(v.widthKind, v.baseD, varixDOfSize('VAR', vsz)) * (1 + 0.5 * s.bead);
    } : undefined;
    const coiled = coilCourses(v.id, plan.base as [number, number][], plan.coils, s.wig, s.spr, s.pin, wallGap);
    const { main } = coiled;
    let { strands } = coiled;
    if (v.id === 'C8') {
      // the cavernoma: channels in the frame of the clotted trunk (its two pieces), grown with the recruitment, each whole and joined at both ends
      const trunk = piecesOf('PV_TRUNK').map((id) => (NETWORK_BY_ID.get(id)!.plan as unknown as { base: [number, number][] }).base);
      const ch = cavChannels(trunk, main);
      // (each channel is drawn in the frame of the trunk, so its ends lay across the trunk's width and their round caps stood out of its side as a knot: they ease onto the vessel's own course over the last
      // seventh at each end, where the channels meet the portal vein and the hepatic hilum, so all of them run into the trunk's centre there and the trunk covers the joins; Mohammad, 20 Nov: "a knotted, capped lump")
      const meet = (pts: readonly (readonly [number, number])[]): [number, number][] => pts.map((p, j): [number, number] => {
        const u = j / Math.max(1, pts.length - 1), e = Math.min(u, 1 - u) / CAV_MEET, w = e >= 1 ? 1 : smooth(e), m = main[Math.min(main.length - 1, j)]!;
        return [m[0] + (p[0] - m[0]) * w, m[1] + (p[1] - m[1]) * w];
      });
      strands = ch.map((pts, i) => { const g = cavGrowth(i, s.rec); return { pts: relax2(meet(pts), 60), k: CAV[i]!.k * g, ph: 0, live: Math.min(1, g * 4) }; });   // (grown whole and joined at both ends; its opacity over its first quarter: here its width)
    }
    const de = depthEnds(v), zf = de.zf, zt = de.zt;
    const atRest = restCoil(v);
    const depth = depthOf(plan);
    let m = to3(main, z, zf, zt, de.sf, de.st, de.through, atRest.main, depth);
    // smooth joins: a branch's end onto its trunk, the ends' widths and caps by the pairs (smooth-joins.ts); off, the course is the plain rule's own
    const sj = smoothJoinsOn() ? SMOOTH.get(v.id) : undefined;
    let buried: readonly [Buried | null, Buried | null] | undefined;
    if (sj) { const f = fitEnds(v, m); m = f.pts; buried = f.buried; }
    if (smoothJoinsOn()) m = fairMain(v, m, plan.coils === true);
    // the varices bead by their size: every strand, and the gastrorenal shunt itself (varix-bead.js)
    const lambda = beadLambda(v.id) as number, beads = s.bead > 0 && beadsOn(v.id);
    // (a vein that branches is one tube from its root to the tip of its through branch: it narrows gently to TIP of its width over its whole length, has no cap at its tip and fades to nothing there; its side branch starts inside it)
    const cut = cutEnd(v.id);
    let taper = sj ? sj.taper : v.taper, taperSpan = sj?.taper ? sj.span : undefined, capless = sj ? sj.joined : v.joined;
    if (cut != null) {
      const t: [number, number] = [taper?.[0] ?? 1, taper?.[1] ?? 1], sp: [number, number] = [taperSpan?.[0] ?? 0.3, taperSpan?.[1] ?? 0.3];
      t[cut] = TIP; sp[cut] = 1; taper = t; taperSpan = sp;
      if (capless) { const cl: [boolean, boolean] = [capless[0], capless[1]]; cl[cut] = false; capless = cl; }
    }
    const along = liverTaperOf(v.id);
    // (a surgical shunt sewn onto a vein narrows to the host's caliber at that end, sinks inside its wall and flares at its heel)
    if (sj && NARROWS_INTO_NEIGHBOUR(v) && !sj.taper) { const n0 = narrowTo(v, 0), n1 = narrowTo(v, 1); if (n0 < 1 || n1 < 1) taper = [Math.min(taper?.[0] ?? 1, n0), Math.min(taper?.[1] ?? 1, n1)]; }
    const sewn = shuntEnds(v.id);
    if (sewn) taper = [Math.min(taper?.[0] ?? 1, endShare(sewn[0], rad)), Math.min(taper?.[1] ?? 1, endShare(sewn[1], rad))];
    // (the paraumbilical vein ends in the caput's hub, where the fan's roots start: it narrows over its last stretch to the widest root, so one round hub of their width, not a ball wider than every tube that leaves it)
    if (v.id === 'C3') { const hub = hubRootRadius(s); if (hub > 0 && rad > 0) taper = [taper?.[0] ?? 1, Math.min(taper?.[1] ?? 1, Math.min(1, hub / rad))]; }
    // (THE BANDS NARROW THE SEGMENT, NOT ITS HANDOVERS: the coronary vein and the azygos are not banded, so the end of the segment that meets one keeps the width it meets it at, however many bands there are, and the strands' ends too: a band-narrowed end
    //  met the coronary vein at 0.44 of its width and left its square cut end showing, Mohammad, 22 Nov: "coronary vein into varices look not welded". The station inside the segment narrows with both halves, as before.)
    if (banded && rad > 0 && rad < v.radius) for (const e of [0, 1] as const) if (outerEnd(v.id, e) && !(s.pin && s.pin[e] > 0)) {   // (a held end, under a skin, already keeps its rest width: `held`)
      const t: [number, number] = [taper?.[0] ?? 1, taper?.[1] ?? 1]; t[e] *= v.radius / rad; taper = t; }
    // (a width change eases over a LENGTH, not a share: at least TAPER_LEN_K of the change, so a short piece or a long narrowing never steps (Mohammad, 24 Nov: "a radius that tapers over a length, never a step"))
    if (taper && cut == null) taperSpan = lengthSpans(m, taper, taperSpan);
    const flare = sj && isPlain(v) && v.flare ? ([sj.attach[0] ? null : v.flare[0], sj.attach[1] ? null : v.flare[1]] as const) : v.flare;
    // lint-ok unsafe-cast: the two free ends as the course's pair, the cast this line has always made
    const cutFree = cut != null && sj ? ([sj.free?.[0] && cut !== 0, sj.free?.[1] && cut !== 1] as unknown as typeof sj.free) : sj?.free;
    const point = sj && !fadeOf(v.id, v.tone === 'artery') ? cutFree : undefined;
    const bead = beads && v.id === 'C5' ? { b: s.bead, ph: 0.9, u0: 0, lambda: BEAD_LAMBDA_FUNDAL as number, len: lenPlane(main) } : undefined;
    const own: Course = { pts: m, radius: rad, taper, taperSpan, ...(along ? { along } : {}), flare, ...(sewn ? { sewn } : {}), capless, clamp: buried, point, bead };
    // a varix is its few strands, each running whole from the vessel that feeds it to the one that drains it: the trunk's own tube, a solid fill the width of the bundle, is not drawn while
    // they are (Mohammad, 20 Nov: "what's that red mesh"); each strand widens to the trunk's width at its two ends, so it meets the vessels there without a step
    const bundle = s.strandsOn && strands.length > 0 && v.kind === 'collateral';   // (the cavernoma too: its trunk tube showed as a hard violet block where the clot does not cover the portal vein)
    if (bundle) own.radius = 0;
    // (strands that wind round one axis meet on it: their union at a gathered end is one strand wide, so each is the trunk's whole width there; strands that part at once share it, coil.ts WEAVE)
    const gathered = WEAVE[v.id] ? 1 : strands.length;
    const fit = bundle && FAN_IDS.has(v.id);
    // a strand's course into the scene, on its rest course's depth (the live strands, and for the fan below the same strands at rest)
    const strand3 = (c: { pts: readonly (readonly [number, number])[]; dz?: readonly number[] }, i: number): Vec3[] =>
      to3(c.pts as [number, number][], z, zf, zt, de.sf, de.st, de.through, atRest.strands[i]?.pts ?? (depth ? atRest.main : undefined), depth).map((p, j): Vec3 => (c.dz ? [p[0], p[1], p[2] + len3(c.dz[j] ?? 0)] : p));
    const gvK = v.id === 'C2' ? GV_STRAND_K : 1;
    const out = [own, ...strands.map((c, i) => {
      if (!s.strandsOn) return own;
      // (the strands open one after another as the varix grows and close one after another as it shrinks: the strand the bands close first is the last to open; a banded one stays a cord, whatever its size)
      const open = fit ? strandOpen(i, strands.length, s.spr) : 1;
      const live = strandLive(banded, open, i, s.bands, cord) * (c.live ?? 1);
      return {
        pts: strand3(c, i), radius: Math.max(minR, rad * c.k * thick * gvK) * live,   // (0: a channel not yet grown draws none of it; a strand a band has closed is a thin cord, BANDED_CORD)
        // THE CAVERNOMA'S CHANNELS end in a tip, not in a widened, collared, round-capped end: six channels each opened out to the whole C8 width (and a collar, and a ball) where they all meet at the node stood as a faceted star of overlapping
        // ends, a hub the trunk did not cover once it was narrowed or clotted (Mohammad, 20 Nov: "the collaterals fan out from faceted star hubs"). Each narrows to a fine point over its last few radii, so the bundle runs together into the vein
        // at the node (the same free-end taper every other tube's end has, tubes.ts `point`), and nothing is a ball.
        // each strand's two ends are sewn onto the host as the trunk's would be (shunt-ends.ts: narrowed to the host's width above, sunk and flared here); the cavernoma's channels end in a point instead
        ...(bundle && v.id !== 'C8' && own.sewn ? { sewn: own.sewn } : {}),
        ...(bundle && v.id === 'C8' ? { taper: undefined, taperSpan: undefined, flare: undefined, capless: [false, false] as const, clamp: undefined, point: undefined } : {}),   // (placed: the channels end on the trunk's own centreline, inside it, round-capped: a point is a width that falls to nothing in a few hundredths, a step the smooth bar does not pass)
        // (the ends keep the trunk's calibre however far a strand has closed (banded, or not yet open): a cord that met its trunk at the cord's own width left a step at the station of the one segment, where the azygos' drain begins at its full width)
        ...(bundle && v.id !== 'C5' && v.id !== 'C8' ? { taper: [(own.taper?.[0] ?? 1) / (c.k * thick * gvK * Math.max(live, 0.05)) * bundleShare(own.sewn?.[0], gathered), (own.taper?.[1] ?? 1) / (c.k * thick * gvK * Math.max(live, 0.05)) * bundleShare(own.sewn?.[1], gathered)] as const, taperSpan: fit ? FAN_SPAN : own.taperSpan ?? ([0.3, 0.3] as const), flare: own.flare, capless: own.capless, clamp: own.clamp } : {}),
        bead: beads && v.id !== 'C5' ? { b: s.bead, ph: c.ph * 1.7, u0: (STRAND_FROM_BASE as Record<string, number>)[v.id] ?? 0, lambda, len: lenPlane(c.pts) } : undefined,
      };
    })];
    // a strand end that lands on a host's wall and does not leave the node as one bundle (which a junction skin welds) fans out along the host (strand-fan.ts): the strands no longer pile into one point inside it
    if (bundle && v.id !== 'C8' && v.id !== 'C5' && strands.length > 1) fanStrandEnds(v, out, atRest.strands.length === strands.length ? atRest.strands.map(strand3) : null);
    return s.pin && (s.pin[0] > 0 || s.pin[1] > 0) ? held(v, s, out) : out;
  }
  // a fan: each tributary's width is the host's times the group's share and its own (at least 1.2 units), thinner while the group is only part on
  const fan = plan.list.map((f) => ({ ...(f.taper ? { taper: f.taper, taperSpan: f.taperSpan ?? ([0.3, 0.9] as const) } : {}), ...(f.join != null ? { capless: (f.join === 0 ? [true, false] : [false, true]) as readonly [boolean, boolean] } : {}), pts: fanTo3(f, z), radius: len3(Math.max(0.35, Math.max(1.2, plan.hostW * plan.cfgK * f.k * (f.atEnd && smoothJoinsOn() ? SMOOTH.get(v.host)?.taper?.[1] ?? 1 : 1) * (plan.when ? 0.5 + 0.5 * s.live : 1)) / 2)) }));
  return withFanJoints(fan);
}

/** The strands (courses 1.. of `out`) of a braid fanned at each end that lands on a host and is no bundle: the width a strand has at the host's wall sets how far apart they land. Rewrites the courses' points.
 *  Whether an end fans, and the order the strands land in across the host, are read on the strands AT REST (`rest`: the same strands with no coil and no spread), so they hold while a coil eases: read on the live strands, two
 *  that came in side by side swapped ranks as the coil grew and each jumped a FAN_PITCH across the host between two frames, a pop no blend of key frames can follow (root cause of C7 at coil 1.9 lying 0.98 radii off the blend of
 *  its key frames, between coil 2.25 and 2.375). At rest nothing changes: the rest strands are the live ones. */
function fanStrandEnds(v: NetVessel, out: Course[], rest: readonly (readonly Vec3[])[] | null): void {
  const cs = out.slice(1), judge = rest ?? cs.map((c) => c.pts as Vec3[]);
  for (const end of [0, 1] as const) {
    const e = out[0]!.sewn?.[end];
    if (!e?.dir || leaveAsBundle(judge, end, v.radius)) continue;
    let r = 0;
    for (const c of cs) {
      let len = 0; for (let i = 1; i < c.pts.length; i++) len += Math.hypot(c.pts[i]![0] - c.pts[i - 1]![0], c.pts[i]![1] - c.pts[i - 1]![1], c.pts[i]![2] - c.pts[i - 1]![2]);
      const d = Math.min(len * 0.5, e.hostR), u = end ? 1 - d / len : d / len;
      r = Math.max(r, radiusAtU(c, u, len) * sewnAt(e, end, d));
    }
    const order = fanOrder(judge, end, e.dir, r);
    if (!order) continue;
    const fanned = fanEnd(cs.map((c) => c.pts as Vec3[]), end, e.dir, r, order);
    cs.forEach((c, i) => { c.pts = fanned[i]!; });
  }
}

/** The share of the trunk's width each of `n` strands takes at an end that is sewn onto a host: they all land on one point, so together (not each) they make the trunk's width there (n strands of 1/sqrt(n) of it have its area); at an end that is not sewn each still meets the vessel at the trunk's full width, as before. */
export const bundleShare = (sewn: unknown, n: number): number => (sewn && n > 1 ? 1 / Math.sqrt(n) : 1);

/** The widest root of the caput's fan at full growth (the courses that start where no other ends): what the paraumbilical vein narrows to at the hub. */
function hubRootRadius(s: ShapeState): number {
  const fan = NETWORK_BY_ID.get('C3~F:caput');
  if (!fan) return 0;
  const cs = coursesOf(fan, { ...s, live: 1 });
  let r = 0;
  cs.forEach((c) => { if (c.lens && c.lens[0] === 0) r = Math.max(r, c.radius); });
  return r;
}

/** A tree of tributaries (the caput's fan): each course wears the stretch of the host's colour ramp its place gives it (no colour step at a fork), and only the widest end at a point keeps its cap (one round hub). */
function withFanJoints(courses: Course[]): Course[] {
  if (courses.length < 2) return courses;
  const lens = fanLensRanges(courses), caps = fanCaps(courses), tips = fanTips(courses);
  return courses.map((c, i) => {
    const cl = c.capless, capless: readonly [boolean, boolean] = [(cl?.[0] ?? false) || !caps[i]![0], (cl?.[1] ?? false) || !caps[i]![1]];
    // (a free tip narrows to a point and eases to transparent over the last of its course: it thins out of sight, it never ends in a stub)
    return { ...c, ...(lens[i] ? { lens: lens[i]! } : {}), ...(capless[0] || capless[1] ? { capless } : {}), ...(tips[i] && lens[i] ? { tipFade: FAN_TIP_FROM, point: [false, true] as const } : {}) };
  });
}

/** A collateral is drawn by its STRANDS (the trunk's own tube is not drawn while they are), and on the Circuit's map every strand is carried by the ONE map course: three tubes laid over one another. Built with the few rings the body needs (a strand of C4: 77 on 1250 map units) each cut the
 *  corner of that course (a 16 unit arc) its own way, three different zig-zags over one bend with stray ink where their chords crossed (Mohammad, 22 Nov: the rectal and retroperitoneal bends). A strand is built with this many times the rings the map asks of the trunk (24 to a scene unit, circuit/geometry.ts
 *  slicesFor, 6.4 map units a ring): a ring every 3 map units or less, so a corner is 8 rings or more of arc. The trunk's own count is left as it was: the junction skins are meshed on it (the meshes depend on where its rings lie), and a skin's strand arms (braid-arm.ts) take the strands' count from here. */
export const STRAND_RING_K = 2.2;
/** The rings a beaded strand has to each bead (its period): the knot is a sine over its period and is drawn in rings, so it needs enough of them to be round. */
export const BEAD_RINGS = 10;
/** The most rings a strand is built with. */
export const STRAND_RINGS_MAX = 600;

/** The tube segments each course is built with, fixed at rest so a coil changes positions and never the vertex count. */
export function tubularOf(v: NetVessel, minFirst = 0): number[] {
  // (always counted on the plain rule's courses, so the vertex count never depends on the smooth-joins switch: a toggle rewrites the tubes in place, VesselObject.reshape)
  const was = smoothJoinsOn();
  setSmoothJoins(false);
  const rest = (() => { try { return coursesOf(v, REST); } finally { setSmoothJoins(was); } })(), plan = v.plan!;
  return rest.map((c, i) => {
    let len = 0;
    for (let i = 1; i < c.pts.length; i++) len += Math.hypot(c.pts[i]![0] - c.pts[i - 1]![0], c.pts[i]![1] - c.pts[i - 1]![1], c.pts[i]![2] - c.pts[i - 1]![2]);
    const room = plan.kind === 'coil' && !(plan.coils || plan.strands) ? 1 : 2, dn = i === 0 ? c.dense : undefined;
    // (a divided vein's stump stretch is built dense, the rest of it at the usual spacing: denseRingsOf)
    const own = dn ? dn.n + (dn.d < 1 ? Math.max(4, Math.round(len * (1 - dn.d) * 30 * room)) : 0) : tubularFor(len, room);
    return Math.max(i === 0 ? minFirst : Math.min(STRAND_RINGS_MAX, Math.ceil(minFirst * STRAND_RING_K)), own);
  });
}
/**
 * The rings the body tubes of a vessel are built with (the scene, shape-track.ts, the Circuit's map): `tubularOf`, and more on a strand.
 * A tight bend of a strand gets the rings that round it (tubes.ts ringsForBends), and a beaded one BEAD_RINGS to each bead
 * (a bead had 4 to 6 rings and its flank stood in one: tests/catheter-ring-turns.test.ts). The trunk keeps its count, as a junction skin is meshed on it, unless a bend of it
 * would show a corner (tubes.ts MAX_TRUNK_RING_TURN_DEG).
 * A skin's strand arms (braid-arm.ts) keep `tubularOf`'s counts, as a ring count that moves a skin is a skin that no longer welds.
 */
export function bodyTubularOf(v: NetVessel, minFirst = 0): number[] {
  const base = tubularOf(v, minFirst);
  const rest = coursesOf(v, REST), beaded = base.length > 1 && beadsOn(v.id) ? coursesOf(v, { ...REST, bead: BEAD_MAX }) : null;
  return base.map((n, i) => {
    // (the trunk: its own count, unless a bend would show a corner, MAX_TRUNK_RING_TURN_DEG)
    if (i === 0) return ringsForBends(rest[0]!.pts, rest[0]!.radius, n, MAX_TRUNK_RING_TURN_DEG);
    const bd = beaded?.[i]?.bead;
    return ringsForBends(rest[i]!.pts, rest[i]!.radius, bd ? Math.max(n, Math.ceil((bd.len / bd.lambda) * BEAD_RINGS)) : n);
  });
}
/** A rest course relaxed (Laplacian, ends held): the cavernoma's channels, wound in the trunk's frame, bend no tighter than the vessels they join. */
function relax2(p: readonly (readonly [number, number])[], iters: number): [number, number][] {
  let D = p.map((q): [number, number] => [q[0], q[1]]);
  for (let it = 0; it < iters; it++) D = D.map((q, i): [number, number] => (i === 0 || i === D.length - 1 ? q : [0.25 * D[i - 1]![0] + 0.5 * q[0] + 0.25 * D[i + 1]![0], 0.25 * D[i - 1]![1] + 0.5 * q[1] + 0.25 * D[i + 1]![1]]));
  return D;
}

/** The generated sewn ends (here, not shunt-ends.ts: made from these courses at rest, read back by them for taper and flare; one module, no cycle, docs/layers.md): every non-permanent
 *  end on a permanent wall (`sewnEndAt`), once per join mode; a course asked for while it is built gets the table as it stands. */
const generated = new Map<boolean, Map<string, readonly [ShuntEnd | null, ShuntEnd | null]>>();
let building = false;
function generatedRows(): Map<string, readonly [ShuntEnd | null, ShuntEnd | null]> {
  const mode = smoothJoinsOn(), hit = generated.get(mode);
  if (hit) return hit;
  const out = new Map<string, readonly [ShuntEnd | null, ShuntEnd | null]>();
  if (building) return out;
  building = true;
  try {
    const hosts = NETWORK.filter(isPermanent).map((h): HostAxis => ({ pts: coursesOf(h, REST)[0]!.pts as readonly SkinVec3[], radius: h.radius }));
    for (const v of NETWORK) {
      if (isPermanent(v) || v.feeder || v.id.includes('~F') || ROWS[v.id]) continue;
      const pts = coursesOf(v, REST)[0]?.pts as readonly SkinVec3[] | undefined;
      const e = pts ? endProfileFor(pts, hosts) : null;
      if (e) out.set(v.id, e);
    }
    generated.set(mode, out);
  } finally { building = false; }
  return out;
}

/** The two ends of a vessel drawn sewn onto a host (the Warren and portocaval rows, then every other end on a wall), or null for a vessel that has none. */
export function shuntEnds(id: string): readonly [ShuntEnd | null, ShuntEnd | null] | null {
  const row = ROWS[id], own = NETWORK_BY_ID.get(id);
  if (!row) return own ? generatedRows().get(id) ?? null : null;
  if (!own) return null;
  const end = (i: 0 | 1): ShuntEnd | null => {
    let r = 0;
    for (const h of row.hosts[i]) r = Math.max(r, NETWORK_BY_ID.get(h)?.radius ?? 0);
    if (!(r > 0)) return null;
    // (only the end inside a host is narrowed further and flared: SIDE_INSIDE, or SINK's own)
    // (a sink end's flare never takes the tube wider than the host it is sewn into: the portocaval heel stood 1.25 times the cava's width, a bulge at the join)
    const flared = row.flare && i === 1 && (row.inside[i] || !!row.sink);
    return { hostR: r, inside: row.inside[i], sink: !!row.sink && i === 1, flare: flared, ...(i === 1 && (row.sink || row.inside[i]) ? { capped: true as const } : {}) };
  };
  const a = end(0), b = end(1);
  return a || b ? [a, b] : null;
}
/** One end of a vessel as it is sewn (`shuntEnds`), or null: the profile every tube and seam reads, the Circuit asks `endProfileFor` for a path of its own. */
export const endProfile = (id: string, end: 0 | 1): ShuntEnd | null => shuntEnds(id)?.[end] ?? null;

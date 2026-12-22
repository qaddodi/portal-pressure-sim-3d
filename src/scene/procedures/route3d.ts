// A route in the scene: the route (route.ts, figure world units) carried by the one linear map of figure-frame.ts, with a depth for each sample from the tier of the vessel it runs in, so a
// device sits exactly where the vessel it travels is and stays registered with it as the figure turns. Lengths stay in figure units (`d` below is a length along the route
// in those units, `u` is a share), radii and positions are scene units.
import { Vector3 } from '../math/plain3.ts';
import { NETWORK_BY_ID, type NetVessel } from '../vessels/network.ts';
import { REST, coursesOf } from '../vessels/shape.ts';
import { smoothJoinsOn } from '../vessels/join-mode.ts';
import { TIER_Z, UNITS_PER_SCENE, x3, y3 } from '../figure-frame.ts';
import { type Route, type RoutePart, catheterRadius, routeAt, routeOf } from './route.ts';
import { type Course, radiusAtU } from '../vessels/tubes.ts';
import { widthSwell } from '../vessels/live-width.ts';
import { drawnWidthD } from '../../engine/tract-override.ts';
import { indexOf } from '../../engine/vessel-data.ts';
import { liveWidest, liveShapeVersion } from '../vessels/live-shape.ts';
import { DEVICE_BEND_RADII, limitBend, limitBendSteps, type V3 } from '../devices/bend-path.ts';
import { nearBound, nearestSeg, segRuns, type SegRuns } from './segment-near.ts';

/** The longest a prepare step of the narrowed path runs (ms, checked between passes; a count of passes was 1 ms on the TIPS route and 6 to 13 ms on the BATO's: nightly 18 Dec). */
const PREPARE_STEP_MS = 1.5;

// (one map per join mode, read by id: no key string is built per lookup, as these are asked for every sample of every pass of a live catheter path)
const linesBy = { true: new Map<string, SegRuns>(), false: new Map<string, SegRuns>() };
/** The centreline the vessel's tube is built on (shape.ts coursesOf at rest: depth eased to its nodes, ends fitted to their trunks with smooth joins); a fan of tributaries has none, so its own points. */
function centreline(id: string): SegRuns | null {
  const lines = smoothJoinsOn() ? linesBy.true : linesBy.false, hit = lines.get(id);
  if (hit) return hit;
  const v: NetVessel | undefined = NETWORK_BY_ID.get(id);
  if (!v) return null;
  const c = segRuns(v.plan ? coursesOf(v, REST)[0]?.pts ?? v.pts : v.pts);
  lines.set(id, c);
  return c;
}
/** The nearest point of vessel `id`'s own 3D centreline (the course its tube is built on, z included, read now so a changed course is followed) to (x, y, z), and the distance. */
export function nearestOnCourse(id: string, x: number, y: number, z: number): { x: number; y: number; z: number; dist: number } | null {
  const c = centreline(id);
  // (the first segment in order at the least distance, as a scan of every segment finds it: segment-near.ts)
  const h = c ? nearestSeg(c, x, y, z) : null;
  return h ? { x: h.x, y: h.y, z: h.z, dist: h.dist } : null;
}
/** A vessel as it is DRAWN: the course its tube is built on and the tube's radius along it (its own, end tapers and buried ends included: tubes.ts radiusAtU), so a device can be held inside what is on the screen and not inside the
 *  vessel's nominal width (a branch's first stretch is drawn narrower where it meets its trunk). */
interface Drawn { pts: readonly (readonly [number, number, number])[]; cum: number[]; len: number; course: Course; runs: SegRuns; widest: number }
/** The most a course's drawn radius reaches anywhere (radiusAtU): its radius times its end tapers where they widen (each eases between its share and 1, and two that overlap multiply at
 *  most); the narrowing along its host, a buried end and a pointed end only narrow it. Never under drawnShare's floor. */
const widestOf = (c: Course): number => Math.max(c.radius * Math.max(1, c.taper?.[0] ?? 1) * Math.max(1, c.taper?.[1] ?? 1), 1e-6);
const drawnBy = { true: new Map<string, Drawn | null>(), false: new Map<string, Drawn | null>() };
function drawnOf(id: string): Drawn | null {
  const drawnKept = smoothJoinsOn() ? drawnBy.true : drawnBy.false, hit = drawnKept.get(id);
  if (hit !== undefined) return hit;
  const v = NETWORK_BY_ID.get(id);
  let out: Drawn | null = null;
  if (v?.plan) {
    const cs = coursesOf(v, REST);
    let c = cs[0]!;
    for (const x of cs) if (x.radius > c.radius) c = x;
    if (c.pts.length >= 2 && c.radius > 0) {
      const cum = [0];
      for (let i = 1; i < c.pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(c.pts[i]![0] - c.pts[i - 1]![0], c.pts[i]![1] - c.pts[i - 1]![1], c.pts[i]![2] - c.pts[i - 1]![2]));
      out = { pts: c.pts, cum, len: cum[cum.length - 1]!, course: c, runs: segRuns(c.pts), widest: widestOf(c) };
    }
  }
  drawnKept.set(id, out);
  return out;
}
/** How far point (x, y, z) is from the centreline of vessel `id` as a share of the tube's DRAWN radius there (0 on the centreline, 1 at the wall), and that radius (scene units); null for a vessel with no tube. */
export function drawnShare(id: string, x: number, y: number, z: number): { share: number; radius: number; dist: number } | null {
  const d = drawnOf(id);
  if (!d) return null;
  // (the first segment in order at the least distance, as a scan of every segment finds it: segment-near.ts)
  const h = nearestSeg(d.runs, x, y, z)!, best = h.dist, a = d.pts[h.i - 1]!, b = d.pts[h.i]!;
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], bu = (d.cum[h.i - 1]! + Math.sqrt(dx * dx + dy * dy + dz * dz) * h.u) / (d.len || 1);
  const radius = Math.max(radiusAtU(d.course, Math.min(1, Math.max(0, bu)), d.len), 1e-6);
  return { share: best / radius, radius, dist: best };
}
/** The smallest `drawnShare` over the vessels `ids` (the lumen a device is in; at a corner it is in either): Infinity when none has a tube. */
export function lumenShare(ids: readonly string[], x: number, y: number, z: number): number {
  let m = Infinity;
  for (const id of ids) {
    // (a vessel whose share cannot come under the least found so far, by its widest radius, is passed over: the least is the same)
    const d = drawnOf(id);
    if (!d || nearBound(d.runs, x, y, z) > m * d.widest * (1 + 1e-9)) continue;
    const q = drawnShare(id, x, y, z);
    if (q && q.share < m) m = q.share;
  }
  return m;
}
/** Whether `lumenShare(ids, x, y, z) <= cap`, answered as soon as one vessel holds the point that well (the same answer: the least share is at or under the cap exactly when some share is),
 *  trying first the vessel that held the last point asked. The check a catheter path's every move makes (limitBend `allow`), so most moves ask one vessel and not every vessel of the route. */
export function lumenWithin(ids: readonly string[]): (x: number, y: number, z: number, cap: number) => boolean {
  let last = 0;
  return (x, y, z, cap) => {
    for (let k = 0; k < ids.length; k++) {
      const j = (last + k) % ids.length, d = drawnOf(ids[j]!);
      if (!d) continue;
      // (a vessel the point is farther from than the cap's share of its widest radius anywhere cannot hold it: passed over without finding its nearest segment)
      if (nearBound(d.runs, x, y, z) > cap * d.widest * (1 + 1e-9)) continue;
      const q = drawnShare(ids[j]!, x, y, z);
      if (q && q.share <= cap) { last = j; return true; }
    }
    // (no vessel held it, or none has a tube: lumenShare is then Infinity, which only an unbounded cap admits)
    return Infinity <= cap;
  };
}
/** The vessels a route runs in (a vein cut in pieces counts whole, its branches' pieces too). */
export function routeVessels(r: Route): string[] {
  const out = new Set<string>();
  const add = (q: { id: string | null; subs?: { id: string | null }[] }): void => { if (q.id && NETWORK_BY_ID.has(q.id)) out.add(q.id); for (const s of q.subs ?? []) if (s.id && NETWORK_BY_ID.has(s.id)) out.add(s.id); };
  for (const q of r.parts) add(q);
  for (const i of r.ids) if (NETWORK_BY_ID.has(i)) out.add(i);
  return [...out];
}

/** The distance in scene units from `p` to the nearest centreline of the vessels `ids`; Infinity when none has a course. */
export function courseDistance(ids: readonly string[], p: Vector3): number {
  let best = Infinity;
  for (const id of ids) { const c = nearestOnCourse(id, p.x, p.y, p.z); if (c && c.dist < best) best = c.dist; }
  return best;
}

/**
 * When the live path is settled: no sample moved more than this share of the shaft's radius in a pass. Root cause of the catheter's refit cost on every vein-width change (iPhone ?perf,
 * 3 Dec): where the lumen has no room left to round a bend to the catheter's radius (PPG, BATO), limitBend went on for 800 to 1,300 passes, each moving the path by less than the last,
 * down to a millionth of a millionth of a unit, 200 to 460 ms a change in node. Stopping at a hundred-thousandth of the shaft's radius moves the path by at most 0.05 % of that radius
 * from where the full run ends (every route, both join modes, six widths: tests/catheter-live-refit.test.ts), and the PPG and BATO refits fall to about 50 and 13 ms.
 */
const LIVE_SETTLE = 1e-5;
let liveSettle = LIVE_SETTLE;
/** For tests: the share the live path settles at (0: the full run, until a pass moves nothing); null restores LIVE_SETTLE. */
export function setLiveSettle(v: number | null): void { liveSettle = v ?? LIVE_SETTLE; }

/** A vector the caller owns, three's or ours: the route writes into it and hands the same one back. */
export interface VecOut { x: number; y: number; z: number; set(x: number, y: number, z?: number): unknown }

export interface Route3D {
  route: Route;
  /** one scene point per smoothed route sample, and its depth */
  z: Float32Array;
  /** the route's own scene positions at the samples */
  pos: Vector3[];
  /** where the tip stands when `u` of its way is done (u: 0 at the route's `start`, 1 at `free`), as a length */
  tipD(u: number): number;
  /** the scene point at length d, and the unit direction there */
  point<V extends VecOut = Vector3>(d: number, out?: V): V;
  dir<V extends VecOut = Vector3>(d: number, out?: V): V;
  /** the scene point at length d ON the vessel's own centreline (the shaft is rounded off it at the corners; a balloon that fills the lumen is not) */
  centre<V extends VecOut = Vector3>(d: number, out?: V): V;
  /** the vessel's lumen radius at d as it is drawn NOW (the nominal radius, the tube's own taper, and the engine's live width: `setLive`), in scene units */
  lumen(d: number): number;
  /** The engine's diameters (per edge, mm) the veins are drawn at (null: as built). Every vessel of the route is drawn at its live width (the vessel shader's rule, live-width.ts), so the device follows it: `point`, `dir`, `lumen` and
   *  `swellAt` answer for the vessels as drawn. True when the answer changed. */
  setLive(D: ArrayLike<number> | null | undefined): boolean;
  /** Lays the narrowed path (the live widths' shaft) a step at a time, as the first shown frame would; nothing when it is laid. */
  prepareLive(): Generator<void, void, void>;
  /** counts the changes `setLive` has made (a device that shares the route compares it with the one it drew at) */
  liveVersion(): number;
  /** The live width over the built width at d (1 as built; the vein of a cirrhotic liver is narrower), blurred along the route so it never steps at a joint */
  swellAt(d: number): number;
  /** Lays the route on the vessels as they are drawn NOW (a collateral's curve grows with its fill: live-shape.ts). True when the route moved since the last call; `followVersion` counts the moves. */
  follow(): boolean;
  followVersion(): number;
  /** the catheter's radius, scene units */
  rc: number;
}

const partIdAt = (parts: readonly RoutePart[], d: number): string | null => {
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]!;
    if (d <= p.d1 + 1e-6 && d >= p.d0 - 1e-6) return p.id ?? parts.slice(i + 1).find((q) => q.id)?.id ?? null;
  }
  return parts[parts.length - 1]?.id ?? null;
};
const tierZ = (id: string | null): number => {
  if (!id) return TIER_Z.net;
  if (id === 'TIPS' || id === 'DIPS') return TIER_Z.over;
  const v = NETWORK_BY_ID.get(id);
  return v ? TIER_Z[v.tier] : TIER_Z.net;
};

/** The least bend radius a device takes, in catheter radii: the smoothing's width (a Gaussian this wide turns a right-angle elbow into an arc about this round). */
export const BEND_RADII = 6;
/** How much of the room the lumen has beyond the shaft a sample may use to cut a corner: under 1, so the shaft never touches the wall. */
export const SAFE = 0.92;
/** The window (shaft radii) the bend limit measures over: about one ring's gap (the tube is drawn in rings about one shaft radius apart), so a turn between two rings is what is
    bounded, not an average over a stretch several rings long. */
export const BEND_WINDOW_RC = 1;
/** Rounds the route's corners in place: moves each sample (offX, offY, z) toward the Gaussian-smoothed path, by no more than SAFE of its vessel's room beyond the shaft. Ends and stretches with no room stay put. */
export function smoothBends(r: Route, rc: number, z: Float32Array, offX: Float32Array, offY: Float32Array, lumen?: { share: (x: number, y: number, z: number) => number; cap: number }): void {
  const n = r.pts.length, U = UNITS_PER_SCENE, sig0 = Math.max(rc * U * BEND_RADII, 1e-6);
  const X = new Float64Array(n), Y = new Float64Array(n), Z = new Float64Array(n), room = new Float64Array(n);
  for (let i = 0; i < n; i++) { X[i] = x3(r.pts[i]![0]) + offX[i]!; Y[i] = y3(r.pts[i]![1]) + offY[i]!; Z[i] = z[i]!; room[i] = Math.max(0, (r.rad[i] ?? 0) / U - rc) * SAFE; }
  // The room to move off the centreline can change no faster than a bend allows (ROOM_SLOPE per unit of path): a corner from a wide vein (the cava) into a narrow one (a renal or hepatic vein) is then entered along
  // an arc that begins in the wide vein, instead of a sharp turn at the node where the room drops at once.
  for (let i = 1; i < n; i++) room[i] = Math.min(room[i]!, room[i - 1]! + (ROOM_SLOPE * (r.cum[i]! - r.cum[i - 1]!)) / U);
  for (let i = n - 2; i >= 0; i--) room[i] = Math.min(room[i]!, room[i + 1]! + (ROOM_SLOPE * (r.cum[i + 1]! - r.cum[i]!)) / U);
  for (let i = 0; i < n; i++) {
    if (room[i]! < 1e-6) continue;
    // the bend radius is at least the shaft's, and about the vein's own width where the vein is wide
    const sigma = Math.max(sig0, (r.rad[i] ?? 0) * 0.9), reach = sigma * 2.6;
    let sx = 0, sy = 0, sz = 0, w = 0;
    for (let j = i; j >= 0 && r.cum[i]! - r.cum[j]! <= reach; j--) { const k = Math.exp(-((r.cum[i]! - r.cum[j]!) ** 2) / (2 * sigma * sigma)); sx += X[j]! * k; sy += Y[j]! * k; sz += Z[j]! * k; w += k; }
    for (let j = i + 1; j < n && r.cum[j]! - r.cum[i]! <= reach; j++) { const k = Math.exp(-((r.cum[j]! - r.cum[i]!) ** 2) / (2 * sigma * sigma)); sx += X[j]! * k; sy += Y[j]! * k; sz += Z[j]! * k; w += k; }
    let dx = sx / w - X[i]!, dy = sy / w - Y[i]!, dz = sz / w - Z[i]!;
    const m = Math.hypot(dx, dy, dz);
    if (m > room[i]!) { const f = room[i]! / m; dx *= f; dy *= f; dz *= f; }
    // (and only as far as the DRAWN lumen allows: the move is shortened until the moved point is within `cap` of the drawn radius from a centreline, or is no further out than the point was: a stretch the route
    //  already holds off its centreline (a hairpin into a shunt) is bounded by the room alone, as before)
    if (lumen) {
      const cap = Math.max(lumen.cap, lumen.share(X[i]!, Y[i]!, Z[i]!)), ok = (f: number): boolean => lumen.share(X[i]! + dx * f, Y[i]! + dy * f, Z[i]! + dz * f) <= cap + 1e-9;
      let f = 1; for (let k = 0; k < 7 && !ok(f); k++) f *= 0.6;
      if (!ok(f)) f = 0;
      dx *= f; dy *= f; dz *= f;
    }
    offX[i] = offX[i]! + dx; offY[i] = offY[i]! + dy; z[i] = z[i]! + dz;
  }
}
/** How fast the room to cut a corner may change along the path (scene units per scene unit of path): about 27 degrees. */
export const ROOM_SLOPE = 0.5;

/** How far from a vessel's drawn centreline the shaft's axis may go while it rounds a corner, as a share of the drawn radius (the shaft is about 0.17 of it wide, so its wall stays inside 0.7). */
export const LUMEN_COMFORT = 0.5;
/** How far from a vessel's drawn centreline the axis may go where the bend limit rounds a corner the Gaussian left tight, as a share of the drawn radius
 *  (the shaft is about 0.17 of it wide, so its wall stays inside 0.9). */
export const CORNER_COMFORT = 0.72;
/** The shaft's radius as a share of the vein's radius (stage-cath.js: 0.26 to 0.34 of the vein): thin and refined (owner, 20 Nov 2026: "thick chunky tube"). */
export const CATHETER_SLIM = 0.62;

/** Half the width (route samples) the live width is blurred over, and the most the lumen is taken to swell (a balloon fills a dilated vein, but never a vein of any size). */
const SWELL_BLUR = 4, SWELL_CAP = 2.5;
const kept = new Map<string, Route3D>();

/** A route's rounded corners (the samples' depth and offsets after `smoothBends` and `limitBend`), with the digest of what they were laid from. */
export interface RouteBent { kind: string; mode: boolean; digest: string; z: Float32Array; offX: Float32Array; offY: Float32Array }
const bentKept = new Map<string, RouteBent>();
/** How many routes were rounded here and how many were taken ready from the route worker (?perf, the tests). */
export const bentStats = { laid: 0, taken: 0 };
let aside: Set<string> | null = null;
/** The kinds the route worker is about to lay (Stage, after the first picture), or null when none are coming. */
export function awaitBent(kinds: readonly string[] | null): void { aside = kinds ? new Set(kinds) : null; }
/** Whether the worker's rounding of this kind is still on its way. */
export const bentAwaited = (kind: string): boolean => aside?.has(kind) ?? false;
/** Takes a route's rounding laid elsewhere (the route worker): used by `route3d` only when its digest is that of the route's own inputs here. */
export function takeBent(b: RouteBent): void { aside?.delete(b.kind); const key = `${b.kind}|${b.mode}`; if (!kept.has(key)) bentKept.set(key, b); }
/** The rounding `route3d` laid for a kind (the worker posts it back to the page). */
export function bentOf(kind: string): RouteBent | null { return bentKept.get(`${kind}|${smoothJoinsOn()}`) ?? null; }
/** Everything the rounding reads, as one string: the samples before it, the shaft's radius, and the drawn course of every vessel the route runs in (points, radius, tapers, ends). */
function bendDigest(n: number, rcS: number, z: Float32Array, offX: Float32Array, offY: Float32Array, vessels: readonly string[]): string {
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  const f = new Float64Array(1), u = new Uint32Array(f.buffer);
  const num = (x: number): void => { f[0] = x; h1 = Math.imul(h1 ^ u[0]!, 16777619); h2 = Math.imul(h2 ^ u[1]!, 2246822519); h1 ^= h2 >>> 13; };
  const str = (t: string): void => { for (let i = 0; i < t.length; i++) { h1 = Math.imul(h1 ^ t.charCodeAt(i), 16777619); h2 = Math.imul(h2 + t.charCodeAt(i), 2654435761); } };
  num(n); num(rcS);
  for (const a of [z, offX, offY]) for (let i = 0; i < a.length; i++) num(a[i]!);
  for (const id of vessels) {
    str(id);
    const d = drawnOf(id);
    if (!d) { str('-'); continue; }
    const { pts, ...rest } = d.course;
    for (const p of pts) { num(p[0]); num(p[1]); num(p[2]); }
    str(JSON.stringify(rest));
    const c = centreline(id);
    if (c) for (const p of c.pts) { num(p[0]); num(p[1]); num(p[2]); }
  }
  return `${(h1 >>> 0).toString(36)}.${(h2 >>> 0).toString(36)}`;
}
export function route3d(kind: string): Route3D | null {
  const key = `${kind}|${smoothJoinsOn()}`, hit = kept.get(key);
  if (hit) return hit;
  const r = routeOf(kind);
  if (!r) return null;
  const n = r.pts.length;
  let z: Float32Array<ArrayBufferLike> = new Float32Array(n);
  for (let i = 0; i < n; i++) z[i] = tierZ(partIdAt(r.parts, r.cum[i]!));
  // the vessels step from tier to tier; the device passes through the step, so the depth is eased over about 14 figure units either side
  for (let pass = 0; pass < 2; pass++) {
    const q = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let k = -12; k <= 12; k++) { const j = Math.min(n - 1, Math.max(0, i + k)), g = Math.exp(-(k * k) / 50); s += z[j]! * g; w += g; } q[i] = s / w; }
    z = q;
  }
  // The device runs INSIDE the lumen, ON the centreline: each sample that lies on a vessel is put exactly on that vessel's own centreline (read now from the course its tube is built on, depth included, so a changed
  // course or node depth is followed). Where the route turns from one vessel into the next (the cava into a hepatic or renal vein) the two centrelines meet at their node, so the corner is a sharp turn at that
  // node and never a chord across the cava's lumen. Only a stretch with no vessel (the lead-in) keeps the rule's own point and the tier depth.
  const offX = new Float32Array(n), offY = new Float32Array(n), pieceIds: (string | null)[] = new Array(n).fill(null), drawnR = new Float32Array(n).fill(Infinity);
  const partAt = (d: number): RoutePart | undefined => r.parts.find((q) => d <= q.d1 + 1e-6 && d >= q.d0 - 1e-6) ?? r.parts[r.parts.length - 1];
  for (let i = 0; i < n; i++) {
    const part = partAt(r.cum[i]!), cands = [part?.id, ...(part?.subs ?? []).map((q) => q.id)].filter((id): id is string => !!id && NETWORK_BY_ID.has(id));
    const px = x3(r.pts[i]![0]), py = y3(r.pts[i]![1]);
    // THE PLACED ANATOMY (route-placed.ts): the route was laid in 3D on the vessels' drawn centrelines, so each sample's own centreline point is known (raw3): the device sits on it, and the vessel it is in
    // is the nearest IN 3D (two vessels that cross on the figure are apart in depth)
    const own = r.raw3?.[i];
    if (own) {
      z[i] = own[2]; offX[i] = own[0] - px; offY[i] = own[1] - py;
      let bd = Infinity, bid: string | null = null;
      for (const id of cands) { const c = nearestOnCourse(id, own[0], own[1], own[2]); if (c && c.dist < bd) { bd = c.dist; bid = id; } }
      if (bid) { pieceIds[i] = bid; drawnR[i] = drawnShare(bid, own[0], own[1], own[2])?.radius ?? Infinity; }
      continue;
    }
    let best: { x: number; y: number; z: number; dist: number } | null = null, bestXY = Infinity, bestId: string | null = null;
    for (const id of cands) { const c = nearestOnCourse(id, px, py, z[i]!); if (c) { const dxy = Math.hypot(c.x - px, c.y - py); if (dxy < bestXY) { bestXY = dxy; best = c; bestId = id; } } }
    if (!best) continue;
    pieceIds[i] = bestId; drawnR[i] = drawnShare(bestId!, best.x, best.y, best.z)?.radius ?? Infinity;
    z[i] = best.z; offX[i] = best.x - px; offY[i] = best.y - py;
  }
  // ROUNDED CORNERS (20 Nov 2026): snapping each sample to its vessel's centreline leaves a sharp elbow where one vessel turns into the next (the cava into a hepatic vein), and a tube swept
  // through an elbow kinks. The path is smoothed along its arc length with a Gaussian whose width is a minimum bend radius (BEND_RADII catheter radii), and each sample may move off the
  // centreline only as far as the lumen has room beyond the shaft (SAFE of it), so the catheter takes a generous bend and still lies wholly inside its vessel at any tilt.
  const rcS = (kind === 'hvpg' ? Math.max(0.5, routeAt(r, r.free, { p: [0, 0], t: [1, 0], w: [0, 0], r: 0 }).r * 0.27) : catheterRadius(r) * 0.8) * CATHETER_SLIM / UNITS_PER_SCENE;
  const z0 = Float32Array.from(z), offX0 = Float32Array.from(offX), offY0 = Float32Array.from(offY);   // (the vessels' own centreline, before the bends are rounded: what a device that fills the lumen sits on)
  // the shaft's axis stays in the middle LUMEN_COMFORT of the drawn lumen of any vessel of the route (at a corner, of either): the route's nominal width is wider than a branch's drawn first stretch
  const vessels = routeVessels(r), within = lumenWithin(vessels);
  // (the rounding below is the costly part, 16 to 660 ms in node a route: it is laid in the route worker after the first picture, route-client.ts, and taken from there when its inputs are
  //  these exactly; a route asked for before the worker has it is rounded here, as it always was)
  const dig = bendDigest(n, rcS, z, offX, offY, vessels), pre = bentKept.get(key);
  if (pre && pre.digest === dig && pre.z.length === n) { z.set(pre.z); offX.set(pre.offX); offY.set(pre.offY); bentStats.taken++; }
  else {
  bentStats.laid++;
  smoothBends(r, rcS, z, offX, offY, { share: (x, y, zz) => lumenShare(vessels, x, y, zz), cap: LUMEN_COMFORT });
  // THE ONE RULE FOR EVERY DEVICE PATH (devices/bend-path.ts): the catheter has a minimum bend radius, and wherever the Gaussian above left a stretch tighter
  // (a hairpin into a shunt, a corner into a narrow branch) the
  // path is relaxed until it is not, each sample moving only to where the drawn lumen still holds the axis (CORNER_COMFORT of its radius from the centreline, so the shaft's wall stays inside).
  {
    const share0 = new Float64Array(n), at = (i: number): V3 => [x3(r.pts[i]![0]) + offX[i]!, y3(r.pts[i]![1]) + offY[i]!, z[i]!];
    for (let i = 0; i < n; i++) { const p = at(i); share0[i] = lumenShare(vessels, p[0], p[1], p[2]); }
    const P = limitBend(Array.from({ length: n }, (_, i) => at(i)), {
      minR: rcS * DEVICE_BEND_RADII.catheter, window: rcS * BEND_WINDOW_RC, anchor: Array.from({ length: n }, (_, i): V3 => [x3(r.pts[i]![0]) + offX0[i]!, y3(r.pts[i]![1]) + offY0[i]!, z0[i]!]),
      allow: (i, p) => within(p[0], p[1], p[2], Math.max(CORNER_COMFORT, share0[i]!) + 1e-9),
    });
    for (let i = 0; i < n; i++) { offX[i] = P[i]![0] - x3(r.pts[i]![0]); offY[i] = P[i]![1] - y3(r.pts[i]![1]); z[i] = P[i]![2]; }
  }
  }
  bentKept.set(key, { kind, mode: smoothJoinsOn(), digest: dig, z: Float32Array.from(z), offX: Float32Array.from(offX), offY: Float32Array.from(offY) });
  // FOLLOWING THE DRAWN VESSEL: a collateral that coils (the gastrorenal shunt) is drawn curved as it fills, and the route is laid on its straight rest course; each sample of such a vessel remembers where it lies along the rest course
  // (segment, share) and is carried by how far the drawn course has moved off the rest one there (follow()), so the shaft, the balloon and the sclerosant's column stay inside what is on the screen.
  const fol: ({ id: string; j: number; t: number } | null)[] = new Array(n).fill(null), rest = new Map<string, readonly (readonly [number, number, number])[]>();
  for (let i = 0; i < n; i++) {
    const id = pieceIds[i], v = id ? NETWORK_BY_ID.get(id) : undefined, own = r.raw3?.[i];
    if (!id || !own || !(v?.plan?.kind === 'coil' && v.plan.coils)) continue;
    let P = rest.get(id); if (!P) { P = coursesOf(v, REST)[0]!.pts; rest.set(id, P); }
    let best = Infinity, bj = 0, bt = 0;
    for (let j = 1; j < P.length; j++) {
      const a = P[j - 1]!, b = P[j]!, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz;
      const u = l2 > 0 ? Math.min(1, Math.max(0, ((own[0] - a[0]) * dx + (own[1] - a[1]) * dy + (own[2] - a[2]) * dz) / l2)) : 0;
      const dd = Math.hypot(own[0] - (a[0] + dx * u), own[1] - (a[1] + dy * u), own[2] - (a[2] + dz * u));
      if (dd < best) { best = dd; bj = j; bt = u; }
    }
    fol[i] = { id, j: bj, t: bt };
  }
  const anyFollow = fol.some((f) => f);
  const fOff = new Float32Array(n * 3);
  let followSeen = -1, followVer = 0;
  const follow = (): boolean => {
    if (!anyFollow) return false;
    const ver = liveShapeVersion();
    if (ver === followSeen) return false;
    followSeen = ver;
    let moved = false;
    for (let i = 0; i < n; i++) {
      const f = fol[i];
      let dx = 0, dy = 0, dz = 0;
      if (f) {
        const live = liveWidest(f.id)?.pts, P = rest.get(f.id)!;
        if (live && live.length === P.length) {
          const a = live[f.j - 1]!, b = live[f.j]!, c = P[f.j - 1]!, e = P[f.j]!;
          dx = a[0] + (b[0] - a[0]) * f.t - (c[0] + (e[0] - c[0]) * f.t); dy = a[1] + (b[1] - a[1]) * f.t - (c[1] + (e[1] - c[1]) * f.t); dz = a[2] + (b[2] - a[2]) * f.t - (c[2] + (e[2] - c[2]) * f.t);
        }
      }
      if (Math.abs(fOff[3 * i]! - dx) + Math.abs(fOff[3 * i + 1]! - dy) + Math.abs(fOff[3 * i + 2]! - dz) > 1e-7) moved = true;
      fOff[3 * i] = dx; fOff[3 * i + 1] = dy; fOff[3 * i + 2] = dz;
    }
    if (moved) followVer++;
    return moved;
  };
  const followAt = (d: number, o: Vector3): Vector3 => {
    if (!anyFollow) return o;
    const [i, u] = bracket(d), a = 3 * (i - 1), b = 3 * i;
    return o.set(o.x + fOff[a]! + (fOff[b]! - fOff[a]!) * u, o.y + fOff[a + 1]! + (fOff[b + 1]! - fOff[a + 1]!) * u, o.z + fOff[a + 2]! + (fOff[b + 2]! - fOff[a + 2]!) * u);
  };
  const pos = r.pts.map((p, i) => new Vector3(x3(p[0]) + offX[i]!, y3(p[1]) + offY[i]!, z[i]!));
  const bracket = (d: number): [number, number] => {
    d = Math.min(r.total, Math.max(0, d));
    let i = 1, hi = r.cum.length - 1;
    while (i < hi) { const m = (i + hi) >> 1; if (r.cum[m]! < d) i = m + 1; else hi = m; }
    const s0 = r.cum[i - 1]!, s1 = r.cum[i]!;
    return [i, s1 > s0 ? (d - s0) / (s1 - s0) : 0];
  };
  const zAt = (d: number): number => { const [i, u] = bracket(d); return z[i - 1]! + (z[i]! - z[i - 1]!) * u; };
  const offAt = (d: number, o: Vector3): Vector3 => { const [i, u] = bracket(d); return o.set(o.x + offX[i - 1]! + (offX[i]! - offX[i - 1]!) * u, o.y + offY[i - 1]! + (offY[i]! - offY[i - 1]!) * u, o.z); };
  const pt = { p: [0, 0] as [number, number], t: [1, 0] as [number, number], w: [0, 0] as [number, number], r: 0 };
  const A = new Vector3(), B = new Vector3(), C = new Vector3();
  const centre = (d: number, o = new Vector3()): Vector3 => {
    routeAt(r, d, pt); const [i, u] = bracket(d);
    const zz = z0[i - 1]! + (z0[i]! - z0[i - 1]!) * u;
    return followAt(d, o.set(x3(pt.p[0]) + offX0[i - 1]! + (offX0[i]! - offX0[i - 1]!) * u, y3(pt.p[1]) + offY0[i - 1]! + (offY0[i]! - offY0[i - 1]!) * u, zz));
  };
  const point0 = (d: number, o = new Vector3()): Vector3 => { routeAt(r, d, pt); return followAt(d, offAt(d, o.set(x3(pt.p[0]), y3(pt.p[1]), zAt(d)))); };
  // LIVE WIDTH: the vessel shader draws every vein at the engine's diameter (a cirrhotic liver's hepatic veins are far narrower than they were built), and the route was laid for the built width. The shaft's place off the vessel's
  // own centreline (the rounded corners) shrinks with the vessel (SWELL_K), and `lumen` is the live radius; the shaft's radius is held under a share of it (proc-catheter.ts).
  const sw = new Float32Array(n).fill(1);
  let anyNarrow = false, version = 0, swDue = false;
  const vesselsHere = routeVessels(r);
  // (what setLive reads of the widths: each vessel's share to 3 places, which says whether anything moved, and the shares,
  //  which `spreadSwell` spreads along the route only when a point asks)
  const liveInts = new Int32Array(vesselsHere.length).fill(-1), liveBy = new Float64Array(vesselsHere.length), scratch = new Float64Array(vesselsHere.length);
  let liveSet = false;
  const spreadSwell = (): void => {
    if (!swDue) return;
    swDue = false;
    const by = new Map<string, number>();
    vesselsHere.forEach((id, i) => by.set(id, liveBy[i]!));
    let a = Float64Array.from({ length: n }, (_, i) => (pieceIds[i] ? by.get(pieceIds[i]!) ?? 1 : 1));
    // (blurred over about 10 figure units so a joint between two veins of different widths is a glide, never a step; the route's samples are about 1.2 apart)
    for (let pass = 0; pass < 3; pass++) {
      const q = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        let t = 0, w = 0;
        for (let k = -SWELL_BLUR; k <= SWELL_BLUR; k++) { const j = Math.min(n - 1, Math.max(0, i + k)); t += a[j]!; w++; }
        q[i] = t / w;
      }
      a = q;
    }
    anyNarrow = false;
    for (let i = 0; i < n; i++) { sw[i] = Math.min(SWELL_CAP, a[i]!); if (sw[i]! < 0.9999) anyNarrow = true; }
  };
  const swellAt = (d: number): number => { spreadSwell(); const [i, u] = bracket(d); return sw[i - 1]! + (sw[i]! - sw[i - 1]!) * u; };
  const drawnAt = (d: number): number => { const [i, u] = bracket(d); const a = drawnR[i - 1]!, b = drawnR[i]!; return Number.isFinite(a) && Number.isFinite(b) ? a + (b - a) * u : Math.min(a, b); };
  // THE LIVE PATH (28 Nov 2026, owner: "the HVPG catheter kinks at the joint, should be smooth, no acute angles"): where a vein is drawn narrower than it was built (a cirrhotic
  // liver's hepatic veins), the shaft's place
  // off the vessel's centreline shrinks with it (SWELL_K). Pulling the rounded path toward the centreline by that share gave the centreline's own corner back (the cava into the
  // hepatic vein turns 75 to 118 degrees
  // between two rings), so the narrowed path is laid again through `limitBend` on the live lumen (setLive). `live` holds its samples (null while no vein is narrower than built).
  let live: Float32Array | null = null;
  const liveAt = (d: number, o: Vector3): Vector3 => {
    const [i, u] = bracket(d), a = 3 * (i - 1), b = 3 * i, L = live!;
    return o.set(L[a]! + (L[b]! - L[a]!) * u, L[a + 1]! + (L[b + 1]! - L[a + 1]!) * u, L[a + 2]! + (L[b + 2]! - L[a + 2]!) * u);
  };
  // (the narrowed path is laid when a point is first asked for after the widths moved, never in `setLive` itself: a catheter made ahead and parked
  //  (scene/prepare.ts) is told every engine frame's widths, and laying its path there was 15 to 50 ms of `limitBend` a frame for a device nobody sees,
  //  the iPhone's "engine: vessel data" frames at 6425ffe6. The path is the same one: it reads only the widths and the settle set at `setLive`.)
  let liveDue = false, liveSettleAt = liveSettle;
  const point = (d: number, o = new Vector3()): Vector3 => {
    if (liveDue) { liveDue = false; spreadSwell(); live = anyNarrow ? narrowedPath() : null; }
    if (live) return followAt(d, liveAt(d, o));
    return point0(d, o);
  };
  // The path with each sample drawn in toward its centreline by its vein's live share, then relaxed until no stretch bends tighter than the catheter's least radius (the shaft is
  // as thin as the narrowest vein
  // lets it be, so its least radius is that of the narrowest live share). A sample may move only where the live lumen (the drawn lumen scaled by the share) still holds the axis.
  const narrowedPath = (): Float32Array => {
    const g = narrowedSteps(0);
    for (;;) { const s = g.next(); if (s.done) return s.value; }
  };
  const narrowedSteps = function* (stepMs: number): Generator<void, Float32Array, void> {
    spreadSwell();
    const kk = (i: number): number => Math.min(1, sw[i]!), base = (i: number): V3 => [x3(r.pts[i]![0]), y3(r.pts[i]![1]), 0];
    const L: V3[] = [], C0: V3[] = [], share0 = new Float64Array(n).fill(-1);
    let kMin = 1;
    for (let i = 0; i < n; i++) {
      const b = base(i), k = kk(i);
      const c: V3 = [b[0] + offX0[i]!, b[1] + offY0[i]!, z0[i]!], p: V3 = [b[0] + offX[i]!, b[1] + offY[i]!, z[i]!];
      C0.push(c); L.push([c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k, c[2] + (p[2] - c[2]) * k]);
      if (r.cum[i]! <= r.free) kMin = Math.min(kMin, k);
    }
    // (a sample's share is read only when a move of it is checked: most samples of a path never move, and each read finds the nearest piece of every vessel)
    const shareOf = (i: number): number => (share0[i]! >= 0 ? share0[i]! : (share0[i] = lumenShare(vessels, L[i]![0], L[i]![1], L[i]![2])));
    const P = yield* limitBendSteps(L, {
      yieldMs: stepMs, minR: rcS * DEVICE_BEND_RADII.catheter, window: rcS * BEND_WINDOW_RC, anchor: C0, settle: rcS * liveSettleAt,
      allow: (i, p) => within(p[0], p[1], p[2], Math.max(CORNER_COMFORT, shareOf(i)) + 1e-9),
    });
    const out = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) { out[3 * i] = P[i]![0]; out[3 * i + 1] = P[i]![1]; out[3 * i + 2] = P[i]![2]; }
    return out;
  };
  const out: Route3D = {
    route: r, z, pos,
    tipD: (u) => r.start + (r.free - r.start) * Math.min(1, Math.max(0, u)),
    point: point as Route3D['point'], centre: centre as Route3D['centre'],
    // the direction is the path's own (a difference across the smoothed samples), so a ring's frame follows the bend the tube is swept through
    dir: ((d: number, o: Vector3 = new Vector3()) => {
      const e = 2.4, lo = Math.max(0, d - e), hi = Math.min(r.total, d + e);
      if (hi - lo < 1e-6) return o.set(1, 0, 0);
      point(lo, A); point(hi, B);
      o.subVectors(B, A);
      return o.lengthSq() > 1e-12 ? o.normalize() : o.set(1, 0, 0);
    }) as Route3D['dir'],
    lumen(d) { routeAt(r, d, pt); return Math.min(pt.r / UNITS_PER_SCENE, drawnAt(d)) * swellAt(d); },
    // (the narrowed path laid a step at a time ahead of the first shown frame (scene/prepare.ts): dropped if the widths moved meanwhile, or a frame laid it first)
    *prepareLive() {
      if (!liveDue) return;
      const at = version, g = narrowedSteps(PREPARE_STEP_MS);
      for (;;) {
        const s = g.next();
        if (version !== at || !liveDue) return;
        if (s.done) { liveDue = false; live = anyNarrow ? s.value : null; return; }
        yield;
      }
    },
    swellAt, liveVersion: () => version, follow, followVersion: () => followVer,
    setLive(D) {
      if (!vesselsHere.length) return false;
      let moved = !liveSet;
      for (let i = 0; i < vesselsHere.length; i++) {
        const v = NETWORK_BY_ID.get(vesselsHere[i]!)!, x = widthSwell(v.widthKind, v.baseD, drawnWidthD(vesselsHere[i]!, D ? D[indexOf(v.lensId)] : undefined));
        scratch[i] = x;
        if (Math.round(x * 1000) !== liveInts[i]) moved = true;
      }
      if (!moved) return false;
      liveSet = true; version++;
      for (let i = 0; i < vesselsHere.length; i++) { liveBy[i] = scratch[i]!; liveInts[i] = Math.round(scratch[i]! * 1000); }
      swDue = true;
      liveSettleAt = liveSettle; liveDue = true;
      return true;
    },
    rc: 0,
  };
  out.rc = rcS;
  kept.set(key, out);
  return out;
}

/** A route's named stretches as u (0..1 of the way in, the share `ProcCatheter` takes): the stage.cathStops. `tract` is the TIPS's way through the liver, `rpv` the right portal vein. */
export function stopsOf(r3: Route3D): Record<string, [number, number]> {
  const r = r3.route, span = r.free - r.start || 1;
  return Object.fromEntries(Object.entries(r.spans).map(([k, [a, b]]) => [k, [(a - r.start) / span, (b - r.start) / span] as [number, number]]));
}

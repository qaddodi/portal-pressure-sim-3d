// Where a custom shunt (Add shunt: any portal vein to any systemic vein, or two portal veins; topology.js customShuntId) lies on the BODY figure, in 3D.
// The course is laid once, in node, by the shunt router (scripts/shunt-route/shunt-router.ts, scripts/gen-shunt-courses.mjs) and read here from shunt-courses.generated.ts (plan of 11 Dec,
// Mohammad: "start from a vein and end in a vein without intersecting inside the stomach", "Good implement"):
//   1. each end lands on the vein its engine station names (customHost), on a stretch of it the figure draws solid ("Can't have the shunt join the faded portion of the vessel");
//   2. the course keeps clear of every organ (the liver only when an end lies inside it) and of every other drawn vessel;
//   3. it is one smooth curve, leaving each vein side-on.
// Before, the course was laid here on every open with no organs in view: 45 of the 119 crossed an organ (23 the stomach), 29 touched a vessel, 16 wobbled four times or more.
// Where the shunt joins a vein drawn faded (the cava, the renal vein), its opacity eases along it to that vein's (landingAlpha; circuit/tubes.ts).
// Pure numbers on NETWORK (no three.js): tests/shunt-courses.test.ts checks every course.
import { NETWORK, NETWORK_BY_ID, type NetVessel } from '../vessels/network.ts';
import { vesselAlphaAt } from '../vessels/fade-alpha.ts';
import { piecesOf } from '../anatomy/whole-pieces.ts';
import type { Vec3 } from '../anatomy/vessels.ts';
import { lazyPart } from '../../boot/lazy-part.ts';

type V = Vec3;
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V): number => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V): V => { const l = len(a); return l < 1e-12 ? [0, 0, 0] : mul(a, 1 / l); };
/** The tightest bend a course may make, in its own radii (docs/approved/anatomy-placement.md: about 3). */
export const BEND_R = 3;
/** The radius of the circle through three points (Infinity on a straight line). */
export function bendR(a: V, b: V, c: V): number {
  const ab = sub(b, a), ac = sub(c, a), x: V = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]], area = len(x) / 2;
  return area < 1e-12 ? Infinity : (len(ab) * len(sub(c, b)) * len(ac)) / (4 * area);
}
/** The arc lengths along a polyline. */
function arcOf(c: readonly V[]): number[] {
  const s = [0];
  for (let i = 1; i < c.length; i++) s.push(s[i - 1]! + len(sub(c[i]!, c[i - 1]!)));
  return s;
}
/** A polyline resampled to `n` points, even in arc length. */
export function resample3(c: readonly V[], n: number): V[] {
  const s = arcOf(c), L = s[s.length - 1]!, out: V[] = [];
  let k = 1;
  for (let i = 0; i < n; i++) {
    const t = (L * i) / (n - 1);
    while (k < c.length - 1 && s[k]! < t) k++;
    const a = c[k - 1]!, b = c[k]!, seg = s[k]! - s[k - 1]!, u = seg > 0 ? Math.min(1, Math.max(0, (t - s[k - 1]!) / seg)) : 0;
    out.push(add(a, mul(sub(b, a), u)));
  }
  return out;
}
/** The nearest point of polyline `c` to `p`: the point, its distance, its arc length, and the segment's direction there. */
export function nearestOn(c: readonly V[], p: V): { at: V; d: number; s: number; dir: V } {
  let best = { at: c[0]!, d: Infinity, s: 0, dir: [1, 0, 0] as V }, s = 0;
  for (let i = 1; i < c.length; i++) {
    const a = c[i - 1]!, ab = sub(c[i]!, a), l2 = dot(ab, ab), u = l2 > 0 ? Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2)) : 0, q = add(a, mul(ab, u)), d = len(sub(p, q));
    if (d < best.d) best = { at: q, d, s: s + u * Math.sqrt(l2), dir: norm(ab) };
    s += Math.sqrt(l2);
  }
  return best;
}

let drawnMemo: NetVessel[] | null = null;
const drawn = (): NetVessel[] => (drawnMemo ??= NETWORK.filter((v) => v.pts.length > 1 && v.kind !== 'liver'));
/** A station's name without its note ("Portal vein (main)" is the portal vein). */
const bare = (s: string | undefined): string => (s ?? '').replace(/\s*\(.*\)\s*$/, '').trim().toLowerCase();
/** The vein a custom shunt's end is sewn to at engine station `node` (`name`, the station's own name, topology.js nodeLabel): the drawn main vein there that the station names
 *  (the portal vein at "Portal vein (main)", the left renal vein at "Left renal vein", never the intrarenal veins or the brachiocephalic veins that meet there too), the widest
 *  when several do (the cava's two pieces); else the widest drawn main vein there (the iliac station: the cava's foot); else a drawn collateral that runs into it (the varices'
 *  stations VAR and GV have no main vein). Its course and which end is the station's. */
export function customHost(node: string, name?: string): { v: NetVessel; atStart: boolean } | null {
  const all = drawn().filter((v) => v.from === node || v.to === node);
  const main = all.filter((v) => v.kind !== 'shunt' && v.kind !== 'collateral'), want = bare(name);
  const named = want ? main.filter((v) => { const l = bare(v.label); return l.length > 0 && (l.startsWith(want) || want.startsWith(l)); }) : [];
  const pool = named.length ? named : main.length ? main : all.filter((v) => v.kind === 'collateral' && v.to === node);
  if (!pool.length) return null;
  const v = pool.reduce((m, o) => (o.radius > m.radius ? o : m));
  return { v, atStart: v.from === node };
}
export interface CustomCourse { pts: V[]; hosts: readonly [string, string]; ends: readonly [V, V] }
const memo = new Map<string, CustomCourse | null>();

/** A course read off the table: int16 triples, scene units x 1e4, base64. */
function unpack(lines: readonly string[]): V[] {
  const bin = atob(lines.join('')), out: V[] = [];
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const dv = new DataView(u8.buffer);
  for (let i = 0; i + 5 < u8.length; i += 6) out.push([dv.getInt16(i, true) / 1e4, dv.getInt16(i + 2, true) / 1e4, dv.getInt16(i + 4, true) / 1e4]);
  return out;
}

type Table = Readonly<Record<string, readonly [string, string, readonly string[]]>>;
let table: Table | null = null;
const courses = lazyPart<Table>(() => import('./shunt-courses.generated.ts').then((m) => m.SHUNT_COURSES));
/** The laid courses, read in on first need: a chunk of their own (about 130 kB), never in the boot entry (tests/boot-entry.test.ts); the scene asks for it as it is built. */
export function loadShuntCourses(): Promise<void> {
  return courses.load().then(() => { table = courses.get(); });
}
/** Whether the laid courses are in (until then no added shunt is laid; the next engine frame asks again). */
export const shuntCoursesReady = (): boolean => table != null;

/** The body course of custom shunt `id`, flow order (portal end first), or null when it has none. Its hosts are the host veins (engine edges) its two ends land on.
 *  (`_r`, the tube's radius, no longer changes it: every course is laid once at the Add shunt's 10 mm, shunt-jobs LAY_MM.) Null too until the courses are in (loadShuntCourses). */
export function customShuntCourse(id: string, _r = 0.02): CustomCourse | null {
  if (memo.has(id)) return memo.get(id)!;
  if (!table) { void loadShuntCourses(); return null; }
  const row = table[id], pts = row ? unpack(row[2]) : null;
  const out = row && pts && pts.length > 1 ? { pts, hosts: [row[0], row[1]] as const, ends: [pts[0]!, pts[pts.length - 1]!] as const } : null;
  memo.set(id, out);
  return out;
}

/** How opaque the figure draws host vein `host` (an engine edge) where a course's end `p` lands on it: its piece there, at that share of it (fade-alpha.ts vesselAlphaAt). */
export function landingAlpha(host: string, p: V): number {
  let best = { d: Infinity, a: 1 };
  for (const id of piecesOf(host)) {
    const v = NETWORK_BY_ID.get(id);
    if (!v || v.pts.length < 2) continue;
    const c = v.pts as V[], on = nearestOn(c, p);
    if (on.d >= best.d) continue;
    const L = arcOf(c)[c.length - 1]!;
    best = { d: on.d, a: vesselAlphaAt(id, L > 0 ? on.s / L : 0, on.at[0], on.at[1]) };
  }
  return best.a;
}

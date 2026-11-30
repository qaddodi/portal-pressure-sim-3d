// The Circuit's lines lie on one plate, so where two cross there has been no over and under (the depth tied; the draw order decided). Each line gets its own depth on the plate, in the order the body's tiers give
// (frame2d.ts TIER_Z: the same over and under as the Anatomy), the thinner of two of one tier over the thicker, so a crossing shadow (cel-ink.ts SHADOW) has a front line to fall from. The shader applies it as a depth
// offset only (vessels/shaders.ts mapDepth, scaled by the Circuit's share), and the tube's own bulge in depth goes with the same share (a flat line has none): no vertex moves, so the courses, the skins and the labels stay exactly where they were.
//
// The map-only tubes are on the plate too (circuit/tubes.ts): the liver's 24 branches and the caudate lane. They had no depth of their own (every one stood at 0, behind the whole plate, and tied with each other), so where two overlapped
// (every fork, every rejoining, the hair of overlap where a portal venule runs on into a sinusoid branch) the winner of each pixel was decided by rounding, which flickered. Now every branch stands in front of the tube it leaves AND the tube it
// reaches (the branch's own fill covers the host's wall line at the mouth, which is what the union's outline is), a sinusoid branch in front of the portal venule it runs on from (downstream over upstream), and every line a depth of its own.
import { MAPPED, NETWORK } from '../vessels/network.ts';
import { permanentEndsByNode } from '../vessels/skin/inventory.ts';
import { TIER_Z } from '../frame2d.ts';
import { MAP_DEPTH_STEP } from '../vessels/cel-ink.ts';
import { CIRCUIT_TREES } from './data.copied.ts';
import { treeEndHost, treeHost } from './tree-hosts.ts';
import { COURSES } from './course.ts';

function segX(p: readonly number[], q: readonly number[], r: readonly number[], t: readonly number[]): boolean {
  const d = (q[0]! - p[0]!) * (t[1]! - r[1]!) - (q[1]! - p[1]!) * (t[0]! - r[0]!);
  if (Math.abs(d) < 1e-12) return false;
  const u = ((r[0]! - p[0]!) * (t[1]! - r[1]!) - (r[1]! - p[1]!) * (t[0]! - r[0]!)) / d, w = ((r[0]! - p[0]!) * (q[1]! - p[1]!) - (r[1]! - p[1]!) * (q[0]! - p[0]!)) / d;
  return u > 0.001 && u < 0.999 && w > 0.001 && w < 0.999;
}
/** Whether two vessels' map courses cross (a join at a shared node is not a crossing). A vessel with no map course crosses nothing. */
export function crossesOnMap(a: string, b: string): boolean {
  const A = COURSES.get(a)?.mapPts, B = COURSES.get(b)?.mapPts;
  if (!A || !B) return false;
  for (let i = 1; i < A.length; i++) for (let j = 1; j < B.length; j++) if (segX(A[i - 1]!, A[i]!, B[j - 1]!, B[j]!)) return true;
  return false;
}

/** The plate's lines, back to front: the caudate lane first (it has always stood behind the rest), then the network's vessels in the body's tier order, with each liver branch inserted right after the latest of the tubes it must stand in front of. */
export function mapOrder(): string[] {
  const seq: string[] = ['CAUD', ...[...MAPPED].sort((a, b) => TIER_Z[a.tier] - TIER_Z[b.tier] || b.radius - a.radius || (a.id < b.id ? -1 : 1)).map((v) => v.id)];
  // A collateral or shunt that ends in a vessel stands IN FRONT of it, as a liver branch does (below): its own fill covers the host's wall line
  // at the mouth, which is what the union's outline is (circuit/map-sewn.ts mapHostsOf). Left behind it (the tier order puts the thin lines back),
  // the host's wall line crossed the mouth: a seam. It moves only as far as the lines it CROSSES allow: the over and under at a crossing is the
  // body's tier order, and stays; where the two cannot both hold the vessel stays where the tier order put it.
  const at = permanentEndsByNode(NETWORK);
  for (const v of MAPPED) {
    if (v.kind !== 'collateral' && v.kind !== 'shunt') continue;
    const hosts = [v.from, v.to].flatMap((n) => (at.get(n) ?? []).map((e) => e.v.id)).filter((id) => id !== v.id);
    const top = Math.max(-1, ...hosts.map((id) => seq.indexOf(id))), me = seq.indexOf(v.id);
    if (!(me >= 0 && top > me)) continue;
    // (the lines it must stay behind: those it crosses that the tier order puts over it, past the hosts' own place)
    const over = seq.slice(me + 1, top + 1).filter((id) => !hosts.includes(id) && crossesOnMap(v.id, id));
    if (over.length) continue;
    seq.splice(me, 1); seq.splice(top, 0, v.id);   // (after the removal the host stands at top - 1: this puts the vessel right after it in the list, i.e. in front)
  }
  let pending = Object.entries(CIRCUIT_TREES).flatMap(([lane, list]) => list.map((_, i) => ({ id: `${lane}#${i}`, lane, i })));
  while (pending.length) {
    const next: typeof pending = [];
    for (const t of pending) {
      const preds = [treeHost(t.lane, t.i)?.host, treeEndHost(t.lane, t.i)?.host].filter((h): h is string => !!h);
      const at = preds.map((p) => seq.indexOf(p));
      if (at.some((k) => k < 0)) { next.push(t); continue; }   // (a tube that is itself still to be placed: it comes in a later round)
      seq.splice(Math.max(-1, ...at) + 1, 0, t.id);
    }
    if (next.length === pending.length) throw new Error(`liver branches whose hosts cannot be ordered: ${next.map((t) => t.id).join(', ')}`);
    pending = next;
  }
  return seq;
}
const order = mapOrder();
const depth = new Map(order.map((id, i) => [id, i * MAP_DEPTH_STEP]));
/** How far toward the viewer a vessel's line stands on the Circuit's plate, scene units (0 for a part with no map course). */
export const mapDepthOf = (id: string): number => depth.get(id) ?? 0;
/** The same for a map-only tube: a liver branch (`PRE_R#0`) or the caudate lane (`CAUD`). */
export const mapDepthOfTube = (id: string): number => depth.get(id) ?? 0;

/** How far along its course (map units) a collateral's or shunt's mouth stands in front of the vessel it lands in: its depth eases up over this, so the host's wall line never crosses the mouth. */
export const MOUTH_REACH = [10, 30] as const;
/**
 * The depth a collateral's or shunt's end stands at, over the vessels it lands in, for each end (-1: none). The over and under at a crossing is the
 * body's tier order and stays (mapOrder keeps a vessel behind its host where it crosses
 * a line the tier order puts over it, C4 and C7): only the last stretch at the mouth is lifted in front of the host, where nothing crosses it.
 */
export function mouthDepthOf(id: string): readonly [number, number] {
  const v = NETWORK.find((x) => x.id === id);
  if (!v || (v.kind !== 'collateral' && v.kind !== 'shunt') || v.feeder || !COURSES.has(id)) return [-1, -1];
  const at = permanentEndsByNode(NETWORK), own = mapDepthOf(id);
  const one = (n: string): number => {
    const top = Math.max(-1, ...(at.get(n) ?? []).filter((e) => e.v.id !== id && COURSES.has(e.v.id)).map((e) => mapDepthOf(e.v.id)));
    return top >= 0 && top + MAP_DEPTH_STEP > own ? top + MAP_DEPTH_STEP : -1;
  };
  return [one(v.from), one(v.to)];
}

// The leaf of the skin inventory that shape.ts's shunt ends read too (shunt-ends.ts): a leaf, so shape -> shunt-ends -> inventory -> shape is no cycle (docs/layers.md).
import type { NetVessel } from '../network.ts';
import type { Vec3 } from './types.ts';

/** The kinds of vessel that are permanent (spec 4.1): a skin is built only where these meet. Collaterals and shunts grow from nothing and keep the fork method (`nbr`, `bury`);
 *  feeders are strands of a host. */
export const PERMANENT_KINDS: ReadonlySet<string> = new Set(['vein', 'artery', 'arteriole', 'liver']);
/** Whether a vessel is a permanent tube: one of the kinds above and not a feeder strand (`~F:`). */
export const isPermanent = (v: NetVessel): boolean => !v.feeder && !v.id.includes('~F') && PERMANENT_KINDS.has(v.kind);

/** The nearest point of a polyline to `p`: its distance, its share of the polyline's length (0..1) and the point. */
export function nearestOnPolyline(pts: readonly Vec3[], p: Vec3): { d: number; u: number; at: Vec3 } {
  let total = 0;
  const cum = [0];
  for (let i = 1; i < pts.length; i++) { total += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1], pts[i]![2] - pts[i - 1]![2]); cum.push(total); }
  let best = Infinity, bu = 0, bat: Vec3 = pts[0]!;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!, b = pts[i + 1]!, ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, l2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2];
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / l2)) : 0;
    const q: Vec3 = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t], d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    if (d < best) { best = d; bat = q; bu = total > 0 ? (cum[i]! + t * (cum[i + 1]! - cum[i]!)) / total : 0; }
  }
  return { d: best, u: bu, at: bat };
}

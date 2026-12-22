// An arm's axis inside a weld is one smooth curve: three straight pieces put a corner and a lump at every bend inside a join.
// One rule for the mesh (capsuleOf) and the fragment stage (fineInto), so the surface and its outline cannot disagree.
import { Matrix4, Vector4, type Camera } from 'three';
import type { ArmAxis } from './skin-object.ts';
import type { Capsule } from './sdf.ts';
type V = readonly [number, number, number];
/** Points of the sampled axis: the curve from the arm's start to its seam in FINE - 2 pieces, then the straight piece to the far point. */
export const FINE = 10;
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: V): number => Math.hypot(a[0], a[1], a[2]);
const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const along = (a: V, d: V, k: number): V => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
/** How far each control point lies toward the authored bend: a little past it, so the curve's middle comes nine tenths of the way to the corner it rounds. */
const HUG = 1.2;
/** The share of the run each control point of a run-on stands from its own end, on that end's heading. */
const REACH = 0.36;

/** The curve's controls as the fragment stage takes them: the start, the control before the seam (on its heading), the seam, the far point, the control after the start. */
export function curveOf(ax: ArmAxis): readonly [V, V, V, V, V] {
  const [A, P1, S, F] = ax.pts, d = sub(S, A), L = len(d), h = sub(P1, S), hl = len(h);
  const o: V = hl > 1e-9 ? [h[0] / hl, h[1] / hl, h[2] / hl] : [-d[0] / (L || 1), -d[1] / (L || 1), -d[2] / (L || 1)];
  if (ax.tan0) return [A, along(S, o, REACH * L), S, F, along(A, ax.tan0, REACH * L)];
  if (len(sub(P1, A)) > 0.12 * L) return [A, mix(S, P1, HUG), S, F, mix(A, P1, HUG)];
  // (no bend of its own to follow: one control up the seam's heading, raised to a cubic)
  const c = along(S, o, 0.55 * L);
  return [A, mix(S, c, 2 / 3), S, F, mix(A, c, 2 / 3)];
}

/** The axis sampled: FINE points and the rest radius at each. */
export function fineOf(ax: ArmAxis): { pts: V[]; radii: number[] } {
  const [A, C2, S, F, C1] = curveOf(ax), n = FINE - 2, pts: V[] = [], radii: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, b0 = u * u * u, b1 = 3 * u * u * t, b2 = 3 * u * t * t, b3 = t * t * t;
    const at = (c: 0 | 1 | 2): number => b0 * A[c] + b1 * C1[c] + b2 * C2[c] + b3 * S[c];
    pts.push([at(0), at(1), at(2)]);
    radii.push(b0 * ax.radii[0] + (b1 + b2) * ax.radii[1] + b3 * ax.radii[2]);
  }
  pts.push(F); radii.push(ax.radii[3]);
  return { pts, radii };
}

/** The axis as the mesh builder's capsule (sdf.ts). */
export function capsuleOf(a: ArmAxis): Capsule {
  const f = fineOf(a);
  return { n: f.pts.length, pts: Float64Array.from(f.pts.flat()), r: Float64Array.from(f.radii), mate: a.mate, seam: a.pts[2] };
}

/** The sampled axis as the skin's programs take it: worked out here, never in the pixel stage (a pixel would do it for every arm). */
export function fineInto(ax: ArmAxis, i: number, out: readonly Vector4[]): void {
  const f = fineOf(ax);
  f.pts.forEach((p, j) => out[i * FINE + j]!.set(p[0], p[1], p[2], f.radii[j]!));
}

const MVP = new Matrix4(), AT = new Vector4();
/** Where the points of the first `arms` axes stand on the screen, in device px, two to a vector, and the row that gives a point's clip w. */
export function projectAxes(fine: readonly Vector4[], arms: number, world: Matrix4, camera: Camera, w: number, h: number, px: readonly Vector4[], row: Vector4): void {
  const e = MVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(world).elements;
  row.set(e[3]!, e[7]!, e[11]!, e[15]!);
  for (let k = 0; k < arms * FINE; k++) {
    const p = fine[k]!, q = AT.set(p.x, p.y, p.z, 1).applyMatrix4(MVP), x = (q.x / q.w * 0.5 + 0.5) * w, y = (q.y / q.w * 0.5 + 0.5) * h, o = px[k >> 1]!;
    if (k & 1) { o.z = x; o.w = y; } else { o.x = x; o.y = y; }
  }
}

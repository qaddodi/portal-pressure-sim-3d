// The hepatic vein-to-vein communication on the HVPG route (psvd-wedge.ts): a thin bridge from the right hepatic vein's trunk to the middle hepatic vein, and the wedge nearer the cava it leaks into.
// Drawing choices, not anatomy: the engine knows only whether a communication exists and whether the balloon lies beyond it; the speaker notes say so.
import { Vector3 } from 'three';
import type { Route3D } from './route3d.ts';
import type { Centreline } from '../vessels/centreline.ts';
import { centrelineOf } from '../vessels/centreline.ts';
import { smoothJoinsOn } from '../vessels/join-mode.ts';
import { clamp } from '../../shared/num.ts';
import { BRIDGE_HOST, BRIDGE_MOUTH_AT } from '../vessels/bridge-vein.ts';

/** The neighbouring vein the bridge ends in, and how far along it (from its outer end) the bridge's mouth lies. */
export const BRIDGE_VEIN = BRIDGE_HOST, BRIDGE_MOUTH_U = BRIDGE_MOUTH_AT;
/** Route units behind the usual wedge's tip where the bridge leaves the trunk: past the withdrawn tip and its balloon, short of where the usual balloon stands. */
export const BRIDGE_BACK = 33;
/** Route units the tip stands back from the usual wedge while it leaks (the first wedge, nearer the cava); the re-wedge brings it to the usual place, past the bridge. */
export const WITHDRAW_D = 40;
/** The bridge's radius as a share of the trunk's there. */
export const BRIDGE_RADIUS_K = 0.42;

/** What the scene draws: where the tip stands (1 the usual wedge, past the bridge; 0 withdrawn, leaking), how much of the bridge shows, how much contrast escapes (each 0..1). */
export interface CommDraw { ahead: number; bridge: number; leak: number }

/** The distance the tip is moved off its place on the route when it stands `ahead` of the withdrawn wedge (1: the usual place, 0: WITHDRAW_D back; the HVPG route only). */
export const aheadD = (r3: Pick<Route3D, 'route'>, ahead: number): number => (r3.route.kind === 'hvpg' ? (clamp(ahead, 0, 1) - 1) * WITHDRAW_D : 0);

export interface BridgeShape { root: Vector3; mouth: Vector3; c1: Vector3; c2: Vector3; length: number; rootD: number }
/** The bridge's curve (a cubic Bezier from the trunk to the neighbouring vein, bowed a little toward the viewer so it reads as a vessel and not a ruled line), or null when the vein is not drawn. */
export function bridgeShape(r3: Pick<Route3D, 'route' | 'centre'>, mhv: Centreline | null): BridgeShape | null {
  if (r3.route.kind !== 'hvpg' || !mhv) return null;
  const rootD = r3.route.free - BRIDGE_BACK, root = r3.centre(rootD, new Vector3());
  const [mx, my, mz] = mhv.pointAt(BRIDGE_MOUTH_U), mouth = new Vector3(mx, my, mz);
  const span = mouth.clone().sub(root), length = span.length();
  // (it leaves the trunk running toward the cava and enters the neighbour running toward it, as a tributary joins: both ends lie along their vein, the middle bends)
  const out = r3.centre(rootD - 6, new Vector3()).sub(root).normalize();
  const [bx, by, bz] = mhv.pointAt(Math.min(1, BRIDGE_MOUTH_U + 0.08)), into = new Vector3(bx, by, bz).sub(mouth).normalize();
  return { root, mouth, c1: root.clone().addScaledVector(out, length * 0.3), c2: mouth.clone().addScaledVector(into, -length * 0.3), length, rootD };
}
/** The point at share t (0 at the trunk, 1 at the neighbouring vein) of the bridge. */
export function bridgeAt(b: BridgeShape, t: number, out = new Vector3()): Vector3 {
  const s = 1 - t, a = s * s * s, c = 3 * s * s * t, d = 3 * s * t * t, e = t * t * t;
  return out.set(a * b.root.x + c * b.c1.x + d * b.c2.x + e * b.mouth.x, a * b.root.y + c * b.c1.y + d * b.c2.y + e * b.mouth.y, a * b.root.z + c * b.c1.z + d * b.c2.z + e * b.mouth.z);
}

const kept = new Map<string, BridgeShape | null>();
/** The bridge as the drawn anatomy has it now (kept by the join mode and the trunk's own point, so a change of either lays it again). */
export function bridgeOfRoute(r3: Route3D): BridgeShape | null {
  const key = `${smoothJoinsOn()}|${r3.centre(r3.route.free - BRIDGE_BACK, new Vector3()).toArray().map((x) => x.toFixed(4)).join(',')}`;
  if (!kept.has(key)) kept.set(key, bridgeShape(r3, centrelineOf(BRIDGE_VEIN)));
  return kept.get(key)!;
}

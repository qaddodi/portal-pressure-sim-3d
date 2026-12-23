// The hepatic vein-to-vein communication (hvpg-wedge.ts) as a real tributary of the middle hepatic vein, drawn by the vein system:
// the same tube, junction, colour and outline; a drawing choice, not anatomy (the engine knows only that a communication exists).
import { PLACED_EDGE_3D, toPlane } from '../anatomy/placed-network.ts';
import { firstPieceOf } from '../anatomy/whole-pieces.ts';
import { type BranchItem, type BranchSet } from './liver-branches.ts';

export const BRIDGE_HOST = 'MHV_IVC', BRIDGE_WHEN = 'hv-comm', BRIDGE_VEIN_ID = `${BRIDGE_HOST}~F:${BRIDGE_WHEN}`;
/** The trunk piece it leaves, and how far along it (0 to 1) the wedge route's point lies 33 route units behind the usual tip (procedures/bridge.ts BRIDGE_BACK). */
export const BRIDGE_TRUNK = firstPieceOf('RHV_IVC'), BRIDGE_TRUNK_AT = 0.968;
/** Where it enters the middle vein (a share of the piece, from its outer end): past the faded outer stretch, where the vein is drawn whole. */
export const BRIDGE_MOUTH_AT = 0.6;
/** Its width at the middle vein, as a share of that vein's. */
export const BRIDGE_K = 0.5;
type V3 = readonly [number, number, number];
const BRIDGE_POINTS = 14;
/** Its width where it ends inside the middle vein (a share of its own), over the last share of its length: it narrows to a point under the vein's wall, so its end leaves no lobe. */
const MOUTH_TAPER = 0.3, MOUTH_SPAN = 0.16;
/** How far the mouth rides toward the viewer (scene units): its fill lies over the vein's wall where they cross, as the vein's rings are wider than the bridge. */
const BRIDGE_LIFT = 0.03;
/** How far along the cubic the course runs: it stops inside the vein's near half, so its end never reaches the far wall. */
const BRIDGE_END_T = 0.9;

const at = (c: readonly (readonly number[])[], s: number): { p: V3; t: V3 } => {
  let total = 0; const cum = [0];
  for (let i = 1; i < c.length; i++) { total += Math.hypot(c[i]![0] - c[i - 1]![0], c[i]![1] - c[i - 1]![1], c[i]![2] - c[i - 1]![2]); cum.push(total); }
  const want = Math.min(1, Math.max(0, s)) * total;
  let i = 1; while (i < c.length - 1 && cum[i]! < want) i++;
  const a = c[i - 1] as V3, b = c[i] as V3, w = (want - cum[i - 1]!) / Math.max(1e-9, cum[i]! - cum[i - 1]!), d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
  return { p: [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w], t: [(b[0] - a[0]) / d, (b[1] - a[1]) / d, (b[2] - a[2]) / d] };
};

/** The course in flow order, out of the trunk and into the middle vein: a cubic leaving toward the cava and entering along the vein. */
export function bridgeCourse(): [number, number, number][] {
  const root = at(PLACED_EDGE_3D[BRIDGE_TRUNK]!, BRIDGE_TRUNK_AT), mouth = at(PLACED_EDGE_3D[BRIDGE_HOST]!, BRIDGE_MOUTH_AT);
  const span = [mouth.p[0] - root.p[0], mouth.p[1] - root.p[1], mouth.p[2] - root.p[2]] as const, length = Math.hypot(...span);
  const c1 = [0, 1, 2].map((k) => root.p[k]! + root.t[k]! * length * 0.3), c2 = [0, 1, 2].map((k) => mouth.p[k]! - mouth.t[k]! * length * 0.55);
  return Array.from({ length: BRIDGE_POINTS }, (_, i) => {
    const t = (i / (BRIDGE_POINTS - 1)) * BRIDGE_END_T, s = 1 - t, w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    const at3 = (k: number): number => w[0]! * root.p[k]! + w[1]! * c1[k]! + w[2]! * c2[k]! + w[3]! * mouth.p[k]!;
    return [at3(0), at3(1), at3(2) + BRIDGE_LIFT * t * t];
  });
}

/** The group: one vein on the middle hepatic vein's piece. `hostW` is that vein's width in figure units (network.ts NETWORK_HOST_W). */
export function bridgeVeinSet(): BranchSet {
  const { pts, z } = toPlane(bridgeCourse());
  const it: BranchItem = {
    k: BRIDGE_K, fan: true, when: BRIDGE_WHEN, src: null, out: false, pts, dz: pts.map(() => 0), zs: z, taper: [0.7, MOUTH_TAPER], taperSpan: [1, MOUTH_SPAN], join: 1,
  };
  return { host: BRIDGE_HOST, when: BRIDGE_WHEN, span: [BRIDGE_MOUTH_AT - 0.05, BRIDGE_MOUTH_AT + 0.05], list: [it] };
}

let live = 0;
/** How far the group is asked for now (0 or 1): the presence and the draw read it, so an absent bridge costs no draw call. */
export const bridgeLive = (): number => live;
export const setBridgeLive = (v: number): void => { live = v; };

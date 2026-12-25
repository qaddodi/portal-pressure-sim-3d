// THE PLACED VESSEL NETWORK (anatomy integration plan, section 3.1; docs/approved/anatomy-placement.md, frozen round 16). The approved placement describes WHOLE vessels (ivc, pv, sv, ...); the app
// draws the engine's PIECES of them (ILI_IVC, IVC_IS_1, ...), because the engine cuts a vein where a shunt or a collateral joins it. This turns the one into the other, in 3D, once at load.

// The stages are in placed/ (buildPlaced below runs them in order). Pure data, no three.js, no reader of network.ts (network.ts reads this).
import { xPlane, yPlane } from '../figure-frame.ts';
import { WHOLE_PIECES, firstPieceOf } from './whole-pieces.ts';
import { lengthOf, nearestOn, type V3 } from './placed/curve.ts';
import { landEnds } from './placed/landings.ts';
import { drawPieces, type Drawn, type PlacedSplit } from './placed/pieces.ts';
import { clearTracts, laySewnCourses, turnSewnEnds } from './placed/tracts.ts';
import { mainCourses } from './placed/trunks.ts';

/** Whole vessel (the placement's key) -> its engine pieces in flow order: read from the engine's junction table, never listed here (whole-pieces.ts). */
export { WHOLE_PIECES };
export { FAIR_TURN, type V3 } from './placed/curve.ts';
export { RUNON_WINDOW } from './placed/joins.ts';
export { DIPS_DRAWN } from './placed/landings.ts';
export { SEWN_HEAD_R, SEWN_MIN } from './placed/tracts.ts';
export { HV_TRUNK_R } from './placed/trunks.ts';
export { HV_OSTIA, JNODE, PLACED_BRANCHES, SEWN_ENDS, wholeOf } from './placed/wholes.ts';
export type { PlacedSplit };
type P2 = [number, number];

/** What the sewn ends' turn gives on the screen (tests/shunt-continuity.test.ts): from SEWN_FRONT_FROM of the two radii past its mouth out to SEWN_FRONT_TO along it, a sewn shunt's wall clears
 *  its host's wall, in the front view, by at least SEWN_FRONT_GAP of its own radius (it is never a second tube lying along its host). */
export const SEWN_FRONT_GAP = 0.3, SEWN_FRONT_FROM = 3, SEWN_FRONT_TO = 0.6;

/** The four stages, each working on what the one before it made. */
function buildPlaced(): { drawn: Drawn; hvTrunk: { at: V3; length: number }; sewnMouths: Record<string, readonly [V3, V3]> } {
  // every course made dense and relaxed as the mock makes it, two vessels that carry on into one another made ONE smooth curve, and the main vessels' branches landed on their hosts
  const { courses, hvTrunk } = mainCourses();
  // the collaterals' and shunts' ends landed, and each engine node and junction placed along its whole
  const landings = landEnds(courses);
  // each whole cut into its engine pieces there, the draw-only branches hung on their hosts, and the liver beds laid between them
  const drawn = drawPieces(courses, landings);
  // the stents and shunts turned off their hosts, cleared of every other vessel, and the routed courses laid over
  turnSewnEnds(courses, drawn.edge);
  clearTracts(drawn, landings.beside);
  return { drawn, hvTrunk, sewnMouths: laySewnCourses(drawn.edge) };
}
/** Built once, at load: the approved placement is the app's only anatomy. */
const { drawn, hvTrunk, sewnMouths } = buildPlaced();

export const PLACED_EDGE_3D: Record<string, V3[]> = drawn.edge;
export const PLACED_NODE_3D: Record<string, V3> = drawn.node;
export const PLACED_SPLIT: Record<string, PlacedSplit> = drawn.split;
export const PLACED_CAUDATE_VEINS: V3[][] = drawn.caudate;
export const PLACED_CAUDATE_R: number[] = drawn.caudateR;
/** The two mouths (first and last points) of each re-laid surgical shunt as the placement puts them, before its course is laid over (scripts/gen-sewn-courses.mjs lays between them). */
export const PLACED_SEWN_MOUTHS: Record<string, readonly [V3, V3]> = sewnMouths;
/** The common trunk as drawn: the left hepatic vein's piece, the point where the middle one joins it, and its length to the cava's wall (scene units). */
export const PLACED_HV_TRUNK: { piece: string; joiner: string; at: V3; length: number } = { piece: 'LHV_IVC', joiner: 'MHV_IVC', ...hvTrunk };

/** A course as plane points and depths. */
export const toPlane = (c: readonly V3[]): { pts: P2[]; z: number[] } => ({ pts: c.map((p): P2 => [xPlane(p[0]), yPlane(p[1])]), z: c.map((p) => p[2]) });
/** Plane projections: the courses in the figure's units, for the rules written in them (joins, coils, strands), and their depths. */
export const PLACED_PATH_PLANE: Record<string, readonly (readonly [number, number])[]> = {};
export const PLACED_Z: Record<string, readonly number[]> = {};
export const PLACED_NODE_PLANE: Record<string, readonly [number, number]> = {};
for (const [id, c] of Object.entries(PLACED_EDGE_3D)) { const { pts, z } = toPlane(c); PLACED_PATH_PLANE[id] = pts; PLACED_Z[id] = z; }
for (const [n, p] of Object.entries(PLACED_NODE_3D)) PLACED_NODE_PLANE[n] = [xPlane(p[0]), yPlane(p[1])];

/** The cava's piece the caudate veins open into (vessels/caudate-veins.ts CAUDATE_HOST): the piece their ends lie on, wherever the cava is cut (the DIPS lands at the caudate's foot, below them). */
export const PLACED_CAUDATE_HOST: string = (() => {
  const ends = PLACED_CAUDATE_VEINS.map((c) => c[c.length - 1]!);
  if (!ends.length) return firstPieceOf('IVC_IS');
  let best = firstPieceOf('IVC_IS'), bd = Infinity;
  for (const id of WHOLE_PIECES.ivc!) {
    const c = PLACED_EDGE_3D[id];
    if (!c) continue;
    const d = Math.max(...ends.map((p) => nearestOn(c, p).d));
    if (d < bd) { bd = d; best = id; }
  }
  return best;
})();
/** Where along `host`'s piece (0 to 1, by length) the point nearest `p` lies. */
export function shareOn(host: string, p: V3): number {
  const c = PLACED_EDGE_3D[host]!, h = nearestOn(c, p);
  return h.s / lengthOf(c);
}

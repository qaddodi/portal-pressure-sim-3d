// THE ANATOMY SOURCE (anatomy integration plan, phase 1: /mnt/project-files/anatomy-integration-plan.md; approved by Mohammad 24 Nov 2026).
// Every place in the app that reads where an organ or a vessel is reads it here, and nowhere else: the vessels' courses and the stations, the sets that say how a vessel is
// drawn, and the camera regions the slides frame. It exports the 2D figure's own data (paths.copied.ts, the decks' region boxes: the engine's topology, names and regions the
// placed network and the cameras build on) and the approved placement (placed-bounds.ts, placed-organs.generated.ts), which is what the figure draws (tests/anatomy-source.test.ts
// freezes what every reader gets). The lint rule `anatomy-through-source` (scripts/lint-rules.mjs) keeps it the only door: no file outside src/scene/anatomy imports the copied courses or regions.
import * as COPIED from '../vessels/paths.copied.ts';
import { JUNCTION_PIECES } from '../../engine/hales/portal/topology.js';
import { PLEXUS_EDGES } from '../../engine/vessel-data.ts';
// (the vessels the 2D figure draws behind the organs are the occlusion table's rows, scene/compositor.ts OCCLUSION: the veil copies, the organ veil and the focus reveal read the one table)
import { vesselsBehind } from '../compositor.ts';
export { NODE_POS_2D, EDGE_PATH_2D, HIDDEN_NODES } from '../vessels/paths.copied.ts';
// The 2D sets name a vein by the piece ids the 2D engine cut it into (`IVC_IS_1`, `ILI_IVC_1`). The engine's junction table cuts a vein at every row (27 Nov),
// so a set that has a vein has ALL its pieces, whatever their number: a host in the set brings every piece of it.
const pieces = JUNCTION_PIECES as Record<string, readonly string[]>;
const wholeVeins = (ids: ReadonlySet<string>): ReadonlySet<string> => new Set([...ids].flatMap((id) => (pieces[id] ? [...pieces[id]!] : [id])));
// (HIDDEN_EDGES, the edges modelled and never drawn, also holds the plexus edges, which no 2D figure had: engine/vessel-data.ts)
export const HIDDEN_EDGES = new Set([...wholeVeins(COPIED.HIDDEN_EDGES), ...PLEXUS_EDGES]) as ReadonlySet<string>;
export const ANAT_HIDDEN = wholeVeins(COPIED.ANAT_HIDDEN), CONTEXT_EDGES = wholeVeins(COPIED.CONTEXT_EDGES), NEEDS_C3 = wholeVeins(COPIED.NEEDS_C3);
export { FIGURE_EDGES, figureEdge } from '../../engine/vessel-data.ts';
export const IVC_EDGES = wholeVeins(COPIED.IVC_EDGES), BACK_EDGES = wholeVeins(new Set(vesselsBehind())), REX_UNDER = wholeVeins(COPIED.REX_UNDER);
export { REGIONS_2D, CIRC_REGIONS_2D } from '../../decks/ag/regions.generated.ts';
export { REGIONS as REGIONS_HP, CIRC_REGIONS as CIRC_REGIONS_HP } from '../../decks/hp/regions.copied.ts';

/** Which placement the source holds. Since the cut-over (Mohammad, 24 Nov 2026 5:31 PM ET: "After the thread is done make this the default and remove the old"; done 25 Nov) it is the approved placement only
 *  (docs/approved/anatomy-placement.md), with one path through the code; the 2D figure's own placement was last the default at commit f17b151a. The baked skins' digest carries the name (skin/baked.ts). */
export type AnatomyId = 'placed';
export const ANATOMY_ID: AnatomyId = 'placed';

/** The approved placement by name (placed-bounds.ts): each engine edge's placed course, each node's place, each organ part's 3D box, the camera regions as lists of names, and the
 *  organs' placed silhouettes and name anchors (placed-organs.generated.ts, measured once by scripts/gen-placed-organs.mjs). The cameras and the organ names read them. */
export {
  placedEdge, placedNode, placedMorph, placedBoxOfName, RECTUM_SEEN_Y, ESO_SEEN_Y, todayBoxOfName, boxOfNames, growBox3, box2Of, centreOf, unionBox3, REGION_SUBJECTS, placedRegionBox,
  subjectOfBox2, placedBoxOfBox2, FIGURE_NAMES, VISIBLE_FIGURE_NAMES, WHOLE_OF, GROW, GROW_FLOOR, type Box3, type Box2,
} from './placed-bounds.ts';
export { PLACED_ORGAN_BOX, PLACED_ORGAN_RINGS, PLACED_ORGAN_NAMES } from './placed-organs.generated.ts';

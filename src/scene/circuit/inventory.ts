// Which map nodes get a skin (skins.ts INVENTORY), read on the map's own courses and widths: a leaf of skins.ts, so map-sewn.ts reads it with no import cycle (docs/layers.md).
import { NETWORK, cutEnd, type NetVessel } from '../vessels/network.ts';
import { indexOf } from '../../engine/vessel-data.ts';
import { GROW_REACH, MAX_ARMS, MIN_ARMS, PHASE_2_NODES, SKIN_REACH, growerEndsByNode, permanentEndsByNode, routeVeinGrows } from '../vessels/skin/inventory.ts';
import { SKIN_GROWERS, type SkinArm, type SkinJunction, type Vec3 } from '../vessels/skin/types.ts';
import { COURSES } from './course.ts';
import { MAP_K } from './map.ts';
import { circuitWidthMap } from './width.ts';

/** How far (widest-arm radii) an arm's end may lie from J on the map: the body's SKIN_REACH. Only the arterioles (A_HR, A_HL) end off their station, 7.5 radii beside the bed's comb,
 *  so SIN_R and SIN_L keep their lines (`circuitFallbacks`, tests/circuit-skins.test.ts). */
export const CIRC_SKIN_REACH = SKIN_REACH;
/** The nodes the Circuit welds: the body's own (skin/inventory.ts PHASE_2_NODES, the permanent junctions), as far as the map has all their arms. */
export const CIRCUIT_SKIN_NODES: ReadonlySet<string> = PHASE_2_NODES;

/** A vessel's radius on the map, scene units: half its width at boost 1 with no floor (the width its rings are built at; the live width is the shader's circSwellOf over this). */
export const circuitRadius = (v: Pick<NetVessel, 'widthKind' | 'baseD' | 'circFine'>): number => 0.5 * circuitWidthMap(v.widthKind, v.baseD, 1, v.circFine ?? 1) * MAP_K;

/** A vessel's end on the map course. */
export const endOf = (id: string, end: 0 | 1): Vec3 => { const p = COURSES.get(id)!.curveC.getPointAt(end); return [p.x, p.y, p.z]; };

/** A liver fork's child (`<host>~F:b`) has no tube on the map: the map draws the branch trees (circuit/tubes.ts) instead, so it is not an arm of a map junction. */
const noMapTube = (v: NetVessel): boolean => v.id.includes('~F') && !COURSES.has(v.id);

/** One candidate node of the map: its junction, and why it is not one when it is not. */
interface Candidate { node: string; junction: SkinJunction; far: string[]; why: string | null }

/** Every node the body's inventory would weld (skin/inventory.ts findSkinJunctions), read on the map's courses and widths (J: the widest arm's station). A grower farther than
 *  GROW_REACH is left out and named (`far`); a permanent arm farther than CIRC_SKIN_REACH, or with no map course, makes the node no junction (`why`). */
function candidates(network: readonly NetVessel[], nodes: ReadonlySet<string>): Candidate[] {
  const out: Candidate[] = [], growers = growerEndsByNode(network);
  for (const [node, all] of permanentEndsByNode(network)) {
    if (all.some((e) => cutEnd(e.v.id) === e.end)) continue;
    const ends = all.filter((e) => !noMapTube(e.v));
    const slots = Math.max(0, Math.min(SKIN_GROWERS, MAX_ARMS - ends.length));
    const grow = (growers.get(node) ?? []).filter((e) => COURSES.has(e.v.id)).slice(0, slots);
    if (!nodes.has(node) && !grow.length) continue;
    if (!(ends.length >= MIN_ARMS && ends.length <= MAX_ARMS) && !(ends.length === 2 && grow.length > 0)) continue;
    const mk = (e: { v: NetVessel; end: 0 | 1 }, g: boolean): SkinArm => ({
      vesselId: e.v.id, end: e.end, courseIndex: 0, dataIndex: indexOf(e.v.lensId), lensIndex: indexOf(e.v.lensId), baseD: e.v.baseD, widthKind: e.v.widthKind, restR: circuitRadius(e.v),
      ...(g ? { grow: true } : {}),
    });
    if (ends.some((e) => !COURSES.has(e.v.id))) { out.push({ node, junction: { node, J: [0, 0, 0], arms: [] }, far: [], why: 'an arm has no map course' }); continue; }
    const sorted = ends.map((e, i) => ({ ...e, i, r: circuitRadius(e.v) })).sort((a, b) => b.r - a.r || a.i - b.i);
    const J = endOf(sorted[0]!.v.id, sorted[0]!.end);
    const j: SkinJunction = { node, J, arms: [...sorted.map((e) => mk(e, routeVeinGrows(e.v.id, sorted))), ...grow.map((e) => mk(e, true))] };
    const reach = circuitReach(j), far = j.arms.filter((a, i) => a.grow && reach[i]! > GROW_REACH).map((a) => a.vesselId);
    const near: SkinJunction = far.length ? { ...j, arms: j.arms.filter((a) => !far.includes(a.vesselId)) } : j;
    const nr = circuitReach(near);
    if (Math.max(...near.arms.map((a, i) => (a.grow ? 0 : nr[i]!))) > CIRC_SKIN_REACH) { out.push({ node, junction: near, far, why: 'an arm ends too far from the station' }); continue; }
    out.push({ node, junction: near, far, why: null });
  }
  return out;
}

/** Every junction of the map that gets a skin (see `candidates`). */
export function findCircuitJunctions(network: readonly NetVessel[] = NETWORK, nodes: ReadonlySet<string> = CIRCUIT_SKIN_NODES): SkinJunction[] {
  return candidates(network, nodes).filter((c) => !c.why).map((c) => c.junction);
}

/** The growing arms the map's inventory leaves out of a skin because they end too far from its node (`node:vessel`; a test pins the list). */
export function circuitFarGrowers(network: readonly NetVessel[] = NETWORK): string[] {
  return candidates(network, CIRCUIT_SKIN_NODES).flatMap((c) => c.far.map((id) => `${c.node}:${id}`));
}

/** The nodes of the body's inventory the map does not weld, and why (a test pins the list: a new one fails until someone looks). */
export function circuitFallbacks(network: readonly NetVessel[] = NETWORK): { node: string; why: string }[] {
  return candidates(network, CIRCUIT_SKIN_NODES).filter((c) => c.why).map((c) => ({ node: c.node, why: c.why! }));
}

/** How far each arm's end lies from J on the map, in radii of the widest arm. */
export function circuitReach(j: SkinJunction): number[] {
  return j.arms.map((a) => { const e = endOf(a.vesselId, a.end); return Math.hypot(e[0] - j.J[0], e[1] - j.J[1], e[2] - j.J[2]) / j.arms[0]!.restR; });
}

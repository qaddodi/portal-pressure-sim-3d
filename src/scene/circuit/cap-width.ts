// Half the drawn width (px) of the vessel a station's caption stands beside, on the map as it is zoomed now: the caption keeps that much further off its line, so a
// thick map line never runs under its own name.
import { LABEL_VESSEL } from '../../ui/action/read.ts';
import { NETWORK_BY_ID } from '../vessels/network.ts';
import { circBoostOf } from './map.ts';
import { circuitWidthMap } from './width.ts';
import { CIRCUIT_NODES, CIRCUIT_TREES } from './data.ts';
import { courseOf } from './paths.ts';

/** Half the drawn width (px) of a vessel on the map as it is zoomed now; a vessel with no entry takes a plain vein's width. `scale`: the map's CSS pixels per map unit. */
export function halfWidthOfVessel(vessel: string, scale: number): number {
  const boost = circBoostOf(scale), perPx = scale > 0 ? Math.min(40, 1 / scale) : 0, v = NETWORK_BY_ID.get(vessel);
  const w = v ? circuitWidthMap(v.widthKind, v.baseD, boost, v.circFine ?? 1, perPx) : circuitWidthMap(0, 6, boost, 1, perPx);
  return 0.5 * w * scale;
}
/** How far (map units) a vessel drawn as a bundle of branches reaches across its station: the sinusoids' strands stand 30 above and below their lane. 0 for a single tube. */
export function bundleReach(station: string): number {
  const trees = CIRCUIT_TREES[LABEL_VESSEL[station] ?? ''], at = CIRCUIT_NODES[station]?.at;
  if (!trees || !at) return 0;
  return Math.max(...trees.flatMap((b) => courseOf(b.d).map((p) => Math.abs(p[1] - at[1]))));
}
/** Half what is drawn across a station: its vessel's width, or its whole bundle, so a name stands clear of the branches and not among them ("Sinusoids 8.8" struck through, review 24 Dec).
 *  A station without a vessel of its own (an inner or minor station) takes a plain vein's width. */
export const halfWidthPx = (station: string, scale: number): number => bundleReach(station) * scale + halfWidthOfVessel(LABEL_VESSEL[station] ?? '', scale);

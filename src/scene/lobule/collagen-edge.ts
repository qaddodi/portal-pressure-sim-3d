// The numbers the collagen's growth shares between the arrival times (collagen-tau.ts), the plate shader and the tests. Plan 49b (Mohammad, 23 Nov 2026: "this looks 3D", "the fibrosis should look like ropes, not like a big blob", "it has to maintain the cel shadedness"):
// the septa and the tracts are painted as CORDS (collagen-cords.ts), flat fill, one flat shade band, a thin deeper edge line, so the analytic edge, fade and rope relief that Plans 47 to 49 computed for a filled band are gone; what is left is where a band's arrival time reaches and how a tract's disc grows.
// Pure numbers, no three: the arrival times (node) and the shader read the same ones.
import { TAU_LO, TAU_MAX, TAU_SPAN } from './growth.ts';

/** The plate's side in pixels and its half side in lobule radii (plate.ts PLATE_PX and PLATE_BOX: tests/collagen-cords.test.ts holds them equal; not imported here so the arrival times stay free of three). */
export const EDGE_PLATE_PX = 2048, EDGE_BOX = 1.22;


/** The tract's radius in lobule radii (geometry.ts rt) and in plate px. */
export const TRACT_RT = 0.1;
export const TRACT_RT_PX = (TRACT_RT * EDGE_PLATE_PX) / (2 * EDGE_BOX);

/** The tract's front radius in plate px at growth p: the inverse of the arrival times' old rule (the tract of radius rt (0.8 + 0.9 g) is whole at g), so the disc grows as it always did, from 0.8 rt at the first arrival to the cuff's edge at full growth. The cords inside it show as it passes. */
export const tractFrontPx = (p: number): number => TRACT_RT_PX * (0.8 + 0.9 * ((p - TAU_LO) * TAU_MAX) / TAU_SPAN);
/** The tract's growth front is SOFT (Mohammad, 23 Nov 2026: "a hard-edged pale disc ... clipped straight"): the painted tract (collagen-paint.ts paintTract) has no rim, its bundles and the cuff's reach about 1.2 x the old radius, so the front sits TRACT_FRONT_K times
 *  further out and fades over TRACT_SOFT of itself either side of that radius, never cutting a bundle. */
export const TRACT_FRONT_K = 1.45, TRACT_SOFT = 0.18;
/** How far from a tract's centre its painted bundles and collar reach, plate px (measured on the painted tract layer, alpha above 0.03: tests/collagen-relief.test.ts keeps it); the front is whole by here at growth 1. */
export const TRACT_REACH_PX = 192;
export const PX_PER_R = EDGE_PLATE_PX / (2 * EDGE_BOX);
/** The front's radius and its half width (plate px) at growth p. */
export const tractRadiusPx = (p: number): number => TRACT_FRONT_K * tractFrontPx(p);
export const tractSoftPx = (p: number): number => TRACT_SOFT * tractRadiusPx(p);
/** The tract's signed edge distance (plate px, + inside) of a pixel r plate px from the tract's centre. */
export const tractEdge = (p: number, r: number): number => tractRadiusPx(p) - r;

// A tract's own collar is spared the plate's fade past the hexagon (docs/approved/fibrosis.md "Except a tract's own collar"): whole to its reach, easing away by COLL_TRACT_EASE times it.
export const COLL_TRACT_REACH = TRACT_REACH_PX / PX_PER_R, COLL_TRACT_EASE = 1.2;
/** The share kept at a plate point (lobule radii) by that rule alone; plate.ts tractKeep is its twin. */
export function collagenKeep(x: number, y: number): number {
  let d = Infinity;
  for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; d = Math.min(d, Math.hypot(x - Math.cos(a), y - Math.sin(a))); }
  const t = Math.min(1, Math.max(0, (d - COLL_TRACT_REACH) / (COLL_TRACT_REACH * (COLL_TRACT_EASE - 1))));
  return 1 - t * t * (3 - 2 * t);
}

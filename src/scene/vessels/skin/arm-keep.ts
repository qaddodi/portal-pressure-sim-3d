// A junction skin shares its pixels among its arms by weight, and dissolves each pixel by the blended presence
// of the arms that own it (skin/shaders.ts `pres`: the skin comes and goes with the tubes, never beside them).
// Mohammad, 9 Dec 2026: "there's a hole in the SVC into the RA", a small dark dot with a screen-door edge
// on the superior cava, left of its middle, just above the epigastric vein's landing.
//
// ROOT CAUSE: the epigastric veins (EPI_SVC, EPI_ILI) are drawn only while the umbilical route is open
// (network.ts presenceOf, NEEDS_C3), so in every patient without it their tube is not drawn and its presence
// at the seam is 0. The skin at SVC_E still gave that arm its weight, and the arm's weight does not stop at
// its own stub: it runs on over the cava's wall (measured, healthy patient at a close view: 1132 pixels of the
// cava's lumen carry some of the epigastric arm's weight, about 288 pixels' worth dissolved). The cava's own
// tube is cut away under the skin, so every pixel the dither threw away was a hole onto the atrium behind.
// It is the 21 Nov hole at a closed collateral (a growing arm that is not there hands its weight to the arms
// that stay, skin-object.ts setKeep) again, for the one kind of arm that is permanent in the skin and yet not
// always drawn. A liver bed is the other, and is left as it is: the body never draws it, so nothing of the
// skin is meant to stand where it owns.
// SECOND ROUND (10 Dec): that was not the whole cause. A render from the patient's left showed a round hole, the arm's own mouth: with the vein out,
// its permanent arm left an opening in the cava's wall that you look down the stub into. Where two arms stay to run on, the skin now carries the vein
// as a GROWING arm (inventory.ts findSkinJunctions: weld 0 with the route out, the tubes run on whole). This file's rule stays for the nodes where
// the vein is still a permanent arm (the epigastric node itself, where both veins are route veins).
import { NEEDS_C3_IDS } from '../network.ts';
import { graftHides } from '../graft-vessels.ts';

/** The vessels drawn only while a route is open (the epigastric veins): permanent arms of their skin whose tube is often not there. */
export const ROUTE_ARMS: ReadonlySet<string> = NEEDS_C3_IDS;

/** A permanent arm whose tube can be away: a route vein, or a left-lobe vessel while the liver is a graft. */
const comesAndGoes = (id: string): boolean => ROUTE_ARMS.has(id) || graftHides(id);

/**
 * Whether an arm's weight stays in its skin. A route arm whose tube has nothing at its seam (presence 0)
 * hands its weight to the arms that stay, as a closed collateral does, as long as another arm is there to take it.
 * `othersThere` is true when some other arm of the skin is drawn (an arm that is never hidden counts, whatever
 * its fade, so a dissolving body never unkeeps everything; a growing or route arm counts by its own presence).
 * Every other arm keeps its weight.
 */
export function armKept(id: string, presence: number, othersThere: boolean): boolean {
  return !(comesAndGoes(id) && !(presence > 0) && othersThere);
}

/** `othersThere` for arm `i` of a skin: the other arms' presences and who they are. */
export function othersThereFor(i: number, arms: readonly { id: string; grow: boolean }[], presence: readonly number[]): boolean {
  return arms.some((x, j) => j !== i && (presence[j]! > 0 || !(x.grow || comesAndGoes(x.id))));
}

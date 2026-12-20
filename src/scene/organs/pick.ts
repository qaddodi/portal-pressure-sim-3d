// What a tap on an organ opens, as the original decides it (stage-hover.js organAt / ORGAN_OF, stage.js pick). Only three organs take a tap: the liver, the right heart (its
// atrium too) and the spleen; the stomach, bowel, colon, duodenum and kidney are drawn but never picked, so a tap on them (or on the gut over the liver) falls through to the organ
// beneath, or to nothing. The belly's fluid is the fourth target ('abdomen', below the ascites surface), which opens the Ascites instrument rather than a card.
export const LIVER_SPLIT_X = 640;   // anatomy.js: the liver's right lobe lies left of this plane x, the left lobe right of it

/** The original organ ids that take a tap, and the card each opens (stage-hover.js ORGAN_OF: heart-ra is the heart's). */
export const PICK_OF: Readonly<Record<string, 'liver' | 'heart' | 'spleen'>> = { liver: 'liver', heart: 'heart', 'heart-ra': 'heart', spleen: 'spleen' };

/** The approved placement's gut parts: one gut surface in front of the vessels, so a tap on it lights the part it is on (layer.ts pickGut). They have no card: the tap outlines the part. */
export type GutPart = 'stomach' | 'duodenum' | 'bowel' | 'colon';

export type FigureHit =
  | { type: 'edge'; id: string }
  | { type: 'organ'; id: 'liver' | 'heart' | 'spleen' | 'abdomen' | GutPart; lobe?: 'L' | 'R' };

/** The liver lobe at a plane x (the patient's right is the viewer's left). */
export const lobeAt = (xPlane: number): 'L' | 'R' => (xPlane < LIVER_SPLIT_X ? 'R' : 'L');

/** The target of a tap on organ `og` at plane x (the liver also says its lobe, as the original's selection does). */
export function organHit(og: 'liver' | 'heart' | 'spleen' | 'abdomen' | GutPart, xPlane: number): FigureHit {
  return og === 'liver' ? { type: 'organ', id: og, lobe: lobeAt(xPlane) } : { type: 'organ', id: og };
}

/** The organ-layer meshes a selected organ's outline is drawn on (the heart is two: the ventricle and the atrium). Organs with no mesh (the varices, the fundus) have none. */
export const MESHES_OF: Readonly<Record<string, readonly string[]>> = { liver: ['liver'], heart: ['heart', 'heart-ra'], spleen: ['spleen'], stomach: ['stomach'], duodenum: ['duodenum'], bowel: ['bowel'], colon: ['colon'] };

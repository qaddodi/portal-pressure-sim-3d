// The floor a centred panel's zoom may not go under (CardFrame). A words or data card never zooms: it is cut into more slides instead (screen-cuts.ts). Pure; tests/card-fit-rule.test.ts.
/** Lettering never goes under this on the screen (docs/approved/type.md). */
export const FLOOR_PX = 12;

/** The least zoom a card's contents may take, from the size of its SMALLEST lettering at a zoom of 1 (text-floor.ts smallestPx): the zoom that brings it to 12 px.
 *  Lettering already at or under 12 px cannot be zoomed down at all (1), and neither can a card with no lettering to judge by (1: review 3 Dec P-11, a chart or a plane panel with no
 *  line to judge took 0.5, which drew its 12 px ticks at 6). */
export function floorOf(bodyPx: number): number {
  if (!(bodyPx > 0)) return 1;
  return bodyPx > FLOOR_PX ? Math.ceil((FLOOR_PX / bodyPx) * 1000) / 1000 : 1;
}

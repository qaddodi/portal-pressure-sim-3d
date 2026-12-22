// The words of a chart held to a box (a card's room, a ladder's cell) step down until its layout stands in it.

/** The least a held chart's words step down to, px on the screen. */
export const HELD_TYPE_MIN = 12;
/** The type for a chart in a box `h` high: `f0`, or the largest half step under it whose layout (`need`, px at a type size) stands in the box. Pure.
 *  At 1440 x 900 and 1440 x 780 the words kept the screen's size, the chart drew past its box and was cut or ran into the next row (22 Dec). */
export function heldType(f0: number, h: number | undefined, need: (f: number) => number): number {
  let f = f0;
  while (h != null && h > 0 && f > HELD_TYPE_MIN && need(f) > h) f = Math.max(HELD_TYPE_MIN, f - 0.5);
  return f;
}

/** A kept instrument card's room only ever gets smaller while it stands (Mohammad, 1 Dec, Two inflows 5 to 6: the long-term grid's box grew 30 pt, its footer clipped on the first slide).
 *  The room follows the words beside the card (the plan's `maxH.data` is the column less the words' height), and the guideline chart's layout jumps by a whole step
 *  (loose rows to tight rows, 366 to 329 pt at 345 wide)
 *  where the room crosses its threshold, so a slide whose words are a line taller or shorter, or a header that wraps once the font is in, flipped the same card's height after it landed.
 *  A room that gets smaller only tightens the picture inside the box it has (the lock keeps the box); it is never handed a larger one. Pure; the screen's size takes it afresh. */
export function latchRoom(was: { k: string; room: number } | null, k: string, room: number): { k: string; room: number } | null {
  if (!(room > 0)) return was && was.k === k ? was : null;
  if (!was || was.k !== k) return { k, room };
  return room < was.room ? { k, room } : was;
}

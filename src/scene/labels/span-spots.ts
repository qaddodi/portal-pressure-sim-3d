// Where the reading of a caliper and of a bracket stands beside its mark (figure-cards.ts draws them). Pure, judged in node.
import { type Box, grow, hits, within } from './geometry.ts';
import type { CardOut } from './figure-cards.ts';

/** How far past a caliper's tick its reading's words start, px; and how far under a bracket's line its reading stands. */
export const CAL_GAP = 6;
/** A varix callout's words stand this far (px) past the vessel's wall, so the leader between them has length. */
export const CALLOUT_GAP = 16;
export const SPAN_GAP = 4;
const clearOf = (box: Box, view: Box, hold: readonly Box[], placed: readonly Box[]): boolean =>
  within(box, view) && !hold.some((b) => hits(grow(box, 1), b)) && !placed.some((b) => hits(grow(box, 1), b));

/** The place of a caliper's reading, in line with the caliper: 6 px past its far tick, on the end with room (the one that reads away to the right first). The words are a tag with no leader: the
 *  caliper is the mark. null when neither end has a clear place (then `placeCards` stands the words elsewhere and a leader runs to the nearer tick). */
export function caliperSpot(
  id: string, e: readonly [number, number, number, number], w: number, h: number, view: Box, hold: readonly Box[], placed: readonly Box[], gap = CAL_GAP,
): CardOut | null {
  const len = Math.hypot(e[2] - e[0], e[3] - e[1]) || 1, ux = (e[2] - e[0]) / len, uy = (e[3] - e[1]) / len;
  const ends = [{ x: e[2], y: e[3], dx: ux, dy: uy }, { x: e[0], y: e[1], dx: -ux, dy: -uy }].sort((a, b) => b.x - a.x);
  for (const p of ends) {
    // the words' box touches the point CAL_GAP past the tick along the caliper: its centre is that far plus the box's own reach along the same line
    const reach = Math.abs(p.dx) * w / 2 + Math.abs(p.dy) * h / 2, cx = p.x + p.dx * (gap + reach), cy = p.y + p.dy * (gap + reach);
    const box: Box = { x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 };
    if (clearOf(box, view, hold, placed)) return { id, x0: box.x0, y0: box.y0, box, ok: true, direct: gap === CAL_GAP };
  }
  return null;
}

/** The place of a bracket's reading: centred 4 px under the middle of its line, no leader (the bracket is the mark). null when that place is taken. */
export function spanSpot(
  id: string, line: readonly [number, number, number, number], w: number, h: number, view: Box, hold: readonly Box[], placed: readonly Box[],
): CardOut | null {
  const cx = (line[0] + line[2]) / 2, cy = Math.max(line[1], line[3]) + SPAN_GAP;
  const box: Box = { x0: cx - w / 2, y0: cy, x1: cx + w / 2, y1: cy + h };
  return clearOf(box, view, hold, placed) ? { id, x0: box.x0, y0: box.y0, box, ok: true, direct: true } : null;
}

/** A reading that is still unknown ("…", VALUE_PENDING) stands nowhere: its tag stays hidden until the number is in (it used to show "…" and then change). */
export const isPending = (text: string | undefined): boolean => text === '…';

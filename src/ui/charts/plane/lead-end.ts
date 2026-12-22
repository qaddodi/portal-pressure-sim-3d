// Where a plane chart's leader ends on its name. The layout sizes a name at 0.62 em a letter, wider than the word as drawn, so a leader's end could stop in the air
// beside it (Treatment, "Terlipressin"). Apart from model.ts, which the chart bake reads: a drawing fix must not stale every deck's baked numbers.
import { measure } from '../measure.ts';
import type { PlacedName } from './model.ts';

/** How far off its word a leader may end and still read as that word's, px. */
const SLACK = 3;

/** The leader's end for a name with one: the layout's, or, where that stands off the word, the word's own edge nearest the point. */
export function leadEnd(p: { x: number; y: number }, n: PlacedName, size: number, weight = 600): [number, number] {
  const w = Math.max(...n.lines.map((l) => measure(l, size, weight))), x0 = n.anchor === 'start' ? n.x : n.anchor === 'end' ? n.x - w : n.x - w / 2;
  const top = n.y - 0.72 * size, foot = n.y + (n.lines.length - 1) * 1.2 * size + 0.2 * size, end = n.lead!;
  if (Math.hypot(Math.max(x0 - end[0], 0, end[0] - x0 - w), Math.max(top - end[1], 0, end[1] - foot)) <= SLACK) return end;
  return [Math.min(Math.max(p.x, x0 + SLACK), x0 + w - SLACK), Math.min(Math.max(p.y, top), foot)];
}

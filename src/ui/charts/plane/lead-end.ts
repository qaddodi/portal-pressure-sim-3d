// A plane chart's leaders on paper: each ends on its name's word, sized by the font's table (the layout's guess left one short in "Terlipressin")
// and none runs through another name. The layout is a copy never edited here, so both are put right on its result; tests/notes-chart-names.test.ts.
import { leadHitsBox } from '../dot-labels.ts';
import { measure } from '../measure.ts';
import type { Box, Fr, PlacedName } from './model.ts';
import { oneLineNames, oneLineText } from './one-line.ts';

/** How far off its word a leader may end and still read as that word's, px. */
const SLACK = 3;
type Pt = { x: number; y: number };

/** A name's box, or a line's own word's, as drawn. */
export function wordOf(n: Pick<PlacedName, 'x' | 'y' | 'anchor' | 'lines'>, size: number, weight: number): Box {
  const w = Math.max(...n.lines.map((l) => measure(l, size, weight))), x0 = n.anchor === 'start' ? n.x : n.anchor === 'end' ? n.x - w : n.x - w / 2;
  return [x0, n.y - 0.72 * size, x0 + w, n.y + (n.lines.length - 1) * 1.2 * size + 0.2 * size];
}

/** The leader's end for a name with one: the layout's, or, where that stands off the word, the word's own edge nearest the point. */
export function leadEnd(p: Pt, n: PlacedName, size: number, weight = 600): [number, number] {
  const [x0, top, x1, foot] = wordOf(n, size, weight), end = n.lead!;
  if (Math.hypot(Math.max(x0 - end[0], 0, end[0] - x1), Math.max(top - end[1], 0, end[1] - foot)) <= SLACK) return end;
  return [Math.min(Math.max(p.x, x0 + SLACK), x1 - SLACK), Math.min(Math.max(p.y, top), foot)];
}

/** A name whose leader runs through another is handed back to the one-line pass as a broken name, to find a place by its own dot;
 *  with none clear it stays (Circuit, "Cirrhosis + meal" at the plot's foot, its leader through "Healthy"). */
export function clearLeads(
  at: readonly Pt[], names: readonly (PlacedName | null)[], pr: number, fr: Fr, fs: number, avoid: readonly Box[], walls: readonly Box[], weight = 600,
): (PlacedName | null)[] {
  const through = names.map((n, i) => {
    if (!n?.lead) return false;
    const [x, y] = leadEnd(at[i]!, n, n.fs ?? fs, weight);
    return names.some((o, j) => !!o && j !== i && leadHitsBox([at[i]!.x, at[i]!.y, x, y], wordOf(o, o.fs ?? fs, weight)));
  });
  if (!through.includes(true)) return [...names];
  const again = oneLineNames(at, names.map((n, i) => (n && through[i] ? { ...n, lead: null, lines: ['', oneLineText(n.lines)] } : n)), pr, fr, fs, avoid, walls, weight);
  return names.map((n, i) => (through[i] && again[i]!.lines.length === 1 ? again[i]! : n));
}

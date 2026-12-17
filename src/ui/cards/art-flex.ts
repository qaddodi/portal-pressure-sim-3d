// A chart panel (a slide's `visual`) never zooms its words to its room (Mohammad, 17 Dec: text never shrinks): its drawings give way, and what they cannot give is the split table's.
// The card writes `--pz-art-w`, the width each drawing is drawn at. Pure; tests/walls-card-fits.test.ts.
import { CHART_VISUALS } from '../../decks/charts.ts';

/** The narrowest a drawing is drawn (px): under this its labels no longer stand inside it. */
export const ART_MIN_W = 180;
/** Whether the panel's visual is a chart, whose words the panel never zooms. */
export const isChartPanel = (visual: string | undefined): boolean => !!visual && (CHART_VISUALS as readonly string[]).includes(visual);
/** Whether the chart's drawings take `--pz-art-w` (the others flex on their own: the ladders' charts and strips, cell-fit.ts). */
export const flexesArt = (visual: string | undefined): boolean => visual === 'walls';

/** The width of each of `arts` drawings (`ratio` as tall as wide) so a panel `total` px tall at `full` stands inside `room`: `full` if it does, never under ART_MIN_W. Linear, exact. */
export function artWidth(total: number, room: number, arts: number, ratio: number, full: number): number {
  if (!(room > 0) || !(total > room) || !(arts > 0) || !(ratio > 0) || !(full > 0)) return full;
  return Math.max(Math.min(ART_MIN_W, full), full - (total - room) / (arts * ratio));
}

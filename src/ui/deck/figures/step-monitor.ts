// A procedure step's monitor as the notes print it in a panel of its figure group (figures/proc-steps.ts, notes-charts.ts stepCharts): pure, for node.
import { HVPG_TEXT } from '../../tests/ir/copied/monitor.copied.js';
import { SCRIPT_IDS, scriptById } from '../../tests/ir/copied/reading-scripts.copied.js';
import { PANEL_MIN_SHARE, sheetBox } from '../notes-pages.ts';
import { roomOf } from '../notes-wrap.ts';

/** The width a procedure step's monitor is laid out at, px: it prints in a panel of its figure group, about 50 to 90 mm wide, where a monitor laid out at PRINT_CHART_W printed its words at
 *  4 pt (HVPG Fig. 10, review item 15, 14 Dec). Laid out at 260 px, the card's 12 px words print at 6.5 pt or more in a 50 mm panel, the print floor. */
export const STEP_CHART_W = 260;
/** The words a monitor shows before its tracing starts or while it waits (the catheter's and the readings' notes): a step whose monitor says one has no tracing to print. */
export const MONITOR_WAITS: readonly string[] = [HVPG_TEXT.notes.idle, HVPG_TEXT.notes.wait,
  ...SCRIPT_IDS.flatMap((id) => { const n = (scriptById(id) as { notes?: { idle?: string[]; wait?: string[] } } | null)?.notes; return [n?.idle ?? [], n?.wait ?? []]; })].flat().filter(Boolean);

/** The type the card draws its words at, px, and the type the page wants them at, pt (the design lead's 6.5 to 7 pt: 6.75 between them). */
const CARD_WORDS_PX = 12, WORDS_PT = 6.75, MM_PER_PT = 25.4 / 72, PX_MM = 25.4 / 96;
/**
 * The width a step's monitor is laid out at for a panel `panelMm` wide, px: the frame grows with the panel and the type does not (15 Dec, K5: ten-years Fig 22, a plot as small as a 50 mm panel's
 * with its numbers printed at the size of a 90 mm panel's). The page scales the picture to the panel, so the words print at CARD_WORDS_PX x panelMm / (W x PX_MM): the width that holds them at
 * WORDS_PT is the panel's own. A 50 mm panel gets 252 px (STEP_CHART_W, 260, is the floor), a 90 mm one 454, a plate across the page more.
 */
export function stepChartW(panelMm: number): number {
  return Math.max(STEP_CHART_W, Math.round((CARD_WORDS_PX * PX_MM * panelMm) / (WORDS_PT * MM_PER_PT * PX_MM)));
}
/** The width the notes lay a step's monitor out at, px (notes-charts.ts stepCharts): the least panel its group prints at (PANEL_MIN_SHARE of the narrower sheet's measure, the iPhone
 *  dialog's), so its words print at the design lead's 6.5 to 7 pt there and larger in a wider panel, and the plot is laid out no smaller than that panel needs (K5, ten-years Fig 22). */
export const stepW = (): number => stepChartW(PANEL_MIN_SHARE * roomOf(sheetBox('letter', true)).w);

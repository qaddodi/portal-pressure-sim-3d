// The bedside monitor's colours on paper (the printed lecture notes). On screen a monitor is black in every look, as at the bedside (theme-tokens.js mon-*); on paper every card is in the
// app's light look, so the page reads as one piece and saves ink (1 Dec 2026). One table, read by both ways a monitor takes its colours: a chart's palette (Chart.tsx on paper, the
// vital signs) and the copied monitor's own token reader (tests/ir/ir-shims.js, the HVPG and procedure monitors).
import type { Palette } from './palette.ts';

/** Each bedside token and the light token that stands for it on paper: the plot's panel, its grid, its words, and each reading's trace colour. */
export const PAPER_INK: Readonly<Record<string, string>> = {
  'mon-bg': 'surface-2', 'mon-grid': 'grid', 'mon-line': 'border', 'mon-text': 'text-3', 'mon-bright': 'text', 'mon-free': 'tr-hv', 'mon-wedge': 'tr-wedge',
  'mon-pv': 'tr-pv', 'mon-ivc': 'tr-ivc', 'mon-ok': 'ok', 'mon-caution': 'caution', 'mon-alarm': 'danger', 'mon-ecg': 'ok', 'mon-art': 'danger',
};

/** The largest a word of a printed figure is set, px in the picture's own 420 px, set across a column (about 0.65 pt a px): 28 px is 17 pt, under the page's 19 pt headings. The screen's big numerals
 *  (a monitor's reading, a lumen's percentage, a trial's result) are larger, and on paper they outranked the heading over them (design lead, 14 Dec 2026, C2: 30 to 35 pt). */
export const PAPER_FIGURE_MAX_PX = 28;
/** A word's size on paper: the card's own, never over the figure's largest. On the screen (`paper` false) the card's own. */
export const paperSize = (px: number, paper?: boolean): number => (paper ? Math.min(px, PAPER_FIGURE_MAX_PX) : px);

const papers = new WeakMap<Palette, Palette>();
/** The palette a card draws with on paper: the look's own, with the bedside's tokens read as their light stand-ins. */
export function paperPalette(p: Palette): Palette {
  let q = papers.get(p);
  if (!q) { q = { ...p, tok: (name) => p.tok(PAPER_INK[name] ?? name), has: (name) => p.has(PAPER_INK[name] ?? name) }; papers.set(p, q); }
  return q;
}

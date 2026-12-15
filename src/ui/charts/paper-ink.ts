// The bedside monitor's colours on paper (the printed lecture notes). On screen a monitor is black in every look, as at the bedside (theme-tokens.js mon-*); on paper every card is in the
// app's light look, so the page reads as one piece and saves ink (1 Dec 2026). One table, read by both ways a monitor takes its colours: a chart's palette (Chart.tsx on paper, the
// vital signs) and the copied monitor's own token reader (tests/ir/ir-shims.js, the HVPG and procedure monitors).
import type { Palette } from './palette.ts';
import type { Frame } from './scene.ts';

/** Each bedside token and the light token that stands for it on paper: the plot's panel, its grid, its words, and each reading's trace colour. */
export const PAPER_INK: Readonly<Record<string, string>> = {
  'mon-bg': 'surface-2', 'mon-grid': 'grid', 'mon-line': 'border', 'mon-text': 'text-3', 'mon-bright': 'text', 'mon-free': 'tr-hv', 'mon-wedge': 'tr-wedge',
  'mon-pv': 'tr-pv', 'mon-ivc': 'tr-ivc', 'mon-ok': 'ok', 'mon-caution': 'caution', 'mon-alarm': 'danger', 'mon-ecg': 'ok', 'mon-art': 'danger',
};

/** The largest a word of a printed figure is set, px in the picture's own 420 px, set across a column (about 0.6 pt a px): 17 px is 10.3 pt, no larger than the page's h3 (the key line, 10.6 pt).
 *  The screen's big numerals (a monitor's reading, a lumen's percentage, a trial's result, an instrument's value) are larger, and on paper they outranked the heading over them (design lead,
 *  14 Dec 2026, C2: 30 to 35 pt; 15 Dec, K3: "never larger than the h3"). */
export const PAPER_FIGURE_MAX_PX = 17;
/** A word's size on paper: the card's own, never over the figure's largest. On the screen (`paper` false) the card's own. */
export const paperSize = (px: number, paper?: boolean): number => (paper ? Math.min(px, PAPER_FIGURE_MAX_PX) : px);

/** A frame whose words are none larger than the figure's largest (the one place a card's big numeral, a course's end value or a lumen's percentage is held to paper's scale:
 *  a picture set wider than a column scales the cap with its width, a narrower one, a step's panel, keeps the column's).
 *  Words already under it, and every shape that is not a word, stay as they are. */
export function paperCapped(frame: Frame, pw: number, scaled = false): Frame {
  // (`scaled`: a picture drawn at a narrower layout width to be set taller across the column (notes-charts.ts TALL_WIDTHS) is printed larger by 420 / pw, so its cap is held in the same ratio)
  const cap = PAPER_FIGURE_MAX_PX * (scaled ? pw / 420 : Math.max(1, pw / 420));
  if (!frame.shapes.some((q) => q.k === 'text' && q.size > cap + 0.01)) return frame;
  return { ...frame, shapes: frame.shapes.map((q) => (q.k === 'text' && q.size > cap + 0.01 ? { ...q, size: cap } : q)) };
}

const papers = new WeakMap<Palette, Palette>();
/** The palette a card draws with on paper: the look's own, with the bedside's tokens read as their light stand-ins. */
export function paperPalette(p: Palette): Palette {
  let q = papers.get(p);
  if (!q) { q = { ...p, tok: (name) => p.tok(PAPER_INK[name] ?? name), has: (name) => p.has(PAPER_INK[name] ?? name) }; papers.set(p, q); }
  return q;
}

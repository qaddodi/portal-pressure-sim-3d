// A ladder cell's fit (the original presenter-question.js fitChart), split into its read and its write so the six cells can all read before any writes (LaddersCard.tsx fitTogether).
import { chartScale } from '../profile/model.ts';
import { readMetric, readRect, readStyle } from '../../layout-snap.ts';

/** The original presenter-question.js fitChart: the cell's chart is the data card's instrument drawn once at its own size and scaled down as one piece to the room the cell has
 *  (`--lad-k`, never above 1), its words never under 12 px on the screen (`--lad-s`). */
export function fitLadderChart(cc: HTMLElement): number | null {
  const r = readLadderFit(cc);
  return r ? writeLadderFit(cc, r) : null;
}
/** What a cell's fit finds, read and not yet written: the scale and the type to give it (null: nothing to fit). */
export function readLadderFit(cc: HTMLElement): { ks: string; ss: string; s: number } | null {
  const p = cc.firstElementChild as HTMLElement | null;
  if (!p) return null;
  const s0 = parseFloat(cc.style.getPropertyValue('--lad-s')) || 1, W = cc.clientWidth, w0 = p.offsetWidth, f0 = (parseFloat(getComputedStyle(p).fontSize) || 0) / s0;
  if (!(W > 0 && w0 > 0 && f0 > 0)) return null;
  const { k, s } = chartScale(W, w0, f0);
  return { ks: k.toFixed(4), ss: s.toFixed(4), s: +s.toFixed(4) };
}
/** Writes what `readLadderFit` found onto the cell's holder and gives the type's scale the cell draws its chart at. */
export function writeLadderFit(cc: HTMLElement, r: { ks: string; ss: string; s: number }): number {
  if (cc.style.getPropertyValue('--lad-k') !== r.ks) cc.style.setProperty('--lad-k', r.ks);
  if (cc.style.getPropertyValue('--lad-s') !== r.ss) cc.style.setProperty('--lad-s', r.ss);
  return r.s;
}


/** The most of a chart's height the room may take back (a share of it): the plot never collapses; what is still past the card after that is the card's own fit's. */
export const LADDER_CUT_MAX = 0.35;
/** How much shorter (px, in the instrument's own units) every chart is drawn so the two rows stand inside the card: `excess` is how far the lowest row runs past what holds it on the screen, `sk` the
 *  chart's height factor (`--lad-s` x `--lad-k`: the picture's height is its own height times that), `ccH` a holder's height on the screen. Pure.
 *  Root of "Lowering portal pressure 13 on a Mac at 1440 x 900: the six ladders cut 38 px at the bottom" (layout-check 9 Dec): a chart's height was its own formula alone (62 % of its width, at most
 *  40 % of the window's height) and its type is held at 12 px, so scaling by the cell's width never made it shorter; the card's zoom stops at the 12
 *  px floor too, so nothing took the last pixels back. */
export function ladderCut(excess: number, sk: number, ccH: number): number {
  if (!(excess > 1) || !(sk > 0) || !(ccH > 0)) return 0;
  return Math.min(excess / sk, (LADDER_CUT_MAX * ccH) / sk);
}

/** The charts' room, from the page: every holder is drawn `--lad-cut` shorter (set on the grid, read by `--lad-h`) by how far the lowest chart runs past its cell or past the room the card may take.
 *  `room`: the tallest the card may stand on this screen (px, the plan's centredBox maxH). It is the room the card MAY have, never the height it stands at now. The card is sized to the content it was
 *  measured with, so a cut made while the card stood at a height from before (the card it replaced, a first measure) was measured into the card;
 *  the card then stood at that height, held the cut for good and judged the next pass against itself
 *  (Sites 11, 1851 x 1153: the card 668 px of 1008 and every chart 2.6 wide to 1 high, drawn 1.7 to 1).
 *  Reads at no cut, then writes: one pass, no net change in the layout it leaves. Returns the cut (px) written, null where no chart is drawn (a phone's strip). */
export function fitLadderRoom(grid: HTMLElement, room: number, grow = false): number | null {
  const ccs = [...grid.querySelectorAll<HTMLElement>(':scope > .pz-cell > .pz-cc')].filter((c) => readMetric(c, 'offsetHeight') > 0);
  if (!ccs.length) return fitStripGap(grid);
  if (grid.style.getPropertyValue('--lad-cut')) grid.style.removeProperty('--lad-cut');
  if (grid.style.getPropertyValue('--lad-grow')) grid.style.removeProperty('--lad-grow');
  const g = readRect(grid), z = readMetric(grid, 'offsetHeight') > 0 && g.height > 0 ? g.height / readMetric(grid, 'offsetHeight') : 1;
  const panel = grid.closest<HTMLElement>('.pz-panel');
  const pr = panel ? readRect(panel) : undefined, padB = panel ? parseFloat(readStyle(panel).paddingBottom) || 0 : 0;
  // (the card's room: its top plus the tallest it may be, in the screen's px (its scale from its own box), less its foot padding)
  const ph = panel ? readMetric(panel, 'offsetHeight') : 0, ps = pr && ph > 0 ? pr.height / ph : 1;
  const pbot = panel && pr ? pr.top + (room - padB) * ps : Infinity;
  let excess = 0, sk = 1, ccH = 0, lowest = 0;
  const rowTops = new Set<number>();
  for (const cc of ccs) {
    const cell = cc.parentElement as HTMLElement, cr = readRect(cell), br = readRect(cc);
    const own = br.bottom - (cr.bottom - (parseFloat(readStyle(cell).paddingBottom) || 0) * z);
    const held = cr.bottom - pbot;
    lowest = Math.max(lowest, cr.bottom);
    rowTops.add(Math.round(cr.top));
    const e = Math.max(own, held) / z;
    if (e > excess) {
      excess = e; ccH = br.height / z;
      sk = (parseFloat(cc.style.getPropertyValue('--lad-s')) || 1) * (parseFloat(cc.style.getPropertyValue('--lad-k')) || 1);
    }
  }
  const cut = ladderCut(excess, sk, ccH || readMetric(ccs[0], 'offsetHeight'));
  if (cut > 0) grid.style.setProperty('--lad-cut', `${cut.toFixed(2)}px`);
  else if (grow && pr) {
    // (spare = room less the content's height at no grow: the card's own height is held from the last measure)
    const c0 = ccs[0]!, num = (k: string) => parseFloat(c0.style.getPropertyValue(k)) || 1;
    const spare = (room * ps - (lowest - pr.top) - padB * ps) / z;
    const up = ladderGrow(spare, rowTops.size, num('--lad-s') * num('--lad-k'), readRect(c0).height / z);
    if (up > 0) grid.style.setProperty('--lad-grow', `${up.toFixed(2)}px`);
    return -up;
  }
  return cut;
}

/** The most a chart may be drawn taller than its own formula (a share of its height): the plot keeps the instrument's look, only roomier. */
export const LADDER_GROW_MAX = 0.3;
/** The least a card keeps clear of its foot when the charts take its spare room (px): a rounding never pushes the lowest cell past the card's room. */
export const LADDER_GROW_MARGIN = 6;
/** How much taller (px, in the instrument's own units) each chart is drawn so the rows use the card's spare height: `slack` is the room less the content's height, `rows` the rows sharing it,
 *  `sk` the chart's height factor, `ccH` a holder's height on the screen. Pure. */
export function ladderGrow(slack: number, rows: number, sk: number, ccH: number): number {
  const spare = slack - LADDER_GROW_MARGIN;
  if (!(spare > 1) || !(rows > 0) || !(sk > 0) || !(ccH > 0)) return 0;
  return Math.min(spare / rows / sk, (LADDER_GROW_MAX * ccH) / sk);
}

/** The least the gap between a phone's six case strips may be (px): the grid's own clamp floor (app-04-presenter.css `.pz-grid`). */
export const STRIP_GAP_MIN = 10;
/** How much each gap between the strips gives back (px) so the last strip stands inside the card: `excess` is how far the lowest strip runs past the
 *  card's room, `gaps` the number of gaps, `gapNow` the
 *  gap as it stands. Never under STRIP_GAP_MIN. Pure.
 *  Root of "Lowering portal pressure 13 on a 440 x 836 phone: the six ladders cut 19 px at the bottom" (layout-check 9 Dec, the one run he allowed):
 *  the phone's strips were laid for 844 px and only the
 *  wide form's charts took their room back (fitLadderRoom); the strips' gaps (2 pzh, 16.7 px at 836) stayed, and the card's zoom stops at the 12 px floor. */
export function stripGapCut(excess: number, gaps: number, gapNow: number): number {
  if (!(excess > 0.5) || !(gaps > 0) || !(gapNow > STRIP_GAP_MIN)) return 0;
  return Math.min(excess / gaps, gapNow - STRIP_GAP_MIN);
}
/** The phone's strips: every gap between them is `--lad-gap-cut` shorter by how far the last strip runs past the card (read at no cut, then written; null where the grid is not a phone's strips). */
export function fitStripGap(grid: HTMLElement): number | null {
  const cells = [...grid.querySelectorAll<HTMLElement>(':scope > .pz-cell')].filter((c) => readMetric(c, 'offsetHeight') > 0);
  // (one column: the sideways phone's two have no row gap to give)
  if (cells.length < 2 || !grid.closest('.pz.stack') || !grid.querySelector(':scope > .pz-cell > .pz-pstrip')) return null;
  if (grid.style.getPropertyValue('--lad-gap-cut')) grid.style.removeProperty('--lad-gap-cut');
  const g = readRect(grid), z = readMetric(grid, 'offsetHeight') > 0 && g.height > 0 ? g.height / readMetric(grid, 'offsetHeight') : 1;
  const panel = grid.closest<HTMLElement>('.pz-panel');
  const pr = panel ? readRect(panel) : undefined;
  const pbot = panel && pr ? pr.bottom - (parseFloat(readStyle(panel).paddingBottom) || 0) * z : Infinity;
  const excess = (readRect(cells[cells.length - 1]!).bottom - pbot) / z;
  const gapNow = parseFloat(readStyle(grid).rowGap) || 0;
  const cut = stripGapCut(excess, grid.children.length - 1, gapNow);
  if (cut > 0) grid.style.setProperty('--lad-gap-cut', `${cut.toFixed(2)}px`);
  return cut;
}

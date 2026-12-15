// Feathering: the printed notes' columns end level at the foot of their sheet, as a journal's do (owner, 15 Dec 2026: blank space in the printed notes "to zero": no empty column
// bottoms). The composer fills a column with whole units (a paragraph, a figure with its caption, a block's top), so a column rarely ends exactly at its region's foot; what is left
// (a few millimetres to a few centimetres) is shared out between the units of that column, as the gaps a typesetter calls feathering, each gap at most FEATHER_MAX_MM wider. Nothing moves
// between columns and no unit changes size: every printed number, name and word is as it was.
//
// Run once the sheets are laid and the figures' names are grown (notes-pages.ts lay), in the hidden copy the sheets are measured in; the page that prints reads the margins this sets.
import { readMetric, readRect, readStyle } from '../layout-snap.ts';

/** The most one gap grows, mm: a gap of about a paragraph's air (3 mm) and this stays a gap and not a hole. */
export const FEATHER_MAX_MM = 7;
/** A column with less than this to share is left as it is, mm: a gap of the usual size already hides it. */
export const FEATHER_MIN_MM = 0.4;
/** How much a gap before a new block, a figure and a continuing paragraph takes of what is shared, in turn. */
export const FEATHER_WEIGHT = { block: 2, figure: 1.5, flow: 1 } as const;

/** Shares `slack` mm between gaps by weight, none more than `cap`: what a full gap cannot take goes to the others. Returns each gap's extra, mm; their sum is `slack`, or all that the caps allow. */
export function planFeather(slack: number, weights: readonly number[], cap: number = FEATHER_MAX_MM): number[] {
  const out = weights.map(() => 0);
  let left = Math.max(0, slack), open = weights.map((w, i) => (w > 0 ? i : -1)).filter((i) => i >= 0);
  while (left > 1e-6 && open.length) {
    const total = open.reduce((a, i) => a + weights[i]!, 0);
    let spent = 0;
    const full: number[] = [];
    for (const i of open) {
      const give = Math.min(cap - out[i]!, (left * weights[i]!) / total);
      out[i]! += give;
      spent += give;
      if (cap - out[i]! < 1e-6) full.push(i);
    }
    left -= spent;
    if (!full.length) break;
    open = open.filter((i) => !full.includes(i));
  }
  return out;
}

const kids = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[];
const cls = (e: Element, c: string): boolean => (e.getAttribute('class') ?? '').split(' ').includes(c);
const tag = (e: Element): string => e.tagName.toLowerCase();
const isFigure = (e: HTMLElement): boolean => tag(e) === 'figure' || cls(e, 'plan');

/** The elements of a column that may take extra air above them, each with its weight: the units a column is made of (blocks, their parts) and the figures in a block's top. Not the lines
 *  of a title, a question and its answer, a figure and its caption, or anything inside a figure. */
export function gapsOf(col: HTMLElement): { el: HTMLElement; weight: number }[] {
  const out: { el: HTMLElement; weight: number }[] = [];
  const walk = (parent: HTMLElement): void => {
    kids(parent).forEach((k, i) => {
      const t = tag(k);
      if (i > 0 && !cls(k, 'colophon') && !cls(k, 'pic-cap')) {
        // (inside a block's top only a figure takes air above it: the title, its line and its first words stay as one)
        if (!cls(parent, 'top') || isFigure(k)) {
          const block = t === 'section' && !cls(k, 'cont');
          out.push({ el: k, weight: block ? FEATHER_WEIGHT.block : isFigure(k) || cls(k, 'top') ? FEATHER_WEIGHT.figure : FEATHER_WEIGHT.flow });
        }
      }
      if (t === 'section' || cls(k, 'top')) walk(k);
    });
  };
  walk(col);
  return out;
}

const mmOf = (px: number): number => (px * 25.4) / 96;

/** The words beside a plate's figure that fall short of the figure's foot, shared out between the units that stand beside it (the chart, the case, the question), as a column's foot is. */
function featherPlate(body: HTMLElement): void {
  const text = kids(body).find((k) => cls(k, 'plate-text'));
  const words = text ? kids(text).filter((k) => !cls(k, 'plate-sp')) : [];
  if (!text || words.length < 2) return;
  const was = readMetric(body, 'offsetHeight'), r = readRect(body);
  const slack = mmOf(r.bottom - readRect(words.at(-1)!).bottom);
  if (slack < FEATHER_MIN_MM) return;
  const gaps = words.slice(1);
  const base = gaps.map((g) => mmOf(parseFloat(readStyle(g).marginTop) || 0));
  const add = planFeather(slack, gaps.map((g) => (tag(g) === 'figure' || cls(g, 'pic') || cls(g, 'screen') || cls(g, 'ask') ? FEATHER_WEIGHT.figure : FEATHER_WEIGHT.flow)));
  for (const f of [1, 0.8, 0.6, 0.4, 0.2, 0]) {
    gaps.forEach((g, i) => { g.style.marginTop = f ? `${(base[i]! + add[i]! * f).toFixed(2)}mm` : ''; });
    if (readMetric(body, 'offsetHeight') <= was + 0.5) break;
  }
}

/** Shares each column's foot out between its gaps, on every sheet but the last. A column whose sharing would push it over its box gets less, then none. */
export function featherSheets(host: HTMLElement): void {
  // (a stand-in document with no layout, the node model's, has nothing to share out)
  if (typeof host.getBoundingClientRect !== 'function') return;
  const sheets = kids(host);
  sheets.slice(0, -1).forEach((sheet) => {
    if (sheet.getAttribute('data-tight') != null) return;
    for (const band of kids(sheet).filter((r) => cls(r, 'plate-band'))) for (const body of kids(band).flatMap(kids).filter((k) => cls(k, 'plate-body'))) featherPlate(body);
    for (const region of kids(sheet).filter((r) => cls(r, 'cols'))) {
      for (const col of kids(region)) {
        if (!cls(col, 'col') || kids(col).some((k) => cls(k, 'check') || cls(k, 'later'))) continue;
        const c = readRect(col), last = kids(col).at(-1);
        if (!last || !(c.height > 0)) continue;
        const slack = mmOf(c.height - (readRect(last).bottom - c.top));
        if (slack < FEATHER_MIN_MM) continue;
        const gaps = gapsOf(col);
        if (!gaps.length) continue;
        const base = gaps.map((g) => mmOf(parseFloat(readStyle(g.el).marginTop) || 0));
        const add = planFeather(slack, gaps.map((g) => g.weight));
        for (const f of [1, 0.9, 0.8, 0.7, 0.55, 0.4, 0.2, 0]) {
          gaps.forEach((g, i) => { g.el.style.marginTop = f ? `${(base[i]! + add[i]! * f).toFixed(2)}mm` : ''; });
          if (readMetric(col, 'scrollHeight') <= readMetric(col, 'clientHeight') + 0.5) break;
        }
      }
    }
  });
}

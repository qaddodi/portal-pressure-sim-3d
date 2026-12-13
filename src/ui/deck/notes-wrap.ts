// The wrap layout of a block with a figure in the Lecture notes (owner, 13 Dec 2026: he picked direction A, Wrap, of /mnt/project-files/notes-design-13dec/; docs/approved/notes-wrap.md).
// The figure's edge melts into the paper (no box: figures/wrap.ts), and the block's words run down its right, each line stopping where the figure does, like a magazine page. Safari
// ignores `shape-outside` when it prints, so the lines are laid against the outline the notes' own way: a stack of left floats, one per band of the figure's height, each as wide as the
// figure is there (the two-column sheets are laid out by the notes tab for the same reason, notes-pages.ts). Plain floats print the same in Safari, Chrome and a saved PDF.
//
// A block like this is a plate: it spans both columns, at the head of a sheet (or under another plate or the cover), and the blocks after it fill the columns under it. A plate too tall for a
// sheet does not wrap: its block prints in a column as before, with the same melted figure. Geometry here is pure and judged in node
// (tests/notes-wrap.test.ts); the DOM it builds is judged with the stand-in document of tests/notes-pages.test.ts.
import { parseWrapAttr } from './figures/wrap.ts';

/** A printed chart's width, mm (a column; docs/approved/notes-pdf-layout.md): charts are not shrunk, so the figure leaves this much beside it, at the right. */
export const CHART_MM = 82;
/** The air between the figure's outline and a line of words, and between the figure and the chart, mm. */
export const AIR_MM = 3.5;
/** The height of one band of the outline, mm: a line of words (3.5 to 5 mm) meets two or three bands and keeps clear of the widest. */
export const BAND_MM = 1.5;
/** The nearest a line of words comes to the page's left edge beside the figure, mm: a line is never longer than the page's width less this. */
export const MIN_INDENT_MM = 50;
/** The narrowest a line of words may get beside the figure, mm. */
export const MIN_TEXT_MM = 52;
/** The longest a line of words may be below the figure, mm (about 80 characters at 8.3 pt). */
export const MEASURE_MM = 132;
/** The tallest the figure is made, as a share of the sheet's room. */
export const FIG_SHARE = 0.4;
/** The room under the figure for its lens key, mm. */
export const KEY_MM = 6.5;
/** A plate goes on a sheet only when it fits whole: the columns under the bands keep at least this much room, mm. */
export const FIT_MM = 1;
/** The sheet's own head and foot, mm (the running head from page 2, the copyright line): the room a plate has is the sheet's height less the margins and these. */
export const FURNITURE_MM = 19;

export interface Step { /** mm of height */ h: number; /** mm of left clearance */ w: number }
export interface Plate {
  /** the figure's width and height, mm */
  figW: number; figH: number;
  /** the stack of floats: from the top, each `h` tall and `w` wide, equal neighbours joined */
  steps: Step[];
}

/**
 * The plate of a figure with this outline (`rows`, as a fraction of its width down its height) and this shape (`aspect`, width over height) on a page `w` mm wide with `room` mm of height:
 * the figure as wide as it can be with a chart beside it, and no taller than its share of the sheet; then, for each band down it, how far from the left a line of words may start.
 */
export function plateOf(rows: readonly number[], aspect: number, w: number, room: number): Plate {
  const figW = Math.max(40, Math.min(w - CHART_MM - 2 * AIR_MM, FIG_SHARE * room * aspect));
  const figH = figW / aspect, n = Math.max(1, Math.ceil(figH / BAND_MM - 1e-9)), steps: Step[] = [];
  const floor = Math.min(MIN_INDENT_MM, w - MIN_TEXT_MM);
  for (let b = 0; b < n; b++) {
    const y0 = b * BAND_MM, y1 = Math.min(figH, (b + 1) * BAND_MM);
    const r0 = Math.min(rows.length - 1, Math.floor((y0 / figH) * rows.length)), r1 = Math.min(rows.length - 1, Math.max(r0, Math.ceil((y1 / figH) * rows.length) - 1));
    // (the widest of the band's rows and the row each side of them: a line is taller than a band, and an outline's thin spike, a name standing out, is never cut across)
    const ext = Math.max(...rows.slice(Math.max(0, r0 - 1), r1 + 2));
    const w1 = Math.round(Math.min(w - MIN_TEXT_MM, Math.max(floor, ext > 0 ? ext * figW + AIR_MM : 0)) * 2) / 2, h = y1 - y0, last = steps.at(-1);
    if (last && last.w === w1) last.h += h; else steps.push({ h, w: w1 });
  }
  return { figW, figH, steps };
}

/** What the sheet gives a plate: the page's width inside its margins and the height inside them less the head and foot, mm. */
export const roomOf = (box: { w: number; h: number; pad: readonly [number, number, number] }): { w: number; h: number } =>
  ({ w: box.w - 2 * box.pad[1], h: box.h - box.pad[0] - box.pad[2] - FURNITURE_MM });

const kids = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[];
const has = (e: Element, cls: string): boolean => e.classList.contains(cls);
const first = (es: HTMLElement[], cls: string): HTMLElement | undefined => es.find((e) => has(e, cls));
const make = (from: Element, tag: string, cls: string): HTMLElement => { const e = from.ownerDocument.createElement(tag); e.className = cls; return e; };

/** The figure of a block (the first `figure.fig` in its top), its svg and the outline it carries, or null: a block with none, or with a figure the wrap design did not draw, is not a plate. */
export function figureOf(sec: HTMLElement): { fig: HTMLElement; rows: number[]; aspect: number; key: boolean } | null {
  const top = first(kids(sec), 'top');
  const fig = top ? first(kids(top), 'fig') : undefined;
  if (!fig) return null;
  const pic = first(kids(fig), 'fig-pic'), svg = pic ? kids(pic)[0] : undefined;
  const rows = parseWrapAttr(svg?.getAttribute('data-wrap')), vb = /^0 0 ([\d.]+) ([\d.]+)$/.exec(svg?.getAttribute('viewBox') ?? '');
  const aspect = vb ? Number(vb[1]) / Number(vb[2]) : 0;
  if (!rows || !(aspect > 0.3 && aspect < 4)) return null;
  return { fig, rows, aspect, key: kids(fig).some((k) => has(k, 'fig-key')) };
}

/**
 * The plate for a block's section, or null when the block is not one (no wrap figure, or a slide of many pictures that flow on): a new section of the same classes plus `plate`, holding the
 * title (full width), then the body with the figure at the left and the words down its right, against its outline, then the chart and what is on screen, then the sources. The words and
 * the pictures are the section's own, moved: nothing is said twice and no number is made here. `box` is the sheet's room (roomOf).
 */
export function plateFor(sec: HTMLElement, room: { w: number; h: number }): HTMLElement | null {
  const f = figureOf(sec);
  const parts = kids(sec), top = first(parts, 'top');
  if (!f || !top || parts.some((p) => has(p, 'pic') && has(p, 'many'))) return null;
  const t = kids(top), g = plateOf(f.rows, f.aspect, room.w, room.h);
  const out = make(sec, 'section', `${sec.className} plate`), head = make(sec, 'div', 'plate-head');
  head.append(...t.filter((e) => has(e, 'kick') || e.tagName.toLowerCase() === 'h2'));
  const body = make(sec, 'div', 'plate-body'), text = make(sec, 'div', 'plate-text'), aside = make(sec, 'div', 'plate-aside');
  body.style.setProperty('--fw', `${g.figW.toFixed(2)}mm`);
  body.style.setProperty('--fh', `${(g.figH + (f.key ? KEY_MM : 0)).toFixed(2)}mm`);
  for (const s of g.steps) { const sp = make(sec, 'div', 'plate-sp'); sp.style.setProperty('width', `${s.w}mm`); sp.style.setProperty('height', `${s.h.toFixed(2)}mm`); text.append(sp); }
  // (the words, in the order the mock had them: the line, the background, the question; then what is on screen and the chart at the right, then the sources)
  text.append(...t.filter((e) => has(e, 'line-say')), ...parts.filter((e) => has(e, 'say') || has(e, 'ask')));
  aside.append(...t.filter((e) => has(e, 'screen') || has(e, 'pic')));
  if (kids(aside).length) text.append(aside);
  text.append(...parts.filter((e) => has(e, 'src')));
  body.append(f.fig, text);
  out.append(head, body);
  return out;
}

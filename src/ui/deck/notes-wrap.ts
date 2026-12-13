// The wrap layout of a block with a figure in the Lecture notes (owner, 13 Dec 2026: he picked direction A, Wrap, of /mnt/project-files/notes-design-13dec/; then, on the first build's print
// from his iPhone: "didn't wrap shit ... the fade should be more spread out ... Has to be like a magazine ... Science mag is a good example"; docs/approved/notes-wrap.md).
//
// A block with a figure opens like a feature page in a journal: its kicker and title across the page, then the figure at the left, melted into the paper (no box: figures/wrap.ts), with the block's
// background set down the figure's right on the column grid (the key line across above it, notes critique 13 Dec), each line starting on column 2's edge or borrowing
// where the drawing narrows. Safari ignores `shape-outside` when it prints, so the lines are laid against the outline the
// notes' own way: a stack of left floats, one per band of the figure's height, each as wide as the figure is there. Plain floats print the same in Safari, Chrome and a saved PDF.
//
// The plate is never more than the figure's height: it holds the words that fit beside the figure (the key line, then the background sentence by sentence, then whole questions), and the rest of the
// block (more background, the questions left, what is on screen, the chart, the sources) goes on in the two columns right under it. So every block with a figure wraps, on every sheet, whatever its
// length. (The first build made the whole block the plate and printed it in the columns when it did not fit a sheet whole; on the iPhone print dialog's sheet almost no block did, so nothing wrapped.)
// The words are filled by measuring in the tab (notes-pages.ts); the geometry and the markup are here, pure, and judged in node (tests/notes-wrap.test.ts).
import { parseWrapAttr } from './figures/wrap.ts';

/** The gap between the two columns, mm (notes-pages.ts GAP reads it; rec 15: 6 mm, with the hairline down its middle). */
export const COL_GAP_MM = 6;
/** The air between what the figure draws and a line of words, mm. */
export const AIR_MM = 5;
/** The height of one band of the outline, mm: one line of the background (12.5 pt), so each line meets one band. */
export const BAND_MM = 4.41;
/** A line beside the figure starts on column 2's left edge (its home edge), or borrows to the left of it where the drawing is narrow: in whole steps of this, mm, */
export const STEP_MM = 6;
/** never more than this, mm, */
export const MAX_BORROW_MM = 18;
/** each borrow held for at least this many lines, and two neighbouring lines a step apart at most: a straight edge that opens out where the figure narrows, never a staircase
 *  (notes design critique, 13 Dec 2026, rec 2: "almost every line beside a figure starts at a different x ... the eye has to find a new start on every line"). */
export const HOLD_LINES = 3;
/** How far the figure's box may reach past the home edge, mm: its fade only, never what it draws. */
export const FADE_MM = 2;
/** A column's width on a page `w` mm wide inside its margins, mm. */
export const colOf = (w: number): number => (w - COL_GAP_MM) / 2;
/** The home edge: column 2's left edge, mm from the page's left margin. */
export const homeOf = (w: number): number => colOf(w) + COL_GAP_MM;
/** The widest the figure's box is made: column 1, the gutter and its fade (about 98 mm on Letter). */
export const figWMax = (w: number): number => homeOf(w) + FADE_MM;
/** The tallest the figure is made, as a share of the sheet's room. */
export const FIG_SHARE = 0.44;
/** The smallest a figure is made, as a share of the height it would have on a sheet of its own: a plate goes under what a sheet already holds only when its figure can be this large, and a
 *  figure is made smaller than the room allows, down to this, only when that keeps its whole block on the sheet (13 Dec: at 0.72 the iPhone dialog's sheet still sent most blocks' case and
 *  chart to the head of the next sheet). */
export const MIN_FIG_SHARE = 0.6;
/** The smallest a figure is made under the cover on page 1, where the alternative is printing it in a column (page 1 is never the cover alone). */
export const COVER_FIG_SHARE = 0.4;
/** The sizes tried between the largest and MIN_FIG_SHARE, as shares of the largest. */
export const FIG_STEPS = [0.92, 0.84, 0.76, 0.68] as const;
/** The room under the figure for its caption, mm: "Fig. N." and the lens's name on one line, its legend on the next (7 pt). */
export const KEY_MM = 8.5;
/** The widest a lens key is, mm (the figure's number, the lens's name, the two ends and the bar at 7 pt): the words keep clear of it under the figure. */
export const KEY_W_MM = 80;
/** The width of a caption that is the figure's number alone ("Fig. 12"), mm. */
export const NUM_W_MM = 14;
/** The air above a plate's body (under its title) and under it (over the columns that go on), mm: handout.ts sets them, the plate's room counts them. */
export const PLATE_GAP_MM = 6.2;
/** A plate goes on a sheet only when the columns under it keep at least this much room, mm. */
export const FIT_MM = 1;
/** The sheet's own head and foot, mm (the running head from page 2, the copyright line): the room a plate has is the sheet's height less the margins and these. */
export const FURNITURE_MM = 19;

export interface Step { /** mm of height */ h: number; /** mm of left clearance */ w: number }
export interface Plate {
  /** the figure's width and height, mm */
  figW: number; figH: number;
  /** the stack of floats: from the top, each `h` tall and `w` wide, equal neighbours joined; the last covers the lens key when there is one */
  steps: Step[];
}

/** The height a figure is given on a sheet with `room` mm of height: its share of it. */
export const figShare = (room: number): number => FIG_SHARE * room;

/**
 * The plate of a figure with this outline (`rows`, how far across its width the drawing reaches, down its height) and this shape (`aspect`, width over height) on a page `w` mm wide, with at
 * most `maxH` mm of height for the figure: the figure as large as the column grid allows (its box ends at column 2's edge, its drawing `AIR_MM` short of it); then, a line of the background a band,
 * where a line beside it starts: on the home edge, or a whole number of steps to the left of it where the drawing is narrow, held for at least HOLD_LINES lines, a step between neighbours at most.
 */
export function plateOf(rows: readonly number[], aspect: number, w: number, maxH: number, key: boolean | number = false): Plate {
  const home = homeOf(w), ext = Math.max(0, ...rows), most = MAX_BORROW_MM / STEP_MM;
  const figW = Math.max(30, Math.min(figWMax(w), maxH * aspect, ext > 0 ? (home - AIR_MM) / ext : Infinity));
  const figH = figW / aspect, n = Math.max(1, Math.ceil(figH / BAND_MM - 1e-9));
  // (the steps a line may borrow from the home edge where the drawing ends short of it)
  const room = (reach: number): number => Math.max(0, Math.min(most, Math.floor((home - reach - AIR_MM) / STEP_MM + 1e-9)));
  const ks: number[] = [];
  for (let b = 0; b < n; b++) {
    const y0 = b * BAND_MM, y1 = Math.min(figH, (b + 1) * BAND_MM);
    const r0 = Math.min(rows.length - 1, Math.floor((y0 / figH) * rows.length)), r1 = Math.min(rows.length - 1, Math.max(r0, Math.ceil((y1 / figH) * rows.length) - 1));
    // (the widest of the band's rows and the row each side of them: a name standing out of the outline is never cut across)
    ks.push(room(Math.max(...rows.slice(Math.max(0, r0 - 1), r1 + 2)) * figW));
  }
  // (the caption under the figure, its number and lens key (`key`: true, or the caption's width in mm), is kept clear too)
  const keyW = key === true ? KEY_W_MM : key || 0;
  if (keyW) ks.push(room(Math.min(figW, keyW)));
  // (held: the lines go in runs of HOLD_LINES, each run taking the least borrow in it; then a step at most between neighbouring runs, by taking less, never more)
  const runs: number[] = [];
  for (let g = 0; g < ks.length; g += HOLD_LINES) runs.push(Math.min(...ks.slice(g, g + HOLD_LINES)));
  for (let i = 1; i < runs.length; i++) runs[i] = Math.min(runs[i]!, runs[i - 1]! + 1);
  for (let i = runs.length - 2; i >= 0; i--) runs[i] = Math.min(runs[i]!, runs[i + 1]! + 1);
  ks.forEach((_, i) => { ks[i] = runs[Math.floor(i / HOLD_LINES)]!; });
  const steps: Step[] = [];
  const push = (h: number, w1: number): void => { const last = steps.at(-1); if (last && last.w === w1) last.h += h; else steps.push({ h, w: w1 }); };
  ks.forEach((k, i) => push(i < n ? Math.min(figH, (i + 1) * BAND_MM) - i * BAND_MM : KEY_MM, Math.round((home - k * STEP_MM) * 100) / 100));
  return { figW, figH, steps };
}

/** What the sheet gives a plate: the page's width inside its margins and the height inside them less the head and foot, mm. */
export const roomOf = (box: { w: number; h: number; pad: readonly [number, number, number] }): { w: number; h: number } =>
  ({ w: box.w - 2 * box.pad[1], h: box.h - box.pad[0] - box.pad[2] - FURNITURE_MM });

const kids = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[];
const has = (e: Element, cls: string): boolean => e.classList.contains(cls);
const first = (es: HTMLElement[], cls: string): HTMLElement | undefined => es.find((e) => has(e, cls));
/** The initial beside a figure: the lines it stands in, and the room it takes from them, mm (notes critique 13 Dec, rec 7: about 9 mm for a 45 pt capital). */
export const DC_LINES = 3, DC_MM = 9.5;
const make = (from: Element, tag: string, cls: string): HTMLElement => { const e = from.ownerDocument.createElement(tag); e.className = cls; return e; };
const copy = <T extends HTMLElement>(e: T): T => e.cloneNode(true) as T;

/** The figure of a block (the first `figure.fig` in its top), its svg and the outline it carries, or null: a block with none, or with a figure the wrap design did not draw, is not a plate. */
export function figureOf(sec: HTMLElement): { fig: HTMLElement; rows: number[]; aspect: number; key: boolean | number } | null {
  const top = first(kids(sec), 'top');
  const fig = top ? first(kids(top), 'fig') : undefined;
  if (!fig) return null;
  const pic = first(kids(fig), 'fig-pic'), svg = pic ? kids(pic)[0] : undefined;
  const rows = parseWrapAttr(svg?.getAttribute('data-wrap')), vb = /^0 0 ([\d.]+) ([\d.]+)$/.exec(svg?.getAttribute('viewBox') ?? '');
  const aspect = vb ? Number(vb[1]) / Number(vb[2]) : 0;
  if (!rows || !(aspect > 0.3 && aspect < 4)) return null;
  // (a caption with a lens key, as wide as a key; one that is the figure's number alone, narrow)
  const cap = first(kids(fig), 'fig-key');
  return { fig, rows, aspect, key: !cap ? false : kids(cap).some((k) => has(k, 'fk-name')) ? true : NUM_W_MM };
}

/** A block with a figure, taken apart for its plate: kept whole so a plate can be made again for another sheet. Every piece is the section's own (a copy of it): nothing is said twice and no number
 *  is made here. */
export interface Story {
  /** the section the block was (its copy): the pieces that go on in the columns are styled as its fragments */
  sec: HTMLElement;
  head: HTMLElement[]; fig: HTMLElement; rows: number[]; aspect: number; key: boolean | number;
  /** the block's key line, set as the plate's standfirst */
  line: HTMLElement | null;
  /** the background, a paragraph each; the empty shell a paragraph is printed in */
  paras: string[]; say: HTMLElement | null;
  /** its first paragraph opens the notes' words (handout.ts `lead`: set with a drop cap) */
  lead: boolean;
  /** the questions, whole */
  asks: HTMLElement[];
  /** what is on screen, the chart (or each of a slide's many pictures), then the sources: they print in the columns under the plate */
  after: HTMLElement[];
}

/** The story of a block's section (a copy: the caller keeps the section for the columns), or null when the block is not a plate (no wrap figure). */
export function storyOf(sec: HTMLElement): Story | null {
  const f = figureOf(sec);
  const parts = kids(sec), top = first(parts, 'top');
  if (!f || !top) return null;
  const t = kids(top), sayEl = first(parts, 'say');
  const many = parts.filter((p) => has(p, 'pic') && has(p, 'many'));
  const ps = sayEl ? kids(sayEl).filter((p) => !has(p, 'lbl')) : [];
  return {
    sec, fig: f.fig, rows: f.rows, aspect: f.aspect, key: f.key,
    head: t.filter((e) => has(e, 'kick') || e.tagName.toLowerCase() === 'h2'),
    line: first(t, 'line-say') ?? null,
    paras: ps.map((p) => p.textContent ?? '').filter((x) => x.trim()),
    lead: !!ps[0] && has(ps[0], 'lead'),
    say: sayEl ? (sayEl.cloneNode(false) as HTMLElement) : null,
    asks: parts.filter((e) => has(e, 'ask')),
    after: [...t.filter((e) => has(e, 'screen') || (has(e, 'pic') && !has(e, 'many'))), ...many, ...parts.filter((e) => has(e, 'src'))],
  };
}

/** A paragraph of the background in its shell, as the columns print one (`cont` when it goes on from a sentence the plate printed). */
export function paraEl(s: Story, text: string, cont = false, lead = false): HTMLElement {
  const shell = s.say ? (s.say.cloneNode(false) as HTMLElement) : make(s.sec, 'div', 'say');
  const p = make(s.sec, 'p', lead ? 'lead' : '');
  p.textContent = text;
  shell.append(p);
  if (cont) shell.classList.add('cont');
  return shell;
}

/** The plate's elements for a story at a figure size: the section (`slide plate`), its head (the kicker and title across), its body (the figure at the left, out of the flow and behind the
 *  words, as tall as `--fh`), and the words' box beside it with the floats in it (the key line goes in the head, across). The background and the questions are added by the one who measures (fill). */
export function plateEls(s: Story, g: Plate): { plate: HTMLElement; head: HTMLElement; body: HTMLElement; text: HTMLElement } {
  const plate = make(s.sec, 'section', `${s.sec.className} plate`), head = make(s.sec, 'div', 'plate-head');
  // (the key line across, under the title, before the figure: it never wraps round it, rec 2)
  head.append(...s.head.map(copy), ...(s.line ? [copy(s.line)] : []));
  const body = make(s.sec, 'div', 'plate-body'), text = make(s.sec, 'div', 'plate-text');
  body.style.setProperty('--fw', `${g.figW.toFixed(2)}mm`);
  body.style.setProperty('--fh', `${g.steps.reduce((a, x) => a + x.h, 0).toFixed(2)}mm`);
  // (a float a run of lines, cut where the first three lines end, so an initial can widen those alone: fill, rec 7)
  const cut = DC_LINES * BAND_MM;
  let at = 0;
  const runs = g.steps.flatMap((st) => {
    const top = at;
    at += st.h;
    return top < cut - 1e-6 && at > cut + 1e-6 ? [{ w: st.w, h: cut - top, dc: true }, { w: st.w, h: at - cut, dc: false }] : [{ ...st, dc: top < cut - 1e-6 }];
  });
  for (const st of runs) {
    const sp = make(s.sec, 'div', 'plate-sp');
    sp.setAttribute('data-w', String(st.w));
    if (st.dc) sp.setAttribute('data-dc-line', '');
    sp.style.setProperty('width', `${st.w}mm`); sp.style.setProperty('height', `${st.h.toFixed(2)}mm`);
    text.append(sp);
  }
  body.append(copy(s.fig), text);
  plate.append(head, body);
  return { plate, head, body, text };
}

/** Splits a paragraph between sentences, as a journal column breaks it. */
export const sentencesOf = (text: string): string[] => text.split(/(?<=[.?!])\s+(?=[A-Z(“"])/);

/**
 * Fills the words' box of a plate with what fits beside the figure: the background paragraph by paragraph and then sentence by sentence, then whole questions, then what is on screen,
 * the chart and the sources (each whole), while `over()` (the body grown past the figure's height) stays false (`drop` takes a tried piece off again: notes-pages.ts owns the one place
 * a laid node is taken off). Returns what is left for the columns, in order: the rest of the background (its first piece `cont` when a paragraph was broken), the questions left, then
 * what is left of `after`.
 */
export function fill(s: Story, text: HTMLElement, over: () => boolean, drop: (e: HTMLElement) => void): HTMLElement[] {
  const rest: HTMLElement[] = [];
  const say = s.say ? (s.say.cloneNode(false) as HTMLElement) : make(s.sec, 'div', 'say');
  text.append(say);
  // (the first paragraph keeps its drop cap when it opens the notes' words, a head of it too; the rest of it, going on, has none)
  const p = (t: string, lead = false): HTMLElement => { const e = make(s.sec, 'p', lead ? 'lead' : ''); e.textContent = t; return e; };
  // (the opening paragraph beside the figure opens with a real initial three lines deep: the first three lines' floats are widened by its room, and the letter is set at the first line's
  // start over them, drawn by the plate (a float cannot rise above the floats that trace the figure, so a floated cap took the words under it: notes critique 13 Dec, rec 7))
  const letter = s.lead ? /^[A-Za-z]/.exec(s.paras[0] ?? '')?.[0] ?? '' : '';
  const sps = ([...text.children] as HTMLElement[]).filter((k) => k.classList.contains('plate-sp') && k.getAttribute('data-dc-line') != null);
  const initial = (on: boolean): void => {
    for (const sp of sps) sp.style.setProperty('width', `${(Number(sp.getAttribute('data-w')) + (on ? DC_MM : 0)).toFixed(2)}mm`);
    const body = text.parentElement;
    if (!body) return;
    if (on) { body.setAttribute('data-dc', letter); body.style.setProperty('--dc-x', `${Number(sps[0]?.getAttribute('data-w') ?? 0)}mm`); }
    else { body.removeAttribute('data-dc'); body.style.removeProperty('--dc-x'); }
  };
  if (letter && sps.length) initial(true);
  let i = 0, full = false;
  for (; i < s.paras.length && !full; i++) {
    const lead = s.lead && i === 0, whole = p(s.paras[i]!, lead);
    say.append(whole);
    if (!over()) continue;
    drop(whole);
    // (the longest run of the paragraph's sentences that fits beside the figure stays; the rest starts the columns)
    const said = sentencesOf(s.paras[i]!);
    let lo = 0, hi = said.length - 1;
    while (lo < hi) {
      const k = Math.ceil((lo + hi) / 2), head = p(said.slice(0, k).join(' '), lead);
      say.append(head);
      if (over()) hi = k - 1; else lo = k;
      drop(head);
    }
    if (lo > 0) { say.append(p(said.slice(0, lo).join(' '), lead)); rest.push(paraEl(s, said.slice(lo).join(' '), true)); } else rest.push(paraEl(s, s.paras[i]!, false, lead));
    full = true;
  }
  for (; i < s.paras.length; i++) rest.push(paraEl(s, s.paras[i]!));
  // (no part of the opening paragraph stayed beside the figure: no initial in the plate; the paragraph keeps its drop cap in the columns)
  if (letter && !([...say.children] as HTMLElement[]).some((k) => k.classList.contains('lead'))) initial(false);
  if (!say.children.length) drop(say);
  // (then whole questions, and then what is on screen, the chart and the sources, in order, each only whole and only while it fits: the words' box is never left half empty beside the
  // figure while the block goes on under it, and nothing is put out of its order)
  const whole = (es: HTMLElement[]): number => {
    let k = 0;
    for (; k < es.length && !full; k++) {
      const q = copy(es[k]!);
      text.append(q);
      if (over()) { drop(q); full = true; break; }
    }
    return k;
  };
  const a = whole(s.asks);
  rest.push(...s.asks.slice(a).map(copy));
  const b = full ? 0 : whole(s.after);
  rest.push(...s.after.slice(b).map(copy));
  return rest;
}

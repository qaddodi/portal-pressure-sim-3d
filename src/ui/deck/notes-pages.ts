// The full notes laid out as pages of two columns in the notes tab itself (owner, 1 Dec 2026: "Two columns, recs 2 to 6", then "i don't think it worked 2 columns").
// Safari prints CSS columns as one column: WebKit does not carry a multi-column box across printed pages (WebKit bugs 122214 "column-count property ignored when printing",
// 156300 "Printing does not respect multi-column layouts", 187610 "Webkit Columns Broken on Print View"). So the page does not ask the browser for columns at all: it measures
// its own blocks in the tab, fills two fixed columns a sheet, and prints one sheet a page. What the tab shows is what prints.
//
// A sheet is a whole page. The page asks the browser for its paper and no margins (@page { size; margin: 0 }), so no browser adds a header or a footer of its own (they need a
// margin to print in), and the sheet draws its own inside the page box: its margins as padding, a running head from page 2 (the talk's title), and at its foot the owner's
// copyright line with the page number. Chrome, Safari on a Mac and a saved PDF all fill the page the same way, on Letter or on A4: the paper is chosen from the reader's
// language (Letter in the US, Canada, Mexico, the Philippines and the countries that print on Letter, A4 elsewhere).
// iOS and iPadOS ignore @page: they print in the area their print dialog gives, with Safari's footer (caniuse PR 7605). There a sheet is a smaller box that fits the smallest
// such area known (216 mm high: Safari on a Mac with its headers on, his print preview of 1 Dec), with the same head and foot.
// The units that fill a sheet are the
// approved ones (docs/approved/notes-pdf-layout.md): a block's top (title, Do, the line to say, On screen, its chart) is one unit and never splits; the background flows by
// paragraph, then the question and the sources; a slide of more than two pictures gives each picture its own unit; the questions after the talk flow by question.

import { CREDIT } from '../shell/words.ts';
import { readMetric } from '../layout-snap.ts';
import { growNames, growTransform, parseName } from './figures/grow.ts';
import {
  COL_GAP_MM, COVER_FIG_SHARE, FIG_STEPS, colOf, FIT_MM, KEY_MM, MIN_FIG_SHARE, PLATE_GAP_MM, figWMax, figShare, fill, plateEls, plateOf, roomOf, sentencesOf, storyOf, type Story,
} from './notes-wrap.ts';

export type Paper = 'letter' | 'a4';
/** The two papers, mm. */
export const PAPERS: Record<Paper, { readonly w: number; readonly h: number }> = { letter: { w: 215.9, h: 279.4 }, a4: { w: 210, h: 297 } };
/** The margins inside a page, mm: top, sides, foot (notes critique 13 Dec, rec 15: a journal's 15 mm sides and top, 17 mm foot; columns of 90 mm on Letter, 87 on A4). */
export const MARGINS = [15, 15, 17] as const;
/** A sheet is this much shorter than its paper, mm, so a rounding in the browser never spills a sheet onto a page of its own. */
export const SPARE = 0.6;
/** The full notes' two columns: the space between them, mm. */
export const GAP = COL_GAP_MM;
/** A sheet where the print dialog sets the page (iOS, iPadOS), mm: inside the smallest page area known, 216 mm high and 197 mm wide (A4 less a quarter inch a side). */
export const DIALOG_SHEET = { w: 186, h: 212, pad: 2 } as const;

/** A sheet's box, mm: its size and its padding (top, sides, foot); `paper` is the paper the page asks for, null where the print dialog sets it. */
export interface Box { w: number; h: number; pad: readonly [number, number, number]; paper: Paper | null }

export function sheetBox(paper: Paper, dialog: boolean): Box {
  if (dialog) { const p = DIALOG_SHEET.pad; return { w: DIALOG_SHEET.w, h: DIALOG_SHEET.h, pad: [p, p, p], paper: null }; }
  return { w: PAPERS[paper].w, h: PAPERS[paper].h - SPARE, pad: MARGINS, paper };
}

/** The regions that print on Letter (the rest of the world prints on A4). */
const LETTER = new Set(['US', 'CA', 'MX', 'PH', 'PR', 'CL', 'CO', 'VE', 'GT', 'CR', 'PA', 'DO', 'SV', 'NI', 'HN', 'BZ']);
/** The reader's paper, from their language tag ("en-US" Letter, "en-GB" A4); a tag with no region is A4, except English alone, which is Letter (the talks are for US physicians). */
export function paperOf(lang: string | undefined): Paper {
  const [l = '', r = ''] = (lang ?? '').split(/[-_]/);
  if (r) return LETTER.has(r.toUpperCase()) ? 'letter' : 'a4';
  return l.toLowerCase() === 'en' || !l ? 'letter' : 'a4';
}

/** iOS and iPadOS (an iPad says it is a Mac, with touch). */
export function printsInDialog(nav: { userAgent?: string; platform?: string; maxTouchPoints?: number } | undefined): boolean {
  if (!nav) return false;
  return /iPhone|iPad|iPod/.test(nav.userAgent ?? '') || (nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1);
}

/** The page rules the notes tab adds: the paper, and no margin, so the browser has nowhere to print a header or a footer of its own; the sheet carries its own. */
export const pageCSS = (paper: Paper): string => {
  const { w, h } = PAPERS[paper];
  return `@page { size: ${w}mm ${h}mm; margin: 0; }`;
};

/** A sheet's box as the CSS custom properties the sheet rules read (handout.ts SHEETS). */
export function boxVars(el: HTMLElement, b: Box): void {
  el.style.setProperty('--sheet-w', `${b.w}mm`);
  el.style.setProperty('--sheet-h', `${b.h}mm`);
  el.style.setProperty('--sheet-pad', `${b.pad[0]}mm ${b.pad[1]}mm ${b.pad[2]}mm`);
}

/** How the sheets of one layout are made: their box, the running head from page 2 (the talk's title, then the layout's name), and the line at every foot. */
export interface SheetsOf { box: Box; head?: string; label?: string; foot?: string }

/** The column a unit is put in: put it, take it back, ask whether the column now runs over, whether it holds nothing, and move on to the next column. `split`, for a unit that may
 *  break (a paragraph of background), puts the longest head of it that fits in the column and returns the rest, or returns null when no head fits; `alone` asks it of a unit
 *  taller than a whole column on its own (a block's top with a tall chart), which then breaks between its parts rather than run off the page. */
export interface Columns<U> {
  put(u: U): void;
  undo(u: U): void;
  over(): boolean;
  empty(): boolean;
  next(): void;
  /** True when the column is a whole sheet tall (false for the columns under the cover band). */
  whole(): boolean;
  split?(u: U, alone?: boolean): U | null;
  /** True for a unit that may wait for the head of the next column while the words after it fill this one: a chart with its caption, as a journal places a figure. */
  floats?(u: U): boolean;
  /** For a figure that runs over a column which holds something: sets it smaller, down to a share of the column, and says whether it now fits (left so) or not (put back as it was). */
  shrink?(u: U): boolean;
}

/** Fills the columns in order. A unit that runs over a column that already holds something breaks there if it may (its head stays, the rest starts the next column) or else goes
 *  whole to the next column; one too tall for its empty column breaks between its parts (a block's top: its words in this column, its chart in the next), or, with no parts,
 *  waits for a whole column (under the cover band) or stands alone in its own column (it is never dropped and never loops). */
export function pack<U>(units: readonly U[], cols: Columns<U>): void {
  // (a chart that does not fit what is left of a column that holds something waits, and goes at the head of the next column; the words after it run on and fill this one, so a column
  // is not left a third empty under a chart too tall for it (notes critique 13 Dec, rec 1c). Charts keep their order: one waiting holds back the charts after it.)
  let held: U[] = [];
  const flush = (): void => { const h = held; held = []; for (const x of h) place(x); };
  const next = (): void => { cols.next(); if (held.length) flush(); };
  function place(unit: U, wait = true): void {
    let u: U | null = unit;
    while (u) {
      const fresh = cols.empty();
      cols.put(u);
      if (!cols.over()) break;
      // (a figure set a little smaller keeps its place beside the words it belongs to, rather than leave the column empty and head the next sheet: the run7 proof, 13 Dec, Circulation 2)
      if (cols.shrink?.(u)) break;
      if (fresh) {
        // (taller than its empty column: it breaks between its parts if it has parts (a block's words here, its chart heading the next column), so a column under the cover
        // band is never left empty for a block that will not fit it whole (his Carvedilol print, 1 Dec: page 1 was the cover alone); a unit with no parts waits for a whole
        // column, or, taller than a whole column, stands alone. Nothing is dropped and nothing loops.)
        cols.undo(u);
        const rest: U | null = cols.split?.(u, true) ?? null;
        if (rest) { next(); u = rest; continue; }
        if (!cols.whole()) { next(); continue; }
        cols.put(u); next(); break;
      }
      cols.undo(u);
      if (wait && cols.floats?.(u)) { held.push(u); break; }
      const rest: U | null = cols.split?.(u) ?? null;
      next();
      // (the rest of a broken paragraph, or the whole unit, starts the next column, where the rules above hold again)
      if (rest) u = rest;
    }
  }
  for (const unit of units) {
    if (held.length && cols.floats?.(unit)) { held.push(unit); continue; }
    place(unit);
  }
  // (a chart still waiting when the run ends takes the next room there is, before a plate or the end of the notes)
  const last = held;
  held = [];
  for (const x of last) place(x, false);
}

/** How much taller than the least height balanced columns are laid, mm: level to the eye, never decided by a fraction of a pixel. */
export const BALANCE_SLACK_MM = 1;

/** An empty region under a plate this tall or more takes the next block's words when its plate does not fit, mm (about six lines); a shorter one is left as the sheet's foot. */
export const WORDS_MM = 30;
/** The sizes a figure in a column may be set at to stay there, as shares of the column. */
export const COL_FIG_STEPS = [0.92, 0.84] as const;
/** Columns that cannot be balanced still take a plate under them when one ends no more than this short of the other, mm (a figure that cannot be shared, beside the words after it). */
export const LONE_MM = 40;

/** A plate that cannot fit the room left on a sheet sets its block in the columns there while more than this share of the sheet's column area is free
 *  (rec 1c; a fifth since the outside reviews, 13 Dec: "max 15% unused inside"). */
export const FREE_SHARE = 0.2;

/** One piece of the notes: the element to place, and the section it came from (its fragment carries that section's classes, so it is styled as before). A block with a wrap figure (notes-wrap.ts)
 *  is a story: its plate goes across the sheet and the rest of it fills the columns under it; `fallback` is the pieces it is made of, for the one case no sheet can take its plate.
 *  `goesOn` marks the rest of a unit broken between columns, so the two halves can be joined again when the columns are balanced. */
interface Unit { el: HTMLElement; from: HTMLElement | null; first: boolean; last: boolean; breaks?: boolean; goesOn?: boolean; story?: Story; fallback?: Unit[] }

/** The units of the full notes, in order: the cover (a band over both columns, kept apart), each block's pieces, the questions after the talk and the quick check, the foot. */
function unitsOf(full: HTMLElement): { band: HTMLElement | null; units: Unit[] } {
  let band: HTMLElement | null = null;
  const units: Unit[] = [];
  for (const sec of [...full.children] as HTMLElement[]) {
    if (sec.classList.contains('cover')) { band = sec; continue; }
    if (sec.classList.contains('slide')) {
      // (a block with a wrap figure is a story, taken from a copy before the pieces below are taken out of the section: they stay whole for the one case no sheet can take its plate)
      const story = storyOf(sec.cloneNode(true) as HTMLElement);
      const parts: HTMLElement[] = [];
      for (const c of [...sec.children] as HTMLElement[]) {
        // (a slide of several pictures: each picture is its own unit; the background: each paragraph is)
        // (a block's top: its kicker, title and key line together, then the figure, what is on screen and the chart each a piece of their own, so a figure or a chart too tall for
        // what is left of a column waits for the next column's head while the words after it fill this one, as a journal places figures: notes critique 13 Dec, rec 1c)
        if (c.matches('div.top')) {
          const kids = [...c.children] as HTMLElement[], head = kids.findIndex((k) => k.matches('figure.fig') || k.matches('div.screen') || k.matches('figure.pic'));
          const groups = head <= 0 ? [kids] : [kids.slice(0, head), ...kids.slice(head).map((k) => [k])];
          groups.forEach((g, i) => {
            const shell = c.cloneNode(false) as HTMLElement;
            if (i > 0) shell.classList.add('cont');
            shell.append(...g);
            parts.push(shell);
          });
          continue;
        }
        if (c.matches('figure.pic.many') || c.matches('div.say')) {
          for (const p of [...c.children] as HTMLElement[]) {
            if (p.classList.contains('lbl')) continue;
            const shell = c.cloneNode(false) as HTMLElement;
            shell.append(p);
            parts.push(shell);
          }
        } else parts.push(c);
      }
      const pieces = parts.map((el, i): Unit => ({ el, from: sec, first: i === 0, last: i === parts.length - 1, breaks: el.matches('div.say') }));
      if (story) units.push({ el: sec, from: null, first: true, last: true, story, fallback: pieces });
      else units.push(...pieces);
      continue;
    }
    if (sec.classList.contains('check')) {
      const ol = sec.querySelector('ol'), items = ol ? [...ol.children] as HTMLElement[] : [];
      const head = [...sec.children].filter((c) => c !== ol) as HTMLElement[];
      if (!ol || !items.length) { units.push({ el: sec, from: null, first: true, last: true }); continue; }
      // (each question is a list of one, numbered from where it stands; the heading travels with the first question, so it never stands alone at the foot of a column)
      items.forEach((li, i) => {
        const list = ol.cloneNode(false) as HTMLElement;
        list.setAttribute('start', String(i + 1));
        list.append(li);
        let el = list;
        if (i === 0) { el = sec.ownerDocument.createElement('div'); el.className = 'qhead'; el.append(...head, list); }
        units.push({ el, from: sec, first: i === 0, last: i === items.length - 1 });
      });
      continue;
    }
    // (the closing line goes with the last question before it: alone it took a page of its own, one line on a blank sheet, Gradients 8 of 8)
    const prev = units[units.length - 1];
    if (sec.classList.contains('foot') && prev) {
      const both = sec.ownerDocument.createElement('div');
      both.className = 'with-foot';
      both.append(prev.el, sec);
      prev.el = both;
      continue;
    }
    units.push({ el: sec, from: null, first: true, last: true });
  }
  return { band, units };
}

/** What is left of a story once its plate is laid, as units of the columns: fragments of the block (so they carry its classes and close with its rule), a slide's many pictures one by one. */
function restUnits(s: Story, els: HTMLElement[]): Unit[] {
  const flat = els.flatMap((el) => (el.matches('figure.pic.many')
    ? ([...el.children] as HTMLElement[]).map((p) => { const shell = el.cloneNode(false) as HTMLElement; shell.append(p); return shell; })
    : [el]));
  return flat.map((el, i): Unit => ({ el, from: s.sec, first: false, last: i === flat.length - 1, breaks: el.matches('div.say') }));
}

/** Two halves of a unit broken between columns, joined again (a paragraph's sentences, or a block top's parts), so the columns can be laid again from the whole. */
function joined(us: readonly Unit[]): Unit[] {
  const out: Unit[] = [];
  for (const u of us) {
    const prev = out.at(-1);
    if (!u.goesOn || !prev || prev.from !== u.from || prev.el.tagName !== u.el.tagName || !!prev.breaks !== !!u.breaks) { out.push(u); continue; }
    const el = prev.el.cloneNode(false) as HTMLElement;
    if (u.breaks) {
      const a = prev.el.firstElementChild, b = u.el.firstElementChild, p = (a ?? b)!.cloneNode(false) as HTMLElement;
      p.textContent = [a?.textContent ?? '', b?.textContent ?? ''].filter(Boolean).join(' ');
      el.append(p);
    } else el.append(...[...prev.el.children, ...u.el.children].map((k) => k.cloneNode(true)));
    out[out.length - 1] = { ...prev, el, last: u.last };
  }
  return out;
}

/** The columns of real sheets in the tab. A sheet holds one or more regions of columns, one under the other: a story's plate closes the region above it (its columns balanced, so they end
 *  level, as a journal's do above a figure) and opens a new one under it. A unit goes into its section's fragment when the column's last fragment is that section's (so a block stays one block in a
 *  column); a fragment that continues a section drops its top space, one the section goes on from drops its rule. A column runs over when its content is taller than the column. */
type SheetCols = Columns<Unit> & { plate(u: Unit): HTMLElement[] | null; under(el: HTMLElement): boolean };
function sheetColumns(doc: Document, host: HTMLElement, band: HTMLElement | null, n: number, o: SheetsOf, pages: HTMLElement[]): SheetCols {
  let col!: HTMLElement, sheet!: HTMLElement, region!: HTMLElement, foot!: HTMLElement, sheets = 0;
  // (the units laid in this region, in order: a balanced region is laid again from them)
  let placed: Unit[] = [];
  // (while a region is laid again at a set height, its last column has no next: running past it means the height is too small)
  let confined = false;
  const spill = new Error('the region runs over');
  const classed = (e: Element, cls: string): boolean => e.className.split(' ').includes(cls);
  const bandsOf = (sh: HTMLElement): HTMLElement[] => (Array.from(sh.children) as HTMLElement[]).filter((c) => classed(c, 'band'));
  const regionsOf = (sh: HTMLElement): HTMLElement[] => (Array.from(sh.children) as HTMLElement[]).filter((c) => classed(c, 'cols'));
  const colsIn = (r: HTMLElement): HTMLElement[] => Array.from(r.children) as HTMLElement[];
  const regionEmpty = (): boolean => colsIn(region).every((c) => !c.children.length);
  // (a sheet that holds nothing yet: its first region empty, no plate on it)
  const fresh = (): boolean => regionEmpty() && regionsOf(sheet).length === 1 && !bandsOf(sheet).some((b) => classed(b, 'plate-band'));
  const line = (cls: string, tag: string, left: string): HTMLElement => {
    const e = doc.createElement(tag), a = doc.createElement('span'), b = doc.createElement('span');
    e.className = cls; a.textContent = left; b.className = 'n'; e.append(a, b);
    return e;
  };
  const fromOf = new WeakMap<HTMLElement, HTMLElement>();   // (a fragment, and the section it is a piece of)
  const newRegion = (): void => {
    region = doc.createElement('div');
    region.className = 'cols';
    for (let i = 0; i < n; i++) { const c = doc.createElement('div'); c.className = 'col'; region.append(c); }
    sheet.append(region, foot);
    col = region.firstElementChild as HTMLElement;
    placed = [];
  };
  const newSheet = (): void => {
    sheet = doc.createElement('div');
    sheet.className = 'sheet';
    // (the running head, from page 2: page 1 opens with the title itself)
    // (one line at the left, "Lecture notes · the talk's title", nothing at the right: the notes' name and the title each said once, notes critique 13 Dec, rec 9)
    if (sheets > 0 && o.head) sheet.append(line('sheet-head', 'div', o.label ? `${o.label} · ${o.head}` : o.head));
    if (band && sheets === 0) { const b = doc.createElement('div'); b.className = 'band'; b.append(band); sheet.append(b); }
    // (the copyright line and the page number close every sheet, so they are on every printed page; the number is filled in once the sheets are counted)
    foot = line('sheet-foot', 'p', o.foot ?? CREDIT);
    pages.push(foot.lastElementChild as HTMLElement);
    sheet.append(foot);
    host.append(sheet);
    sheets++;
    newRegion();
  };
  // (the one place a laid node is taken off again: a block tried and not fitting, a plate that leaves the columns no room, a region laid again; the sheets are laid off screen)
  const drop = (e: HTMLElement): void => e.remove();
  const mm = (px: number): number => (px * 25.4) / 96;
  /** The current region's room, mm (what the bands and regions above leave of the sheet, or the height it was set to). */
  const room = (): number => mm(readMetric(region, 'clientHeight'));
  /** The share of the sheet's column area still free from where the columns have reached: what is left of the current column and every column after it. */
  const freeShare = (): number => {
    const r = room(), cs = colsIn(region), at = cs.indexOf(col);
    const used = [...col.children].reduce((a, k) => a + mm(readMetric(k as HTMLElement, 'offsetHeight')), 0);
    return (Math.max(0, r - used) + r * (cs.length - 1 - at)) / (cs.length * roomOf(o.box).h);
  };
  const overCol = (c: HTMLElement): boolean => readMetric(c, 'scrollHeight') > readMetric(c, 'clientHeight') + 0.5;
  const holder = (u: Unit): HTMLElement => {
    if (!u.from) return col;
    const last = col.lastElementChild as HTMLElement | null;
    if (last && fromOf.get(last) === u.from) return last;
    const frag = u.from.cloneNode(false) as HTMLElement;
    fromOf.set(frag, u.from);
    if (!u.first) frag.classList.add('cont');
    col.append(frag);
    return frag;
  };

  const api: SheetCols = {
    // (page 1's objectives and running order under the first plate, across the sheet, when the sheet keeps room for the columns under them: his pick on the outside reviews, 13 Dec,
    // "Figure first"; false, the sheet as it was, when it does not)
    under(el) {
      const b = bandsOf(sheet).filter((x) => classed(x, 'plate-band')).at(-1);
      if (sheets !== 1 || !b) return false;
      b.append(el);
      if (room() >= FIT_MM && colsIn(region).every((c) => !overCol(c))) return true;
      drop(el);
      return false;
    },
    plate: (u) => {
      const laid = tryPlate(u.story!);
      if (laid) return laid;
      // (under the cover, page 1's only band, a figure may be smaller still rather than print in the columns: the journal opening is taller than the old cover, and on the iPhone dialog's
      // sheet it left the first figure no room at its least share, so it fell back to a column, 13 Dec run; page 1 is never the cover alone, so it is not moved to page 2)
      if (fresh()) return bandsOf(sheet).length ? tryPlate(u.story!, COVER_FIG_SHARE) : null;
      // (with more than a quarter of the sheet still free, the block is set in the columns here, its figure at a column's width with its caption, as a journal sets a figure in a column,
      // rather than a new sheet opened under a third of a page left blank: notes critique 13 Dec, rec 1c; the plate stays the rule wherever it fits)
      if (freeShare() > FREE_SHARE) return null;
      // (an empty region left under a plate, too short for the next plate even at its least, is filled by its words when it holds a few lines, rather than left blank at the sheet's foot:
      // a fifth of an A4 page stood empty, 13 Dec; a sliver under it goes blank, as the block would start in it with a line or two, run11)
      if (regionEmpty() && bandsOf(sheet).some((b) => classed(b, 'plate-band')) && room() >= WORDS_MM) return null;
      // (the sheet it leaves ends as a journal page ends: its last columns balanced, level, never the case and the chart down one column beside an empty one, 13 Dec run)
      if (!regionEmpty()) balance();
      newSheet();
      return tryPlate(u.story!);
    },
    put(u) {
      const h = holder(u);
      h.append(u.el);
      if (u.from) h.classList.toggle('open', !u.last);
      placed.push(u);
    },
    undo(u) {
      const h = u.el.parentElement;
      drop(u.el);
      placed = placed.filter((x) => x !== u);
      if (h && h !== col && !h.children.length) drop(h);
      else if (h && h !== col && u.from) h.classList.add('open');
    },
    // (the column's own scroll height against its box: no layout read of a block's size, one sum the browser keeps)
    over: () => overCol(col),
    // (a paragraph of background breaks between sentences, as a journal column breaks it: the longest run of its sentences that fits stays, the rest goes on in the next column)
    split(u, alone = false) {
      // (a unit taller than a whole column on its own breaks between its parts: the longest run of them that fits stays, the rest goes on in the next column)
      // (a question never breaks from its answer, nor a chart or a figure from its caption: each waits for a column that holds it whole)
      // (a block's top that runs over a column which holds something breaks there too: its title and key line at the column's foot, its picture heading the next, as a journal runs
      // a section on; whole, it left the rest of the column empty, notes critique 13 Dec, rec 1)
      const top = !alone && u.el.matches('div.top');
      if ((alone || top) && !u.breaks && u.el.children.length > 1 && !u.el.matches('div.ask') && !u.el.matches('figure.pic') && !u.el.matches('figure.fig') && !u.el.matches('div.pic-last')) {
        const kids = [...u.el.children] as HTMLElement[];
        const part = (from: number, to: number, cont: boolean): Unit => {
          const el = u.el.cloneNode(false) as HTMLElement;
          el.append(...kids.slice(from, to).map((k) => k.cloneNode(true)));
          if (cont) el.classList.add('cont');
          return { ...u, el, first: u.first && !cont, last: cont ? u.last : false, goesOn: cont || u.goesOn };
        };
        // (the head keeps at least the title, so a title never stands alone at a column's foot)
        const least = Math.max(1, kids.findIndex((k) => k.tagName === 'H2') + (top ? 2 : 1));
        for (let k = kids.length - 1; k >= least; k--) {
          const head = part(0, k, u.el.classList.contains('cont'));
          this.put(head);
          if (!this.over()) return part(k, kids.length, true);
          this.undo(head);
        }
        return null;
      }
      const p = u.breaks ? u.el.firstElementChild : null, text = p?.textContent ?? '';
      const said = sentencesOf(text);
      if (!p || said.length < 2) return null;
      const part = (from: number, to: number, cont: boolean): Unit => {
        const el = u.el.cloneNode(false) as HTMLElement, q = p.cloneNode(false) as HTMLElement;
        q.textContent = said.slice(from, to).join(' ');
        el.append(q);
        if (cont) el.classList.add('cont');
        return { ...u, el, first: u.first && !cont, last: cont ? u.last : false, goesOn: from > 0 ? true : u.goesOn };
      };
      let lo = 0, hi = said.length - 1, best: Unit | null = null;
      while (lo < hi) {
        const k = Math.ceil((lo + hi) / 2), head = part(0, k, u.el.classList.contains('cont'));
        this.put(head);
        if (this.over()) { this.undo(head); hi = k - 1; } else { this.undo(head); best = head; lo = k; }
      }
      if (!best) return null;
      this.put(best);
      return part(lo, said.length, true);
    },
    empty: () => !col.children.length,
    floats: (u) => !!u.from && !u.story && (u.el.matches('figure.pic') || u.el.matches('div.pic-last')
      || (u.el.matches('div.top') && u.el.children.length === 1 && (u.el.firstElementChild!.matches('figure.fig') || u.el.firstElementChild!.matches('figure.pic')))),
    shrink(u) {
      const own = u.el.matches('div.top') && u.el.children.length === 1 ? u.el.firstElementChild as HTMLElement : null;
      // (the figure itself; or, for the last piece of a block, the block's figure already in this column, set smaller still so the block ends beside it rather than leave its last
      // lines alone at the head of the next sheet: run8 proof, 13 Dec, Circulation 3)
      const mine = (): HTMLElement | undefined => [...col.children].filter((x) => fromOf.get(x as HTMLElement) === u.from).flatMap((x) => [...x.children])
        .map((x) => (x.matches('div.top') ? x.firstElementChild : null)).filter((x): x is HTMLElement => !!x?.matches('figure.fig')).at(-1);
      const f = own?.matches('figure.fig') ? own : u.last && u.from ? mine() : undefined;
      if (!f) return false;
      const w = colOf(roomOf(o.box).w), was = f.style.getPropertyValue('width'), now = was ? parseFloat(was) : w;
      // (a figure in a column is set at most a sixth smaller: below that it read as a thumbnail, run10, "those still suck")
      for (const k of COL_FIG_STEPS) {
        if (k * w >= now - 0.05) continue;
        f.style.setProperty('width', `${(k * w).toFixed(1)}mm`);
        if (!overCol(col)) return true;
      }
      if (was) f.style.setProperty('width', was); else f.style.removeProperty('width');
      return false;
    },
    // (a column under a band, or under another region, is short)
    whole: () => !bandsOf(sheet).length && regionsOf(sheet).length === 1,
    next() {
      const other = col.nextElementSibling as HTMLElement | null;
      if (other) col = other;
      else if (confined) throw spill;
      else newSheet();
    },
  };

  /** Lays `us` again in the current region at `h` mm of height (null: the room the sheet leaves it): true when they all fit in its columns, none running over. */
  const relay = (us: readonly Unit[], h: number | null): boolean => {
    if (h == null) { region.style.removeProperty('flex'); region.style.removeProperty('height'); } else { region.style.setProperty('flex', 'none'); region.style.setProperty('height', `${h}mm`); }
    for (const c of colsIn(region)) c.replaceChildren();
    col = region.firstElementChild as HTMLElement;
    placed = [];
    confined = true;
    try { pack(us, api); } catch (e) { if (e !== spill) throw e; return false; } finally { confined = false; }
    return colsIn(region).every((c) => !overCol(c));
  };
  /** Whether the region's columns came out near level: no column empty or holding under an eighth of what the fullest holds (a lone chart beside an empty column is not balanced). */
  const level = (): boolean => {
    // (what each column holds, not its box: a column's scrollHeight is the region's height whenever it holds less, so a figure beside three lines read as level, run11)
    const hs = colsIn(region).map((c) => [...c.children].reduce((a, k) => a + readMetric(k as HTMLElement, 'offsetHeight'), 0));
    // (a unit that cannot be shared, a figure or a question left from the block before, may end its column up to LONE_MM past the other: a plate under them, not the next block's
    // figure in a column, run11)
    return Math.min(...hs) >= Math.max(...hs) / 3 || mm(Math.max(...hs) - Math.min(...hs)) <= LONE_MM;
  };
  /** The current region's columns balanced: the least height (to half a millimetre) at which what it holds still fits, so its columns end level. False (the region as it was) when it cannot be. */
  const balance = (): boolean => {
    const us = joined(placed), full = room();
    let lo = 0, hi = full;
    while (hi - lo > 0.5) { const mid = (lo + hi) / 2; if (relay(us, mid)) hi = mid; else lo = mid; }
    // (laid a little taller than the least height: at the very edge a column's fraction of a pixel decides, and a single chart went to the second column beside an empty first, run8 proof)
    // (columns that cannot be balanced, one lone unit beside an empty column, are not set under a plate: the block goes on in the columns beside it instead, outside reviews 13 Dec,
    // "no entirely unused column")
    if (relay(us, Math.min(full, hi + BALANCE_SLACK_MM)) && level()) return true;
    relay(us, null);
    return false;
  };

  /** A story's plate on this sheet: under what the current region holds (balanced) or across its empty head, its figure as large as the room left allows and no smaller than MIN_FIG_SHARE of
   *  its size on a sheet of its own, its words filled beside the figure; the units that go on under it, or null (the sheet as it was) when it does not fit. */
  const tryPlate = (s: Story, least = MIN_FIG_SHARE): HTMLElement[] | null => {
    const wasEmpty = regionEmpty(), above = region, aboveUnits = joined(placed);
    if (!wasEmpty && !balance()) return null;
    const b = doc.createElement('div');
    b.className = 'band plate-band';
    if (wasEmpty) sheet.insertBefore(b, region); else { sheet.append(b, foot); newRegion(); }
    const fail = (): null => {
      drop(b);
      // (laid again as they were, the columns go on from where they had reached: a block set in them next follows in its order)
      if (!wasEmpty) { drop(region); region = above; relay(aboveUnits, null); } else col = region.firstElementChild as HTMLElement;
      return null;
    };
    const page = roomOf(o.box), avail = room();
    const want = Math.min(figShare(page.h), figWMax(page.w) / s.aspect);
    // (the head first, alone, to know what height is left for the figure)
    const trial = plateEls(s, plateOf(s.rows, s.aspect, page.w, want, s.key));
    b.append(trial.plate);
    drop(trial.body);
    const can = avail - mm(readMetric(b, 'offsetHeight')) - PLATE_GAP_MM - (s.key ? KEY_MM : 0) - FIT_MM;
    drop(trial.plate);
    if (can < least * want) return fail();
    // (a figure of height h, its words filled beside it: null when the plate leaves the columns no room)
    const attempt = (h: number): { plate: HTMLElement; rest: HTMLElement[] } | null => {
      const g = plateOf(s.rows, s.aspect, page.w, h, s.key), els = plateEls(s, g);
      // (a chart beside the figure keeps a column's width)
      els.text.style.setProperty('--col', `${((page.w - GAP) / 2).toFixed(2)}mm`);
      b.append(els.plate);
      const fh = (g.steps.reduce((a, x) => a + x.h, 0) * 96) / 25.4;
      const rest = fill(s, els.text, () => readMetric(els.body, 'offsetHeight') > fh + 0.5, drop);
      if (room() >= FIT_MM) return { plate: els.plate, rest };
      drop(els.plate);
      return null;
    };
    // (whether what is left of the block fits the columns under the plate, on this sheet; the columns are left empty again)
    const keeps = (rest: HTMLElement[]): boolean => {
      const ok = relay(restUnits(s, rest), null);
      for (const c of colsIn(region)) c.replaceChildren();
      col = region.firstElementChild as HTMLElement;
      placed = [];
      return ok;
    };
    // (the figure as large as the room allows; smaller, down to MIN_FIG_SHARE of its size, when that keeps the whole block on its sheet, so a chart or a case is not left alone at
    // the head of the next sheet beside an empty column; when no size keeps it, the large figure, and the block goes on on the next sheet)
    const top = Math.min(want, can);
    const sizes = [top, ...[...FIG_STEPS, MIN_FIG_SHARE, least].map((k) => k * want).filter((h, i, a) => h < top - 1 && a.indexOf(h) === i)];
    // (when no size keeps the block, the largest size that fits the sheet at all, never `top` alone: `can` is an estimate made from the head before the figure and the words are laid, and when
    // the laid plate came out a little taller than it, `top` did not fit, so the block printed its figure in a column, page 1 of Sites on the iPhone sheet, 13 Dec run)
    let laid: { plate: HTMLElement; rest: HTMLElement[] } | null = null, fits: number | null = null;
    for (const h of sizes) {
      const a = attempt(h);
      if (!a) continue;
      fits ??= h;
      if (keeps(a.rest)) { laid = a; break; }
      drop(a.plate);
    }
    if (!laid && fits != null) laid = attempt(fits);
    if (!laid) return fail();
    const { plate, rest } = laid;
    plate.classList.toggle('open', rest.length > 0);
    col = region.firstElementChild as HTMLElement;
    placed = [];
    return rest;
  };

  newSheet();
  return api;
}

/** Packs units into sheets inside a copy of `scope` shown off screen (so nothing moves on screen while it is measured, and the copy carries the classes and the box the sheets
 *  are styled by), numbers the pages, and returns the host holding the sheets. */
function lay(doc: Document, scope: HTMLElement, band: HTMLElement | null, units: Unit[], n: number, o: SheetsOf): HTMLElement {
  const probe = doc.createElement('section');
  probe.className = `${scope.className} paged`;
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;display:block;';
  boxVars(probe, o.box);
  const host = doc.createElement('div');
  host.className = 'sheets';
  probe.append(host);
  doc.body.append(probe);
  const pages: HTMLElement[] = [];
  const cols = sheetColumns(doc, host, band, n, o, pages);
  // (units in order; a story breaks the run: the units before it are packed, its plate goes across the sheet under them, and the rest of it fills the columns under the plate)
  // (the objectives and the running order leave the opening: page 1 opens with the title, the standfirst and the first block's figure, and they follow under it)
  const plan = band ? elKids(band).find((k) => hasCls(k, 'plan')) : undefined;
  plan?.remove();
  let run: Unit[] = [], planned = !plan;
  const planUnit = (): Unit => ({ el: plan!, from: null, first: true, last: true });
  for (const u of units) {
    if (!u.story) { run.push(u); continue; }
    // (a talk whose first block has no figure keeps them at the head of the columns)
    const first = !planned;
    if (first && run.length) { planned = true; run.unshift(planUnit()); }
    pack(run, cols);
    const rest = cols.plate(u);
    run = rest ? restUnits(u.story, rest) : [...u.fallback!];
    if (!planned) { planned = true; if (!(rest && cols.under(plan!))) run.unshift(planUnit()); }
  }
  if (!planned) run.unshift({ el: plan!, from: null, first: true, last: true });
  pack(run, cols);
  pages.forEach((p, i) => { p.textContent = `${i + 1} of ${pages.length}`; });
  growAll(host);
  probe.remove();
  return host;
}

const pxMm = (px: number): number => (px * 25.4) / 96;
const elKids = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[];
// (an svg element's className is not a string: its class attribute is read instead)
const hasCls = (e: Element, cls: string): boolean => (typeof e.className === 'string' ? e.className : (e.getAttribute('class') ?? '')).split(' ').includes(cls);
/** How far a plate's figure lets a name reach, mm from the figure's left, down its height: the floats its words start beside (notes-wrap.ts plateEls), less a millimetre of air. */
function wordsEdge(body: HTMLElement): { top: number; h: number; w: number }[] {
  const text = elKids(body).find((k) => hasCls(k, 'plate-text'));
  let at = 0;
  return (text ? elKids(text).filter((k) => hasCls(k, 'plate-sp')) : []).map((sp) => {
    const h = parseFloat(sp.style.getPropertyValue('height')) || 0, top = at;
    at += h;
    return { top, h, w: Number(sp.getAttribute('data-w')) - 1 };
  });
}
/** Every figure's names grown toward a print size now that its printed width is known (grow.ts; the outside reviews, 13 Dec: names printed at 2.5 to 3.9 pt). */
function growAll(root: HTMLElement): void {
  for (const k of elKids(root)) {
    if (!hasCls(k, 'fig-pic')) { growAll(k); continue; }
    const svg = elKids(k)[0], vb = /^0 0 ([\d.]+) ([\d.]+)$/.exec(svg?.getAttribute('viewBox') ?? '');
    const groups = svg ? elKids(svg).filter((g) => g.tagName.toLowerCase() === 'g' && g.hasAttribute('data-name')) : [];
    if (!vb || !groups.length) continue;
    const stage = { w: Number(vb[1]), h: Number(vb[2]) }, unit = pxMm(readMetric(k, 'clientWidth')) / stage.w;
    const body = k.parentElement?.parentElement, edge = body && hasCls(body, 'plate-body') ? wordsEdge(body) : [];
    const right = (y0: number, y1: number): number => Math.min(stage.w, ...edge.filter((e) => e.top < y1 * unit && e.top + e.h > y0 * unit).map((e) => e.w / unit));
    const boxes = groups.map((g) => parseName(g.getAttribute('data-name')));
    const ok = boxes.flatMap((b, i) => (b ? [{ b, g: groups[i]! }] : []));
    growNames(ok.map((o) => o.b), stage, unit, right).forEach((gr, i) => {
      if (gr.k > 1 || gr.dx || gr.dy) ok[i]!.g.setAttribute('transform', growTransform(ok[i]!.b, gr));
    });
  }
}

/** Lays the full notes out as sheets of two columns, in place: `full` keeps its id and classes and gains `paged` and the sheets' box; its flowing contents move into the
 *  sheets. Returns the number of sheets. */
export function paginate(doc: Document, full: HTMLElement, o: SheetsOf): number {
  const { band, units } = unitsOf(full);
  // (the iPhone print dialog's sheet, which iOS sizes itself, sets a smaller opening: handout.ts)
  full.classList.toggle('dialog', o.box.paper == null);
  const host = lay(doc, full, band, units, 2, o);
  full.replaceChildren(host);
  full.classList.add('paged');
  boxVars(full, o.box);
  return host.children.length;
}

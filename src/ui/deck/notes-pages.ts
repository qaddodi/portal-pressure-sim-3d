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
import { FIT_MM, plateFor, roomOf } from './notes-wrap.ts';

export type Paper = 'letter' | 'a4';
/** The two papers, mm. */
export const PAPERS: Record<Paper, { readonly w: number; readonly h: number }> = { letter: { w: 215.9, h: 279.4 }, a4: { w: 210, h: 297 } };
/** The margins inside a page, mm: top, sides, foot. */
export const MARGINS = [13, 13, 14] as const;
/** A sheet is this much shorter than its paper, mm, so a rounding in the browser never spills a sheet onto a page of its own. */
export const SPARE = 0.6;
/** The full notes' two columns: the space between them, mm. */
export const GAP = 7;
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
}

/** Fills the columns in order. A unit that runs over a column that already holds something breaks there if it may (its head stays, the rest starts the next column) or else goes
 *  whole to the next column; one too tall for its empty column breaks between its parts (a block's top: its words in this column, its chart in the next), or, with no parts,
 *  waits for a whole column (under the cover band) or stands alone in its own column (it is never dropped and never loops). */
export function pack<U>(units: readonly U[], cols: Columns<U>): void {
  for (const unit of units) {
    let u: U | null = unit;
    while (u) {
      const fresh = cols.empty();
      cols.put(u);
      if (!cols.over()) break;
      if (fresh) {
        // (taller than its empty column: it breaks between its parts if it has parts (a block's words here, its chart heading the next column), so a column under the cover
        // band is never left empty for a block that will not fit it whole (his Carvedilol print, 1 Dec: page 1 was the cover alone); a unit with no parts waits for a whole
        // column, or, taller than a whole column, stands alone. Nothing is dropped and nothing loops.)
        cols.undo(u);
        const rest: U | null = cols.split?.(u, true) ?? null;
        if (rest) { cols.next(); u = rest; continue; }
        if (!cols.whole()) { cols.next(); continue; }
        cols.put(u); cols.next(); break;
      }
      cols.undo(u);
      const rest: U | null = cols.split?.(u) ?? null;
      cols.next();
      // (the rest of a broken paragraph, or the whole unit, starts the next column, where the rules above hold again)
      if (rest) u = rest;
    }
  }
}

/** One piece of the notes: the element to place, and the section it came from (its fragment carries that section's classes, so it is styled as before). A plate (notes-wrap.ts) is a whole block
 *  laid across both columns at the head of a sheet: `plate` is that block, `fallback` the pieces it is made of when no sheet has room for it. */
interface Unit { el: HTMLElement; from: HTMLElement | null; first: boolean; last: boolean; breaks?: boolean; plate?: HTMLElement; fallback?: Unit[] }

/** The units of the full notes, in order: the cover (a band over both columns, kept apart), each block's pieces, the questions after the talk and the quick check, the foot. */
function unitsOf(full: HTMLElement, box: Box): { band: HTMLElement | null; units: Unit[] } {
  let band: HTMLElement | null = null;
  const units: Unit[] = [];
  for (const sec of [...full.children] as HTMLElement[]) {
    if (sec.classList.contains('cover')) { band = sec; continue; }
    if (sec.classList.contains('slide')) {
      // (a block with a wrap figure is a plate, made from a copy before the pieces below are taken out of the section: they stay whole for the sheet that has no room for it)
      const plate = plateFor(sec.cloneNode(true) as HTMLElement, roomOf(box));
      const parts: HTMLElement[] = [];
      for (const c of [...sec.children] as HTMLElement[]) {
        // (a slide of several pictures: each picture is its own unit; the background: each paragraph is)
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
      if (plate) units.push({ el: plate, from: null, first: true, last: true, plate, fallback: pieces });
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

/** The columns of real sheets in the tab: a unit goes into its section's fragment when the column's last fragment is that section's (so a block stays one block in a column);
 *  a fragment that continues a section drops its top space, one the section goes on from drops its rule. A column runs over when its content is taller than the column. */
function sheetColumns(doc: Document, host: HTMLElement, band: HTMLElement | null, n: number, o: SheetsOf, pages: HTMLElement[]): Columns<Unit> & { plate(u: Unit): boolean } {
  let col!: HTMLElement, sheet!: HTMLElement, sheets = 0;
  const classed = (e: Element, cls: string): boolean => e.className.split(' ').includes(cls);
  const bandsOf = (sh: HTMLElement): HTMLElement[] => (Array.from(sh.children) as HTMLElement[]).filter((c) => classed(c, 'band'));
  const colsOf = (sh: HTMLElement): HTMLElement => (Array.from(sh.children) as HTMLElement[]).find((c) => classed(c, 'cols'))!;
  // (a sheet's columns hold nothing yet: a plate may go on it, under whatever bands it has)
  const bare = (sh: HTMLElement): boolean => Array.from(colsOf(sh).children).every((c) => !c.children.length);
  const line = (cls: string, tag: string, left: string): HTMLElement => {
    const e = doc.createElement(tag), a = doc.createElement('span'), b = doc.createElement('span');
    e.className = cls; a.textContent = left; b.className = 'n'; e.append(a, b);
    return e;
  };
  const fromOf = new WeakMap<HTMLElement, HTMLElement>();   // (a fragment, and the section it is a piece of)
  const newSheet = (): void => {
    sheet = doc.createElement('div');
    const cols = doc.createElement('div');
    sheet.className = 'sheet'; cols.className = 'cols';
    // (the running head, from page 2: page 1 opens with the title itself)
    if (sheets > 0 && o.head) { const h = line('sheet-head', 'div', o.head); h.lastElementChild!.textContent = o.label ?? ''; sheet.append(h); }
    if (band && sheets === 0) { const b = doc.createElement('div'); b.className = 'band'; b.append(band); sheet.append(b); }
    for (let i = 0; i < n; i++) { const c = doc.createElement('div'); c.className = 'col'; cols.append(c); }
    sheet.append(cols);
    // (the copyright line and the page number close every sheet, so they are on every printed page; the number is filled in once the sheets are counted)
    const f = line('sheet-foot', 'p', o.foot ?? CREDIT);
    pages.push(f.lastElementChild as HTMLElement);
    sheet.append(f);
    host.append(sheet);
    sheets++;
    col = cols.firstElementChild as HTMLElement;
  };
  // (the one place a laid node is taken off again: a block tried and not fitting, or a plate band that leaves the columns no room; the sheets are laid off screen)
  const drop = (e: HTMLElement): void => e.remove();
  /** The columns' room on this sheet, mm (what the bands above leave). */
  const room = (): number => (readMetric(colsOf(sheet), 'clientHeight') * 25.4) / 96;
  /** The plate as a band across the head of this sheet, kept when it fits the sheet whole. */
  const tryBand = (u: Unit): boolean => {
    const b = doc.createElement('div');
    b.className = 'band plate-band';
    b.append(u.plate!);
    sheet.insertBefore(b, colsOf(sheet));
    if (room() >= FIT_MM) { col = colsOf(sheet).firstElementChild as HTMLElement; return true; }
    drop(b);
    return false;
  };
  /** A plate goes across a sheet whose columns hold nothing (this one, under the bands it has, or else the next), and the blocks after it fill the columns under it; false when it fits no
   *  sheet, and the block is laid in columns instead. */
  const placePlate = (u: Unit): boolean => {
    if (bare(sheet) && tryBand(u)) return true;
    if (bare(sheet) && !bandsOf(sheet).length) return false;
    newSheet();
    return tryBand(u);
  };
  newSheet();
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
  return {
    plate: placePlate,
    put(u) {
      const h = holder(u);
      h.append(u.el);
      if (u.from) h.classList.toggle('open', !u.last);
    },
    undo(u) {
      const h = u.el.parentElement;
      drop(u.el);
      if (h && h !== col && !h.children.length) h.remove();
      else if (h && h !== col && u.from) h.classList.add('open');
    },
    // (the column's own scroll height against its box: no layout read of a block's size, one sum the browser keeps)
    over: () => col.scrollHeight > col.clientHeight + 0.5,
    // (a paragraph of background breaks between sentences, as a journal column breaks it: the longest run of its sentences that fits stays, the rest goes on in the next column)
    split(u, alone = false) {
      // (a unit taller than a whole column on its own breaks between its parts: the longest run of them that fits stays, the rest goes on in the next column)
      if (alone && !u.breaks && u.el.children.length > 1) {
        const kids = [...u.el.children] as HTMLElement[];
        const part = (from: number, to: number, cont: boolean): Unit => {
          const el = u.el.cloneNode(false) as HTMLElement;
          el.append(...kids.slice(from, to).map((k) => k.cloneNode(true)));
          if (cont) el.classList.add('cont');
          return { ...u, el, first: u.first && !cont, last: cont ? u.last : false };
        };
        // (the head keeps at least the title, so a title never stands alone at a column's foot)
        const least = Math.max(1, kids.findIndex((k) => k.tagName === 'H2') + 1);
        for (let k = kids.length - 1; k >= least; k--) {
          const head = part(0, k, u.el.classList.contains('cont'));
          this.put(head);
          if (!this.over()) return part(k, kids.length, true);
          this.undo(head);
        }
        return null;
      }
      const p = u.breaks ? u.el.firstElementChild : null, text = p?.textContent ?? '';
      const said = text.split(/(?<=[.?!])\s+(?=[A-Z(“"])/);
      if (!p || said.length < 2) return null;
      const part = (from: number, to: number, cont: boolean): Unit => {
        const el = u.el.cloneNode(false) as HTMLElement, q = p.cloneNode(false) as HTMLElement;
        q.textContent = said.slice(from, to).join(' ');
        el.append(q);
        if (cont) el.classList.add('cont');
        return { ...u, el, first: u.first && !cont, last: cont ? u.last : false };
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
    // (a column under a band is short: the cover's, or a plate's)
    whole: () => !bandsOf(sheet).length,
    next() {
      const other = col.nextElementSibling as HTMLElement | null;
      if (other) col = other; else newSheet();
    },
  };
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
  // (units in order; a plate breaks the run: the units before it are packed, then it goes across the head of a sheet, and the units after it fill the columns under it)
  let run: Unit[] = [];
  for (const u of units) {
    if (!u.plate) { run.push(u); continue; }
    pack(run, cols);
    run = cols.plate(u) ? [] : [...u.fallback!];
  }
  pack(run, cols);
  pages.forEach((p, i) => { p.textContent = `${i + 1} of ${pages.length}`; });
  probe.remove();
  return host;
}

/** Lays the full notes out as sheets of two columns, in place: `full` keeps its id and classes and gains `paged` and the sheets' box; its flowing contents move into the
 *  sheets. Returns the number of sheets. */
export function paginate(doc: Document, full: HTMLElement, o: SheetsOf): number {
  const { band, units } = unitsOf(full, o.box);
  const host = lay(doc, full, band, units, 2, o);
  full.replaceChildren(host);
  full.classList.add('paged');
  boxVars(full, o.box);
  return host.children.length;
}

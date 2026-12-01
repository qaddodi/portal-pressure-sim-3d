// The full notes laid out as pages of two columns in the notes tab itself (owner, 1 Dec 2026: "Two columns, recs 2 to 6", then "i don't think it worked 2 columns").
// Safari prints CSS columns as one column: WebKit does not carry a multi-column box across printed pages (WebKit bugs 122214 "column-count property ignored when printing",
// 156300 "Printing does not respect multi-column layouts", 187610 "Webkit Columns Broken on Print View"). So the page does not ask the browser for columns at all: it measures
// its own blocks in the tab, fills two fixed columns a sheet, and prints one sheet a page. What the tab shows is what prints.
//
// A sheet is 182 x 210 mm. The page box it prints in is the reader's, and it is smaller than the paper's margins say: Safari, with its headers and footers on (as it prints by
// default), keeps about 18 mm above and below the page's own margins for them (his print preview, 1 Dec: the text of every page starts 31 mm down a Letter page whose margin is
// 13 mm), so a Letter page holds 216 mm and A4 234 mm; Chrome and a PDF hold 252 and 270. 210 mm fits them all, so every sheet is one page and a page is one sheet. The width,
// 182 mm, fits inside the side margins of Letter (190 mm) and A4 (184 mm). The units that fill it are the
// approved ones (docs/approved/notes-pdf-layout.md): a block's top (title, Do, the line to say, On screen, its chart) is one unit and never splits; the background flows by
// paragraph, then the question and the sources; a slide of more than two pictures gives each picture its own unit; the questions after the talk flow by question.
// Every sheet ends with the owner's copyright line, in the sheet itself, so it is on every printed page in every browser (Safari prints no @page margin boxes).
//
// The run sheet keeps its one flowing column on screen; for print the tab lays a copy of it out the same way, as one-column sheets of 178 x 208 mm (inside A4's 16 mm side
// margins and Safari's page box under the run sheet's own margins), each with the copyright line.

import { CREDIT } from '../shell/words.ts';

/** The sheet and its two columns, mm. */
export const SHEET = { w: 182, h: 210, gap: 7 } as const;
/** The run sheet's printed sheet: one column, mm. */
export const RUN_SHEET = { w: 178, h: 208 } as const;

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
 *  whole to the next column; one too tall for an empty column under the cover band tries the next column; one taller than a whole sheet's column breaks between its parts (a
 *  block's top: its words in one column, its chart in the next), or, with no parts, stands alone in its own column (it is never dropped and never loops). */
export function pack<U>(units: readonly U[], cols: Columns<U>): void {
  for (const unit of units) {
    let u: U | null = unit;
    while (u) {
      const fresh = cols.empty();
      cols.put(u);
      if (!cols.over()) break;
      if (fresh) {
        if (!cols.whole()) { cols.undo(u); cols.next(); continue; }
        // (taller than a whole column: it breaks between its parts if it has parts, else it stands alone; nothing is dropped and nothing loops)
        cols.undo(u);
        const rest: U | null = cols.split?.(u, true) ?? null;
        if (!rest) { cols.put(u); cols.next(); break; }
        cols.next(); u = rest; continue;
      }
      cols.undo(u);
      const rest: U | null = cols.split?.(u) ?? null;
      cols.next();
      // (the rest of a broken paragraph, or the whole unit, starts the next column, where the rules above hold again)
      if (rest) u = rest;
    }
  }
}

/** One piece of the notes: the element to place, and the section it came from (its fragment carries that section's classes, so it is styled as before). */
interface Unit { el: HTMLElement; from: HTMLElement | null; first: boolean; last: boolean; breaks?: boolean }

/** The units of the full notes, in order: the cover (a band over both columns, kept apart), each block's pieces, the questions after the talk and the quick check, the foot. */
function unitsOf(full: HTMLElement): { band: HTMLElement | null; units: Unit[] } {
  let band: HTMLElement | null = null;
  const units: Unit[] = [];
  for (const sec of [...full.children] as HTMLElement[]) {
    if (sec.classList.contains('cover')) { band = sec; continue; }
    if (sec.classList.contains('slide')) {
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
      parts.forEach((el, i) => units.push({ el, from: sec, first: i === 0, last: i === parts.length - 1, breaks: el.matches('div.say') }));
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
    units.push({ el: sec, from: null, first: true, last: true });
  }
  return { band, units };
}

/** The columns of real sheets in the tab: a unit goes into its section's fragment when the column's last fragment is that section's (so a block stays one block in a column);
 *  a fragment that continues a section drops its top space, one the section goes on from drops its rule. A column runs over when its content is taller than the column. */
function sheetColumns(doc: Document, host: HTMLElement, band: HTMLElement | null, n: number, foot: string): Columns<Unit> {
  let col!: HTMLElement, sheets = 0;
  const fromOf = new WeakMap<HTMLElement, HTMLElement>();   // (a fragment, and the section it is a piece of)
  const newSheet = (): void => {
    const sheet = doc.createElement('div'), cols = doc.createElement('div');
    sheet.className = 'sheet'; cols.className = 'cols';
    if (band && sheets === 0) { const b = doc.createElement('div'); b.className = 'band'; b.append(band); sheet.append(b); }
    for (let i = 0; i < n; i++) { const c = doc.createElement('div'); c.className = 'col'; cols.append(c); }
    sheet.append(cols);
    // (the copyright line closes every sheet, so it is on every printed page)
    if (foot) { const f = doc.createElement('p'); f.className = 'sheet-foot'; f.textContent = foot; sheet.append(f); }
    host.append(sheet);
    sheets++;
    col = cols.firstElementChild as HTMLElement;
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
    put(u) {
      const h = holder(u);
      h.append(u.el);
      if (u.from) h.classList.toggle('open', !u.last);
    },
    undo(u) {
      const h = u.el.parentElement;
      u.el.remove();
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
        for (let k = kids.length - 1; k > 0; k--) {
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
    whole: () => !(band && col.closest('.sheet') === host.firstElementChild),
    next() {
      const other = col.nextElementSibling as HTMLElement | null;
      if (other) col = other; else newSheet();
    },
  };
}

/** Packs units into sheets inside a copy of `scope` shown off screen (so nothing moves on screen while it is measured, and the copy carries the classes the sheets are styled by),
 *  and returns the host holding the sheets. */
function lay(doc: Document, scope: HTMLElement, band: HTMLElement | null, units: Unit[], n: number, foot: string): HTMLElement {
  const probe = doc.createElement('section');
  probe.className = `${scope.className} paged`;
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;display:block;';
  const host = doc.createElement('div');
  host.className = 'sheets';
  probe.append(host);
  doc.body.append(probe);
  pack(units, sheetColumns(doc, host, band, n, foot));
  probe.remove();
  return host;
}

/** Lays the full notes out as sheets of two columns, in place: `full` keeps its id and classes and gains `paged`; its flowing contents move into the sheets. `foot` closes every
 *  sheet (the owner's copyright line, words.ts CREDIT). Returns the number of sheets. */
export function paginate(doc: Document, full: HTMLElement, foot = CREDIT): number {
  const { band, units } = unitsOf(full);
  const host = lay(doc, full, band, units, 2, foot);
  full.replaceChildren(host);
  full.classList.add('paged');
  return host.children.length;
}

/** The run sheet for print: a copy of it (`run` itself keeps flowing on screen) laid out as one-column sheets, row by row, each sheet closed by `foot`. The copy has the id
 *  `run-pages` and the classes of the run sheet plus `paged`; the page shows it only in print. Returns the copy, placed after the last layout. */
export function paginateRun(doc: Document, run: HTMLElement, foot = CREDIT): HTMLElement {
  const copy = run.cloneNode(true) as HTMLElement;
  copy.id = 'run-pages';
  copy.setAttribute('aria-hidden', 'true');
  const units: Unit[] = ([...copy.children] as HTMLElement[]).map((el) => ({ el, from: null, first: true, last: true }));
  const host = lay(doc, run, null, units, 1, foot);
  copy.replaceChildren(host);
  copy.classList.add('paged');
  (run.parentElement ?? doc.body).append(copy);
  return copy;
}

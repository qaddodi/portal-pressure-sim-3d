// The full notes laid out as pages of two columns in the notes tab itself (owner, 1 Dec 2026: "Two columns, recs 2 to 6", then "i don't think it worked 2 columns").
// Safari prints CSS columns as one column: WebKit does not carry a multi-column box across printed pages (WebKit bugs 122214 "column-count property ignored when printing",
// 156300 "Printing does not respect multi-column layouts", 187610 "Webkit Columns Broken on Print View"). So the page does not ask the browser for columns at all: it measures
// its own blocks in the tab, fills two fixed columns a sheet, and prints one sheet a page. What the tab shows is what prints.
//
// A sheet is a whole page, and the page is US Letter, always (owner, 16 Dec 2026: "notes should be standardized pdf letter size ONLY"). The page asks the browser for its paper and no margins
// (@page { size; margin: 0 }), so no browser adds a header or a footer of its own (they need a margin to print in), and the sheet draws its own inside the page box: its margins as padding, a running
// head from page 2 (the talk's title), and at its foot the owner's copyright line with the page number. Chrome, Safari on a Mac and a saved PDF all fill the page the same way. (There used to be A4,
// chosen from the reader's language, and a smaller 186 x 212 mm sheet for the iOS print dialog; there is one paper now, so every rule is tuned for one box.)
// The units that fill a sheet are the
// approved ones (docs/approved/notes-pdf-layout.md): a block's top (title, Do, the line to say, On screen, its chart) is one unit and never splits; the background flows by
// paragraph, then the question and the sources; a slide of more than two pictures gives each picture its own unit; the questions after the talk flow by question.

import { CREDIT } from '../shell/words.ts';
import { readMetric, readPlace, readStyle } from '../layout-snap.ts';
import { type Cut, NO_CUT, PRINT_STAY, columnAll, layNames, namesCrowded } from './figures/names-dom.ts';
import { finishSheets } from './notes-end.ts';
import { featherSheets } from './notes-feather.ts';
import { holdPictures } from './notes-hold.ts';
import { sameOn, watched, type Knobs } from './notes-knobs.ts';
import { sheetBlank } from './notes-blank.ts';
import { titleStep } from './notes-title.ts';
import { keysOnce } from './figures/key-once.ts';
import { GROW_MAX } from './figures/grow.ts';
import { ROUND_CAP } from './chart-widths.ts';
import {
  AIR_MM, BAND_MM, COL_GAP_MM, MAX_MEASURE_MM, plateHolds, COVER_FIG_SHARE, FIG_STEPS, FIG_W_SHARE, HALF_W_SHARE, HERO_SHARE, HERO_W_SHARE, colOf, FIT_MM, KEY_MM, MIN_FIG_SHARE, PLATE_GAP_MM,
  BLEED_MAX_MM, bleedOf, bleedRoom, captionMm, COLUMN_BLEED_MM, figWMax, figShare, fill, freeEdge, NAME_FLOOR_PT, plateEls, plateOf, roomOf, sentencesOf, LINES_CHARS, WIDOW_CHARS, HEAD_CHARS,
  isWideFig, storyOf, STRIP_W, chartWidest, trimEmpty, type Plate, type Story,
} from './notes-wrap.ts';

/** The paper, mm: US Letter. */
export const PAPER = { w: 215.9, h: 279.4 } as const;
/** The margins inside a page, mm: top, sides, foot (notes critique 13 Dec, rec 15: a journal's 15 mm sides and top, 17 mm foot; columns of 90 mm). */
export const MARGINS = [15, 15, 17] as const;
/** A sheet is this much shorter than its paper, mm, so a rounding in the browser never spills a sheet onto a page of its own. */
export const SPARE = 0.6;
/** The full notes' two columns: the space between them, mm. */
export const GAP = COL_GAP_MM;

/** A sheet's box, mm: its size and its padding (top, sides, foot). */
export interface Box { w: number; h: number; pad: readonly [number, number, number] }

/** The one sheet. */
export function sheetBox(): Box {
  return { w: PAPER.w, h: PAPER.h - SPARE, pad: MARGINS };
}

/** iOS and iPadOS (an iPad says it is a Mac, with touch): the screen shows the sheet scaled to the screen it is held in (handout.ts layOutSheets). The paper is Letter there as everywhere. */
export function onIOS(nav: { userAgent?: string; platform?: string; maxTouchPoints?: number } | undefined): boolean {
  if (!nav) return false;
  return /iPhone|iPad|iPod/.test(nav.userAgent ?? '') || (nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1);
}

/** The page rule the notes tab adds: Letter, and no margin, so the browser has nowhere to print a header or a footer of its own; the sheet carries its own. */
export const pageCSS = (): string => `@page { size: ${PAPER.w}mm ${PAPER.h}mm; margin: 0; }`;

/** A sheet's box as the CSS custom properties the sheet rules read (handout.ts SHEETS). */
export function boxVars(el: HTMLElement, b: Box): void {
  el.style.setProperty('--sheet-w', `${b.w}mm`);
  el.style.setProperty('--sheet-h', `${b.h}mm`);
  el.style.setProperty('--sheet-pad', `${b.pad[0]}mm ${b.pad[1]}mm ${b.pad[2]}mm`);
}

/** How the sheets of one layout are made: their box, the running head from page 2 (the talk's title, then the layout's name), and the line at every foot. */
/** How a talk is laid: with the two-line rule under a heading (`twoLine`, owner 17 Dec) or the old three; `fired` counts the breaks that rule decided, `score` adds up the kept sheets' scores. */
export interface LayRule { twoLine: boolean; fired: number; score: number; noise?: number; leadHere?: number; wide?: boolean }
/** What a laid sheet was kept in, and the versions that came near it: the plan a repair lays the talk again from (`repair`). */
export interface SheetPlan { t: Try; left: string; score: number; alts: { t: Try; score: number; left: string }[] }
/** `replay`: the versions the first sheets are laid in (the rest are searched); `plan` and `blanks` come back: each kept sheet's plan and its blank share once the talk is finished. */
export interface SheetsOf { box: Box; head?: string; label?: string; foot?: string; rule?: LayRule; replay?: readonly Try[]; plan?: SheetPlan[]; blanks?: number[]; fill?: number; watch?: LayWatch }
/** Who hears the laying (the notes' loading sheet, notes-pdf.ts): each sheet kept and each whole laying begun; `spare` false stops the optional layings that only make the pages fuller,
 *  so a talk is laid once at least and never for minutes (20 Dec, ascites stuck at 94%: up to 25 layings of about 35 s each). */
export interface LayWatch { sheet?(n: number): void; laying?(k: number, why: 'first' | 'better'): void; spare?(): boolean }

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
/** The least share of a column a figure is set at where neither its names nor its words say its floor (floorOf); and the least room, mm, worth setting a figure smaller in at a
 *  sheet's foot (footFig). */
export const FIG_FLOOR_SHARE = 0.6, FOOT_ROOM_MM = 30;
/** The share of its width a figure keeps when set smaller to stay in a column that runs over (shrink): a sixth off at most, never down to its names' floor. */
export const SHRINK_KEEP = 5 / 6;
/** The widths, as shares of a column, a figure taller than a whole column on its own is set at, the first that fits: never cut off at the page's foot (gastric-varices Figs 7 and 8, 14 Dec pm). */
export const LONE_FIG_STEPS = [0.76, 0.68, 0.6, 0.52, 0.44, 0.36] as const;
/** Columns that cannot be balanced still take a plate under them when one ends no more than this short of the other, mm (a figure that cannot be shared, beside the words after it). */
export const LONE_MM = 40;
/** The tallest a figure is grown when a sheet is laid with its figures larger than the sheet gives them (TRIES), as a share of the sheet's room. */
export const MAX_FIG_SHARE = 0.62;
/** How close, mm, a plate's figure is brought to the largest size its sheet allows (tryPlate). */
export const GROW_MM = 2;
/** A roundel is grown a fiftieth of its figure's width at a time. */
export const ROUND_STEP = 0.02;
/** A figure set to its words' depth (tryPlate): measured again at most this many times, and changed only when that saves this much height, mm (about a line and a half). */
export const SNUG_TRIES = 3, SNUG_MM = 6;

/** A plate that cannot fit the room left on a sheet sets its block in the columns there while more than this share of the sheet's column area is free
 *  (rec 1c; a fifth after the outside reviews, 13 Dec; under a tenth since "still some wasted space", owner 13 Dec evening). */
export const FREE_SHARE = 0.08;
/** Lines of a heading's key line kept under it at a column's foot, and lines that go on, when the key line breaks (leadBreak); three here, as two lines left Ten years and Ascites 26 mm blank more. */
export const LEAD_HERE_LINES = 3, LEAD_NEXT_LINES = 2;
/** The fewest lines of a key line that may stand under its heading at a column's foot where the talk is laid again for blank pages (LayRule.leadHere). */
export const LEAD_HERE_MIN = 2;
/** The share of a sheet's columns that must stand free for a block whose plate does not fit there to run on in them, its figure heading the next sheet. */
export const RUN_ON_SHARE = 0.05;
/** The widow, head and three-line limits of a break: one rule with the plate's (notes-wrap.ts breakToFit). */
export { HEAD_CHARS, LINES_CHARS, WIDOW_CHARS } from './notes-wrap.ts';
export const wordBits = (s: string): string[] => s.split(/(?<![<>≤≥=±≈~]) /);

/** One piece of the notes: the element to place, and the section it came from (its fragment carries that section's classes, so it is styled as before). A block with a wrap figure (notes-wrap.ts)
 *  is a story: its plate goes across the sheet and the rest of it fills the columns under it; `fallback` is the pieces it is made of, for the one case no sheet can take its plate.
 *  `goesOn` marks the rest of a unit broken between columns, so the two halves can be joined again when the columns are balanced. */
export interface Unit {
  el: HTMLElement; from: HTMLElement | null; first: boolean; last: boolean; breaks?: boolean; goesOn?: boolean; story?: Story; fallback?: Unit[];
  /** the picture of a figure group, as a piece of its block: set as a band across the sheet where its panels can be PANEL_MIN_SHARE of the measure, else waits for the next sheet's head */
  band?: Story;
  /** a wide picture taken from its block's top to follow the block's words (besideFirst): it is laid as it comes, never taken out again */
  later?: boolean;
  /** the block's Sources line, kept with this piece's last line wherever it goes (design lead, 15 Dec, L3: a Sources line alone at a column's or a page's head, budd-chiari p9, ncph p9,
   *  meso-rex p4, variceal-bleed p13): laid after it, taken off with it, and carried by the last piece when it breaks (tailed) */
  tail?: HTMLElement;
}

/** The units with each Sources line taken in as the tail of the piece before it, of its block (Unit.tail): a Sources line never stands as a unit of its own after another piece. */
export function tailed(us: readonly Unit[]): Unit[] {
  const out: Unit[] = [];
  for (const u of us) {
    const prev = out.at(-1);
    if (u.el.matches('p.src') && prev && !prev.tail && !prev.story && prev.from === u.from) out[out.length - 1] = { ...prev, tail: u.el, last: u.last };
    else out.push(u);
  }
  return out;
}
/** A Sources line kept with a piece that is laid some other way (a group's picture set as a plate): it goes on as a unit after it. */
export const tailOf = (u: Unit): Unit[] => (u.tail ? [{ el: u.tail, from: u.from, first: false, last: u.last }] : []);

/** Marks each block with the part of the talk it is in (`data-part`, for the running head: the kicker over its title, which handout.ts prints only where the part changes, carried on)
 *  and the last background of the talk `data-fin` (finMark: the end mark). A copy of a block or of its background shell carries the marks. */
export function marks(full: HTMLElement): void {
  let part = '', last: HTMLElement | null = null;
  for (const sec of [...full.children] as HTMLElement[]) {
    if (!sec.classList.contains('slide')) continue;
    const top = ([...sec.children] as HTMLElement[]).find((c) => c.matches('div.top'));
    const kick = top ? ([...top.children] as HTMLElement[]).find((c) => c.matches('p.kick')) : undefined;
    if (kick) part = (kick.textContent ?? '').trim();
    sec.setAttribute('data-part', part);
    last = ([...sec.children] as HTMLElement[]).find((c) => c.matches('div.say')) ?? last;
  }
  last?.setAttribute('data-fin', '');
}

/** The units of the full notes, in order: the cover (a band over both columns, kept apart), each block's pieces, the questions after the talk and the quick check, the foot. */
export function unitsOf(full: HTMLElement): { band: HTMLElement | null; units: Unit[]; colophon: HTMLElement | null } {
  let band: HTMLElement | null = null, colophon: HTMLElement | null = null;
  const units: Unit[] = [];
  marks(full);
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
          // (the heading keeps the first thing it heads (the figure, the case or the chart) in its unit: a title and key line were their own unit, so they stood at a column's foot with what
          // they head opening the next column or the next page (Sites 4 and 5, 14 Dec: "Schistosomiasis" at a page's foot, its patient overleaf). The unit breaks only where split allows,
          // never leaving the heading bare)
          // (a picture set across both columns, a wide algorithm or a summary table, takes its heading into its band (wideOf): set apart, the heading stood alone at a column's head
          // with the rest of the sheet blank and the table overleaf (Sites 9, 14 Dec))
          const groups0 = head <= 0 ? [kids] : [kids.slice(0, head + 1), ...kids.slice(head + 1).map((k) => [k])];
          // (what is on screen breaks between its pieces, the case, its readings, its lab table, as a column breaks a block's words: taken whole, a case and its tables that did not fit the
          // rest of a column moved on together and left the room blank (layout check, 14 Dec pm: gastric-varices p2, variceal-bleed p5 and p9, encephalopathy p9). A heading keeps the case)
          const groups = groups0.flatMap((g) => {
            const last = g.at(-1), pieces = last ? [...last.children] as HTMLElement[] : [];
            if (!last?.matches('div.screen') || pieces.length < 2) return [g];
            return pieces.map((k, j) => {
              const shell = last.cloneNode(false) as HTMLElement;
              if (j > 0) shell.classList.add('cont');
              shell.append(k);
              return j === 0 ? [...g.slice(0, -1), shell] : [shell];
            });
          });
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
      const pieces = tailed(parts.map((el, i): Unit => ({
        el, from: sec, first: i === 0, last: i === parts.length - 1, breaks: el.matches('div.say'),
        // (the group's picture under its heading too: since a heading keeps what it heads (018fe2922) the picture is never its top's first child, and a group read only as a first child
        // fell into a column, its panels and their monitors past the page's foot, its caption and keys cut off (gastric-varices Figs 7 and 8, 14 Dec pm))
        ...(story?.group && el.matches('div.top') && ([...el.children] as HTMLElement[]).some((k) => k.matches('figure.fig.group')) ? { band: story } : {}),
      })));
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
    // (the closing line is the notes' colophon: it is set in the last sheet's foot, never in the columns, where alone it took a page of its own (Gradients 8 of 8) and, with the
    // last question, a page of three lines (Sites 10 of 10, 13 Dec proof))
    if (sec.classList.contains('foot')) { colophon = sec; continue; }
    units.push({ el: sec, from: null, first: true, last: true });
  }
  return { band, units, colophon };
}

/** A piece of a block's heading: its title, the small line over it, its key line. */
export const headPiece = (k: HTMLElement): boolean => k.tagName.toLowerCase() === 'h2' || k.matches('p.kick') || k.matches('div.line-say');

/** A unit that is an algorithm too wide for a column (handout.ts `figure.pic.wide`): it is laid across both columns at its natural size, in a band of its own (wideStep). */
export const wideOf = (u: Unit): HTMLElement | null => {
  if (u.story) return null;
  if (u.el.matches('figure.pic.wide')) return u.el;
  // (alone in its shell, or the last of a block's top after its heading: the band carries the heading over the picture, across the sheet)
  const ks = [...u.el.children] as HTMLElement[], last = ks.at(-1);
  if (!last?.matches('figure.pic.wide')) return null;
  return ks.slice(0, -1).every(headPiece) ? last : null;
};
/** A block's figure that was drawn in the wide frame (notes-wrap.ts WIDE_MARK) and met in the stream of units, not as its block's plate (the plate did not fit where the block came, so its words ran
 *  on and its figure heads the sheet after): across both columns, as a hero is, never squeezed into one. Not `wideOf`: a table too wide for a column takes the words of its block after it and
 *  lets only review questions run ahead of it, where the words of a panorama's block run ahead under its heading as they do beside a plate (headAhead). */
export const panoramaOf = (u: Unit): HTMLElement | null => {
  if (u.story || u.later) return null;
  const is = (e: HTMLElement | undefined): boolean => !!e && e.matches('figure.fig') && !e.classList.contains('group') && isWideFig(e);
  if (is(u.el)) return u.el;
  const ks = [...u.el.children] as HTMLElement[], last = ks.at(-1);
  return last && is(last) && ks.slice(0, -1).every(headPiece) ? last : null;
};

/** What a plate took beside its figure from the units after its block (besideMore): the stream that goes on after it in their place (the rest of a paragraph broken there, the figures
 *  and charts that waited for the words laid beside it, then what was not reached), or null when it took nothing. */
export type Took = { next: Unit[]; all?: boolean } | null;
/** The most figures or charts the words beside a plate run past (besideMore). */
export const BESIDE_SKIP = 3;

/** What is left of a story once its plate is laid, as units of the columns: fragments of the block (so they carry its classes and close with its rule), a slide's many pictures one by one. */
export function restUnits(s: Story, els: HTMLElement[]): Unit[] {
  // (and what is on screen, a piece at a time, as in the columns (unitsOf): the case, its readings, its lab table)
  const flat = els.flatMap((el) => (el.matches('figure.pic.many') || (el.matches('div.screen') && el.children.length > 1)
    ? ([...el.children] as HTMLElement[]).map((p, j) => {
      const shell = el.cloneNode(false) as HTMLElement;
      if (j > 0 && el.matches('div.screen')) shell.classList.add('cont');
      // (a copy: the leftovers are laid on trial (keeps, the version judge) before the one that stands, and a piece moved out of them emptied the case the next lay read
      // (gastric-varices p1, 14 Dec: the patient printed nowhere))
      shell.append(p.cloneNode(true));
      return shell;
    })
    : [el]));
  // (page 1's running order is no part of the block: it is laid on its own, not as a piece of block 1, so it can open page 2 apart from it)
  return tailed(flat.map((el, i): Unit => ({ el, from: el.classList.contains('rail') ? null : s.sec, first: false, last: i === flat.length - 1, breaks: el.matches('div.say') })));
}

/** Keeps characters [from, to) of an element's text (inline marks stay where their words do) in a clone of it. */
export const textSlice = (p: HTMLElement, from: number, to: number): HTMLElement => {
  // (a paragraph of plain words has no marks to keep: its clone holds the slice)
  if (!p.children?.length && Array.from(p.childNodes ?? []).every((n) => n.nodeType === 3)) {
    const c = p.cloneNode(false) as HTMLElement;
    c.textContent = (p.textContent ?? '').slice(from, to);
    return c;
  }
  let n = 0;
  const cut = (e: Node, root: boolean): Node | null => {
    if (e.nodeType === 3) {
      const t = e.nodeValue ?? '', a = Math.max(from, n) - n, b = Math.min(to, n + t.length) - n;
      n += t.length;
      if (b <= a) return null;
      const c = e.cloneNode(false);
      c.nodeValue = t.slice(a, b);
      return c;
    }
    const c = e.cloneNode(false) as HTMLElement;
    for (const k of Array.from(e.childNodes ?? [])) { const r = cut(k, false); if (r) c.append(r); }
    return root || c.childNodes.length ? c : null;
  };
  return cut(p, true) as HTMLElement;
};

/** Two halves of a unit broken between columns, joined again (a paragraph's sentences, or a block top's parts), so the columns can be laid again from the whole. */
export function joined(us: readonly Unit[]): Unit[] {
  const out: Unit[] = [];
  for (const u of us) {
    const prev = out.at(-1);
    if (!u.goesOn || !prev || prev.from !== u.from) { out.push(u); continue; }
    const contLi = u.el.matches('ol') ? (u.el.firstElementChild as HTMLElement | null) : null;
    if (contLi?.matches('li.cont') && (prev.el.matches('div.qhead') || prev.el.matches('ol'))) {
      const el = prev.el.cloneNode(true) as HTMLElement, ol = el.matches('div.qhead') ? (el.lastElementChild as HTMLElement | null) : el;
      const li = ol?.firstElementChild as HTMLElement | null, a1 = li ? ([...li.children] as HTMLElement[]).find((k) => k.matches('p.a')) : null;
      const ks = [...contLi.children] as HTMLElement[], a2 = ks[0]?.matches('p.a') ? ks[0] : null;
      if (li && a2) {
        if (a1) { a1.textContent = [a1.textContent ?? '', a2.textContent ?? ''].filter(Boolean).join(' '); li.append(...ks.slice(1).map((k) => k.cloneNode(true) as HTMLElement)); }
        else li.append(...ks.map((k) => k.cloneNode(true) as HTMLElement));
        out[out.length - 1] = { ...prev, el, last: u.last, tail: u.tail };
        continue;
      }
    }
    if (u.el.matches('div.ask.cont') && prev.el.matches('div.ask')) {
      const el = prev.el.cloneNode(true) as HTMLElement, a1 = ([...el.children] as HTMLElement[]).find((k) => k.matches('p.a'));
      const ks = [...u.el.children] as HTMLElement[], a2 = ks[0]?.matches('p.a') ? ks[0] : null;
      if (a1 && a2) {
        a1.textContent = [a1.textContent ?? '', a2.textContent ?? ''].filter(Boolean).join(' ');
        el.append(...ks.slice(1).map((k) => k.cloneNode(true) as HTMLElement));
        out[out.length - 1] = { ...prev, el, last: u.last, tail: u.tail };
        continue;
      }
    }
    if (prev.el.tagName !== u.el.tagName || !!prev.breaks !== !!u.breaks) { out.push(u); continue; }
    const el = prev.el.cloneNode(false) as HTMLElement;
    if (u.breaks) {
      const a = prev.el.firstElementChild, b = u.el.firstElementChild, p = (a ?? b)!.cloneNode(false) as HTMLElement;
      p.textContent = [a?.textContent ?? '', b?.textContent ?? ''].filter(Boolean).join(' ');
      el.append(p);
    } else {
      const ks = [...prev.el.children].map((k) => k.cloneNode(true) as HTMLElement), more = [...u.el.children].map((k) => k.cloneNode(true) as HTMLElement);
      // (a key line broken between columns (leadBreak) is one key line again)
      const pa = ks.at(-1)?.matches('div.line-say') ? ks.at(-1)!.firstElementChild : null, pb = more[0]?.matches('div.line-say.cont') ? more[0].firstElementChild : null;
      // (a key line broken between its paragraphs gives them back as they were)
      if (pa && more[0]?.matches('div.line-say.paras')) {
        ks.at(-1)!.append(...Array.from(more[0].children));
        more.shift();
      } else if (pa && pb) {
        if (!pa.children.length && !pb.children.length) pa.textContent = (pa.textContent ?? '') + (pb.textContent ?? '');
        else pa.append(...Array.from(pb.childNodes));
        more.shift();
      }
      el.append(...ks, ...more);
    }
    out[out.length - 1] = { ...prev, el, last: u.last, tail: u.tail };
  }
  return out;
}

/** A plate whose title stands beside its figure (Try.sideHead): the figure up to this share of the page wide, and of its height. */
export const SIDE_W_SHARE = 0.8, SIDE_FIG_SHARE = 0.7;
/** The widest a plate's figure may be, as a share of the page: a part's hero or a group the hero width; a figure of a block with few words (a half plate) half of it in the versions at the
 *  figure's own size or smaller, and the figure share in the larger ones, where the sheet has the room for it (Doppler p9, 16 Dec: a half figure left the blank under it). */
export const plateShare = (big: boolean, half: boolean, scale: number): number => (big ? HERO_W_SHARE : half && scale <= 1 ? HALF_W_SHARE : FIG_W_SHARE);

/** What a sheet is laid with (the magazine review, 13 Dec, rec 1: "compose each page, then pick the best of several"): its plates' figures at `scale` of the size the sheet gives them, and
 *  whether a plate that does not fit sets its block in the columns there (`spill`) or ends the sheet, for the next sheet to open with it. */
export interface Try extends Knobs {
  scale: number; spill: boolean;
  /** false: a figure keeps its size beside words that end above its foot (the room beside it takes the block's readings and chart), rather than be set to their depth */
  snug?: boolean;
  /** the figure brought to the largest size its sheet allows between `sizes`' steps (tryPlate), rather than the step under it */
  grow?: boolean;
  /** a chart that carries itself drawn as a strip (notes-charts.ts STRIP_W) is set across both columns under its words, rather than alone in a column (stripOf) */
  strip?: boolean;
  /** a block whose plate does not fit the room left runs on in the columns, its heading and words here, its figure heading the next sheet with the words after it beside it
   *  (text never waits for a figure, design lead, 15 Dec), rather than the sheet ending over the room */
  runOn?: boolean;
  /** false: no figure bleeds in this version (a figure kept inside the type area where a bled one leaves the sheet worse) */
  bleed?: boolean;
  /** a plate's title and key line stand in the words' column beside the figure, which rises to the plate's top (plateEls sideHead): a figure as tall as its block's whole height, not under its head */
  sideHead?: boolean;
  /** a plate's title and key line stand in the foot of a column that a waiting chart left short, the figure then a plate with no title (headUp) */
  headUp?: boolean;
  /** mm a page-wide picture (a hero or a group) gives up of its height, so that a heading headUp found a few mm too tall for the foot of a short column stands there (give) */
  give?: number;
  /** a plate's caption and keys stand across the plate's foot, not under its figure, so the words beside the figure that run shorter than figure and caption leave no blank (capAcross) */
  capAcross?: boolean;
  /** or its caption and keys stand in the words' column after the words, beside the figure (capBeside), where the words run shorter than the figure */
  capBeside?: boolean;
  /** a lab table that does not fit the foot of a column waits for the head of the next column like a figure, the words after it filling the foot (ascites p15: 47 mm blank under a
   *  heading while Table 5 and the paragraph after it stood in the next column) */
  tableWaits?: boolean;
  /** and a lab table behind a heading's key line waits overleaf from a sheet's last column too, the whole key line standing at the foot and the words after the table filling it (variceal bleed p2) */
  tableOverleaf?: boolean;
  /** a block's Sources line stands under its words, ahead of its question, where that evens the two columns above a page-wide plate (srcUp) */
  srcUp?: boolean;
  /** a page-wide algorithm waits for the next sheet's head when the columns above it cannot end level, the next block's words filling them (ten-years p12, tips-complete p10) */
  wideWaits?: boolean;
}
/** The versions of each sheet that are laid and judged, in order; the first that leaves the sheet near full is kept at once. */
export const TRIES: readonly Try[] = [
  { scale: 1, spill: true }, { scale: 0.86, spill: true }, { scale: 1, spill: false }, { scale: 1.16, spill: true },
  { scale: 0.74, spill: true }, { scale: 1.32, spill: true }, { scale: 0.86, spill: false },
  // (figures kept large where the sheet has the room: owner, 13 Dec, "I like big figures where there is enough space")
  { scale: 1.16, spill: true, snug: false }, { scale: 1, spill: true, snug: false },
  // (and grown between the steps to fill the sheet's foot, Day 2, 14 Dec)
  { scale: 1, spill: true, grow: true }, { scale: 1, spill: true, snug: false, grow: true },
  // (and at the larger scales too: their sizes step a tenth apart under the room, so the plate whose largest size just missed the sheet stood a step smaller, 10 to 25 mm of paper under it
  // (core 12 review, 17 Dec, kind C: circulation p2, the opening plate at 107 of the 122 mm the sheet had))
  { scale: 1.16, spill: true, grow: true }, { scale: 1.32, spill: true, grow: true }, { scale: 1.16, spill: true, snug: false, grow: true },
  // (a tracing across the page, under its words, where alone in a column it left paper beside it: a textbook's strip (Day 4, 14 Dec))
  { scale: 1, spill: true, strip: true }, { scale: 1, spill: false, strip: true },
  // (and the block that does not fit runs on in the columns, its figure overleaf (Try.runOn))
  { scale: 1, spill: true, runOn: true }, { scale: 0.86, spill: true, runOn: true },
  // (and the versions again with no figure bled, where a bled one leaves the sheet worse)
  { scale: 1, spill: true, bleed: false }, { scale: 0.86, spill: true, bleed: false }, { scale: 1.16, spill: true, bleed: false },
  // (and the title and key line beside the figure, which then rises to the block's top (Try.sideHead))
  { scale: 1, spill: true, sideHead: true, snug: false }, { scale: 1.16, spill: true, sideHead: true, snug: false }, { scale: 1.32, spill: true, sideHead: true },
  // (and a plate's title up in the short column beside a chart that waited, the paper there otherwise blank: where-resistance p3, hyperdynamic p2, 17 Dec)
  { scale: 1, spill: true, headUp: true }, { scale: 1.16, spill: true, headUp: true }, { scale: 1, spill: true, snug: false, headUp: true },
  // (and a plate's caption across its foot where the words beside its figure run shorter than figure and caption together: prehepatic p3 and p12, 17 Dec)
  { scale: 1, spill: true, capAcross: true }, { scale: 1.16, spill: true, capAcross: true },
  { scale: 1, spill: true, capBeside: true }, { scale: 1.16, spill: true, capBeside: true },
  // (and a lab table that waits for the next column's head like a figure, the words after it filling the foot: ascites p15)
  { scale: 1, spill: true, tableWaits: true }, { scale: 1.16, spill: true, tableWaits: true }, { scale: 0.86, spill: true, tableWaits: true },
  // (and from a sheet's last column, the table heading the next sheet: variceal bleed p2)
  { scale: 1, spill: true, tableWaits: true, tableOverleaf: true }, { scale: 1.16, spill: true, tableWaits: true, tableOverleaf: true },
  { scale: 1, spill: true, srcUp: true }, { scale: 1.16, spill: true, srcUp: true }, { scale: 1, spill: true, srcUp: true, grow: true },
  { scale: 1, spill: true, wideWaits: true }, { scale: 1.16, spill: true, wideWaits: true },
];
/** The versions of a sheet a talk still over the blank limit is laid in: TRIES and each knob of them at each scale not there (a laying that costs about twice the usual). */
export const WIDE_TRIES: readonly Try[] = ((): Try[] => {
  const flags: Partial<Try>[] = [{ headUp: true }, { capAcross: true }, { capBeside: true }, { sideHead: true }, { tableWaits: true }, { srcUp: true }, { wideWaits: true }, { runOn: true },
    { grow: true }, { strip: true }, { bleed: false }, { snug: false }, { headUp: true, grow: true }, { capBeside: true, grow: true }, { sideHead: true, grow: true }];
  const seen = new Set(TRIES.map((t) => JSON.stringify(t))), out: Try[] = [...TRIES];
  for (const f of flags) for (const scale of [1, 0.86, 1.16, 0.74, 1.32]) for (const spill of [true, false]) {
    const t: Try = { scale, spill, ...f };
    if (!seen.has(JSON.stringify(t))) { seen.add(JSON.stringify(t)); out.push(t); }
  }
  return out;
})();
/** The most a page-wide picture gives up, mm, for a heading to stand in the foot of a short column (Try.give): a line and a third of the background, a twentieth of a hero's height. */
export const GIVE_MM = 6;
/** How many units ahead a sheet looks for a chart a strip version could lay (Try.strip). */
export const STRIP_LOOK = 16;
/** How many units ahead a sheet looks for a question whose Sources line may move up (Try.srcUp). */
export const SRC_LOOK = 4;
/** A chart's own figure in a unit: the unit itself, or the one figure it holds. */
export const picOf = (u: Unit): HTMLElement | null => (u.story ? null : u.el.matches('figure.pic') ? u.el
  : u.el.children.length === 1 && (u.el.firstElementChild as HTMLElement).matches('figure.pic') ? u.el.firstElementChild as HTMLElement : null);
/** Whether a unit is a chart that carries a strip of itself (`data-strip`, notes-charts.ts). */
export const strippable = (u: Unit): boolean => {
  const f = picOf(u);
  return !!f && !f.classList.contains('wide') && !!f.querySelector?.('svg[data-strip]');
};
/** A copy of a chart unit with its picture swapped for the strip it carries, marked wide, so wideStep sets it across both columns at the strip's own width (the page's measure). */
export function stripOf(u: Unit, doc: Document): Unit | null {
  if (!strippable(u)) return null;
  const el = u.el.cloneNode(true) as HTMLElement, f = picOf({ ...u, el })!, svg = f.querySelector('svg[data-strip]')!, tmp = doc.createElement('div');
  tmp.innerHTML = svg.getAttribute('data-strip') ?? '';
  const wide = tmp.firstElementChild;
  if (!wide || wide.tagName.toLowerCase() !== 'svg') return null;
  svg.replaceWith(wide);
  f.classList.add('wide');
  f.style.setProperty('--wide', String(STRIP_W));
  return { ...u, el };
}
/** When the last sheet fills less than TAIL_FILL of its page, one of the last TAIL_CANDS sheets with a plate is laid again in the tighter versions of TAIL_TRIES (run). */
export const TAIL_FILL = 0.3, TAIL_CANDS = 2;
export const TAIL_TRIES: readonly Try[] = [{ scale: 0.86, spill: true }, { scale: 0.74, spill: true }, { scale: 0.62, spill: true }];
/** A sheet that leaves no more than this share of its page empty is kept without laying another version of it. */
export const GOOD_ENOUGH = 0.05;
/** Pairs of names within half a line of each other (namesCrowded), at which a figure grown by a caption beside the words costs CAP_CROWDED. */
export const CROWD_PAIRS = 2;
/** What that version costs: the crowded names sort out differently than at the size they were judged at (prehepatic Fig. 4 printed FHVP, HVPG and WHVP apart from their points). */
export const CAP_CROWDED = 0.05;
/** The least share of the measure a panel of a figure group is printed at (his ruling, 14 Dec: big, readable figures). A group that cannot have it where a sheet stands waits for the head of
 *  the next sheet, a band across it, while the words after it fill this one. */
export const PANEL_MIN_SHARE = 0.3;
/** The tallest a group of panels may stand, as a share of the page's height, to span the measure when its panels are tall. */
export const GROUP_TALL_SHARE = 0.84;
/** The widths, as shares of a column, a picture alone in its region is grown to, the largest first (centreLone). */
export const LONE_GROW: readonly number[] = [1.3, 1.2, 1.1];
/** A panel's width as a share of the measure, for a group of the width `figW` mm. */
export const panelShare = (s: Story, figW: number, w: number): number => (figW * (Number(s.fig.getAttribute('data-pw')) || 1)) / Math.max(1, w);

/** How a laid sheet is judged (lower is better): the share of its page left empty (columns short of their region, paper beside a figure its words did not reach, paper under its last
 *  row), and a little for each figure set smaller than the sheet would give it, a block set in the columns for want of room for its plate, a section's title left at a sheet's foot without its
 *  words, and a chart left to open the next sheet alone before a plate. */
export interface SheetMarks {
  empty: number; shrunk: number; spilled: number; stranded: boolean; lone: boolean;
  /** page 1's objectives did not fit under its first figure (his pick, 13 Dec: they follow Fig. 1 on page 1) */
  aimsOff?: boolean;
  /** the blank runs taller than HOLE_MM down a column (or under the sheet's last row) on a sheet that does not end the notes */
  holes?: number;
  /** the sheet holds nothing of what it was laid from (pagination moves on by one unit so nothing loops) */
  none?: boolean;
  /** mm a heading headUp tried to stand in a short column's foot overshot it by, when that is within GIVE_MM: the sheet is laid again with its page-wide pictures that much lower */
  /** a plate's figure set larger beside a caption in the words' column has names that crowd at that width (namesCrowded) */
  crowded?: boolean;
  give?: number;
  /** figures and charts that go overleaf, a page from their block's words or heading on this sheet */
  parted?: number;
  /** of those, the ones that head the next sheet, nothing of another block printed before them: a textbook's figure overleaf, at the top of the page turned to */
  overleaf?: number;
  /** the opening sheet holds no word of the talk's opening paragraph, so not its initial (L7) */
  leadless?: boolean;
  /** algorithms drawn for both columns (figure.pic.wide, data-wide) that stand in one column on this sheet, their words shrunk to about 5 pt (17 Dec review, kind H) */
  squeezed?: number;
}
/** The tallest blank a column may leave on a sheet that does not end the talk, mm: three lines of the background (owner, 13 Dec 2026 evening: "empty areas like lands of emptiness"). */
export const HOLE_MM = 3 * BAND_MM;
/** A blank down a column counts as one hole for each HOLE_SPAN_MM of its height: a column left 200 mm blank beside a full one counted as one hole, as a 17 mm foot does, so a version
 *  that left a whole column empty beat one whose next block's words filled it with two short feet (encephalopathy p9, 15 Dec: a question alone over 199 mm of paper). */
export const HOLE_SPAN_MM = 4 * HOLE_MM;
/** How far, mm, the column under a plate is set down so its first line stands on the words' baseline grid beside the figure: `gap` is from the last line beside the figure (its foot)
 *  to the plate's foot; the next line of the grid at or under the foot (design lead, 14 Dec: "the baseline grid carries straight through", no extra gap). */
export const gridShift = (gap: number, line: number = BAND_MM): number => {
  if (!(gap > 0)) return 0;
  const k = Math.ceil(gap / line - 1e-6);
  return Math.max(0, k * line - gap);
};
/** What a figure or chart printed a page from its section costs a sheet's version, as a share of a page left empty. */
export const PARTED = 0.3;
/** What one costs that heads the next sheet (SheetMarks.overleaf): less than the blank it saves when a section's heading and first lines fill the foot under a figure (Ascites 6, 14 Dec). */
export const OVERLEAF = 0.03;
export const sheetScore = (m: SheetMarks): number =>
  m.empty + 0.1 * m.shrunk + 0.03 * m.spilled + (m.stranded ? 0.15 : 0) + (m.lone ? 0.08 : 0) + (m.aimsOff ? 0.1 : 0) + 0.25 * (m.holes ?? 0) + PARTED * ((m.parted ?? 0) - (m.overleaf ?? 0))
  + OVERLEAF * (m.overleaf ?? 0) + (m.leadless ? LEADLESS : 0) + SQUEEZED * (m.squeezed ?? 0) + (m.crowded ? CAP_CROWDED : 0);
/** What a wide algorithm shrunk into one column costs a version: more than the blank a band across the sheet can leave (a flowchart's words never print under the notes' own caption size, owner's
 *  rule through the 17 Dec review, kind H: carvedilol 9, next-bleed 5, ascites 15 and 18 at 5 to 6 pt). */
export const SQUEEZED = 0.6;
/** What an opening page without the talk's opening words costs a version (L7, design lead 15 Dec: the drop cap missing on the opening page of five talks, endoscopy p1 with no opening
 *  paragraph): more than a figure set smaller, so the opening plate gives a few lines of room where any version can. */
export const LEADLESS = 0.5;
/** The lines of the opening paragraph page 1 keeps under the opening figure when none stand beside it (L7: a journal's opening page starts its words). */
export const LEAD_LINES = 3;

export const pxMm = (px: number): number => (px * 25.4) / 96;
export const elKids = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[];
// (an svg element's className is not a string: its class attribute is read instead)
export const hasCls = (e: Element, cls: string): boolean => (typeof e.className === 'string' ? e.className : (e.getAttribute('class') ?? '')).split(' ').includes(cls);

/** A region whose only content is one picture in one column, the other empty: set in the middle of the measure and grown to LONE_GROW of a column while the sheet holds it (decisions.md). */
export function centreLoneIn(sheet: HTMLElement, colW: number, over: () => boolean): void {
  const kids = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[];
  const only = (e: HTMLElement, f: HTMLElement): boolean => e === f || (kids(e).length === 1 && only(kids(e)[0]!, f));
  for (const r of kids(sheet).filter((k) => k.className.split(' ').includes('cols'))) {
    const cs = kids(r), full = cs.filter((c) => c.children.length);
    if (cs.length !== 2 || full.length !== 1 || full[0]!.children.length !== 1) continue;
    const holder = full[0]!.firstElementChild as HTMLElement, figsIn = (e: HTMLElement): HTMLElement[] => (e.tagName.toLowerCase() === 'figure' ? [e] : kids(e).flatMap(figsIn)), pics = figsIn(holder);
    const f = pics[0];
    if (pics.length !== 1 || !f || !f.className.split(' ').includes('pic') || f.className.split(' ').includes('wide') || !only(holder, f)) continue;
    const now = `${pxMm(readMetric(f, 'offsetWidth')).toFixed(1)}mm`;
    r.classList.add('lone');
    cs[0]!.append(holder);
    f.style.setProperty('width', now);
    for (const k of LONE_GROW) {
      if (colW * k <= parseFloat(now)) break;
      f.style.setProperty('width', `${(colW * k).toFixed(1)}mm`);
      if (!over()) break;
      f.style.setProperty('width', now);
    }
  }
}
/**
 * A figure set narrower than its column while the column was laid (fitHere, footFig, elastic, lone: each sets the width that fitted the room it had then) is grown back once its sheet is laid,
 * and again once every sheet is finished, to the widest width up to the column's (`colW`, mm) that keeps its column whole, the sheet no taller and its foot where it stands (owner, 16 Dec,
 * ten-years Letter p8 Fig. 17 at 55% of its column: "wtf empty. bigger figure"). What came after it in the column, or a later pass (notes-end.ts), may have left room it never got back.
 * Stepped down from the column's width, not halved: a figure's words and the lines after it break at its width, so a wider one can come out shorter. `grew` hears each figure grown.
 */
export function growNarrowIn(sheet: HTMLElement, colW: number, grew: (f: HTMLElement, was: string) => void = () => {}): void {
  const kids = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[];
  const num = (e: HTMLElement, k: 'scrollHeight' | 'clientHeight' | 'offsetTop'): number => readMetric(e, k);
  const over = (c: HTMLElement): boolean => num(c, 'scrollHeight') > num(c, 'clientHeight') + 0.5;
  const foot = kids(sheet).find((k) => hasCls(k, 'sheet-foot'));
  // (walked, not searched: the model's page has no selector search)
  const walk = (e: HTMLElement): HTMLElement[] => (e.tagName.toLowerCase() === 'figure' ? [e] : kids(e).flatMap(walk));
  const walkRound = (e: HTMLElement): HTMLElement[] => (e.tagName.toLowerCase() === 'svg' ? (e.getAttribute('data-round') ? [e] : []) : kids(e).flatMap(walkRound));
  for (const r of kids(sheet).filter((k) => hasCls(k, 'cols'))) {
    for (const c of kids(r)) {
      for (const f of kids(c).flatMap(walk).filter((x) => parseFloat(x.style.getPropertyValue('width')) < colW - 0.5)) {
        const was = f.style.getPropertyValue('width'), w0 = parseFloat(was), sh0 = num(sheet, 'scrollHeight'), ft0 = foot ? num(foot, 'offsetTop') : 0;
        const fits = (x: number): boolean => {
          f.style.setProperty('width', `${x.toFixed(1)}mm`);
          return !over(c) && num(sheet, 'scrollHeight') <= sh0 + 0.5 && (!foot || !Number.isFinite(ft0) || num(foot, 'offsetTop') <= ft0 + 0.5);
        };
        let lo = w0;
        for (let x = colW; x > w0 + 0.5; x -= GROW_MM) if (fits(x)) { lo = x; break; }
        f.style.setProperty('width', lo > w0 + 0.5 ? `${lo.toFixed(1)}mm` : was);
        if (lo > w0 + 0.5) grew(f, was);
      }
      // (a picture that fills only the middle of its box, a roundel: set wider inside its figure, centred, the caption kept at the figure's width, up to ROUND_CAP of it)
      for (const svg of kids(c).flatMap(walkRound)) {
        const was = svg.style.getPropertyValue('width'), s0 = parseFloat(was) / 100, sh0 = num(sheet, 'scrollHeight'), ft0 = foot ? num(foot, 'offsetTop') : 0;
        let hit = s0;
        for (let x = ROUND_CAP; x > s0 + 0.01; x -= ROUND_STEP) {
          svg.style.setProperty('width', `${(x * 100).toFixed(1)}%`);
          if (!over(c) && num(sheet, 'scrollHeight') <= sh0 + 0.5 && (!foot || !Number.isFinite(ft0) || num(foot, 'offsetTop') <= ft0 + 0.5)) { hit = x; break; }
        }
        svg.style.setProperty('width', hit > s0 + 0.01 ? `${(hit * 100).toFixed(1)}%` : was);
        if (hit > s0 + 0.01) grew(svg, was);
      }
    }
  }
}

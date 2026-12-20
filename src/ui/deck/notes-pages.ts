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
const ROUND_STEP = 0.02;
/** A figure set to its words' depth (tryPlate): measured again at most this many times, and changed only when that saves this much height, mm (about a line and a half). */
const SNUG_TRIES = 3, SNUG_MM = 6;

/** A plate that cannot fit the room left on a sheet sets its block in the columns there while more than this share of the sheet's column area is free
 *  (rec 1c; a fifth after the outside reviews, 13 Dec; under a tenth since "still some wasted space", owner 13 Dec evening). */
export const FREE_SHARE = 0.08;
/** Lines of a heading's key line kept under it at a column's foot, and lines that go on, when the key line breaks (leadBreak); three here, as two lines left Ten years and Ascites 26 mm blank more. */
const LEAD_HERE_LINES = 3, LEAD_NEXT_LINES = 2;
/** The fewest lines of a key line that may stand under its heading at a column's foot where the talk is laid again for blank pages (LayRule.leadHere). */
const LEAD_HERE_MIN = 2;
/** The share of a sheet's columns that must stand free for a block whose plate does not fit there to run on in them, its figure heading the next sheet. */
export const RUN_ON_SHARE = 0.05;
/** The widow, head and three-line limits of a break: one rule with the plate's (notes-wrap.ts breakToFit). */
export { HEAD_CHARS, LINES_CHARS, WIDOW_CHARS } from './notes-wrap.ts';
const wordBits = (s: string): string[] => s.split(/(?<![<>≤≥=±≈~]) /);

/** One piece of the notes: the element to place, and the section it came from (its fragment carries that section's classes, so it is styled as before). A block with a wrap figure (notes-wrap.ts)
 *  is a story: its plate goes across the sheet and the rest of it fills the columns under it; `fallback` is the pieces it is made of, for the one case no sheet can take its plate.
 *  `goesOn` marks the rest of a unit broken between columns, so the two halves can be joined again when the columns are balanced. */
interface Unit {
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
function tailed(us: readonly Unit[]): Unit[] {
  const out: Unit[] = [];
  for (const u of us) {
    const prev = out.at(-1);
    if (u.el.matches('p.src') && prev && !prev.tail && !prev.story && prev.from === u.from) out[out.length - 1] = { ...prev, tail: u.el, last: u.last };
    else out.push(u);
  }
  return out;
}
/** A Sources line kept with a piece that is laid some other way (a group's picture set as a plate): it goes on as a unit after it. */
const tailOf = (u: Unit): Unit[] => (u.tail ? [{ el: u.tail, from: u.from, first: false, last: u.last }] : []);

/** Marks each block with the part of the talk it is in (`data-part`, for the running head: the kicker over its title, which handout.ts prints only where the part changes, carried on)
 *  and the last background of the talk `data-fin` (finMark: the end mark). A copy of a block or of its background shell carries the marks. */
function marks(full: HTMLElement): void {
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
function unitsOf(full: HTMLElement): { band: HTMLElement | null; units: Unit[]; colophon: HTMLElement | null } {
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
const headPiece = (k: HTMLElement): boolean => k.tagName.toLowerCase() === 'h2' || k.matches('p.kick') || k.matches('div.line-say');

/** A unit that is an algorithm too wide for a column (handout.ts `figure.pic.wide`): it is laid across both columns at its natural size, in a band of its own (wideStep). */
const wideOf = (u: Unit): HTMLElement | null => {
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
const panoramaOf = (u: Unit): HTMLElement | null => {
  if (u.story || u.later) return null;
  const is = (e: HTMLElement | undefined): boolean => !!e && e.matches('figure.fig') && !e.classList.contains('group') && isWideFig(e);
  if (is(u.el)) return u.el;
  const ks = [...u.el.children] as HTMLElement[], last = ks.at(-1);
  return last && is(last) && ks.slice(0, -1).every(headPiece) ? last : null;
};

/** What a plate took beside its figure from the units after its block (besideMore): the stream that goes on after it in their place (the rest of a paragraph broken there, the figures
 *  and charts that waited for the words laid beside it, then what was not reached), or null when it took nothing. */
type Took = { next: Unit[]; all?: boolean } | null;
/** The most figures or charts the words beside a plate run past (besideMore). */
export const BESIDE_SKIP = 3;

/** What is left of a story once its plate is laid, as units of the columns: fragments of the block (so they carry its classes and close with its rule), a slide's many pictures one by one. */
function restUnits(s: Story, els: HTMLElement[]): Unit[] {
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
function joined(us: readonly Unit[]): Unit[] {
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
const STRIP_LOOK = 16;
/** How many units ahead a sheet looks for a question whose Sources line may move up (Try.srcUp). */
const SRC_LOOK = 4;
/** A chart's own figure in a unit: the unit itself, or the one figure it holds. */
const picOf = (u: Unit): HTMLElement | null => (u.story ? null : u.el.matches('figure.pic') ? u.el
  : u.el.children.length === 1 && (u.el.firstElementChild as HTMLElement).matches('figure.pic') ? u.el.firstElementChild as HTMLElement : null);
/** Whether a unit is a chart that carries a strip of itself (`data-strip`, notes-charts.ts). */
const strippable = (u: Unit): boolean => {
  const f = picOf(u);
  return !!f && !f.classList.contains('wide') && !!f.querySelector?.('svg[data-strip]');
};
/** A copy of a chart unit with its picture swapped for the strip it carries, marked wide, so wideStep sets it across both columns at the strip's own width (the page's measure). */
function stripOf(u: Unit, doc: Document): Unit | null {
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
const panelShare = (s: Story, figW: number, w: number): number => (figW * (Number(s.fig.getAttribute('data-pw')) || 1)) / Math.max(1, w);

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

/** The sheets of the notes in the tab, laid one at a time. A sheet holds one or more regions of columns, one under the other: a story's plate closes the region above it (its columns balanced,
 *  so they end level, as a journal's do above a figure) and opens a new one under it. A unit goes into its section's fragment when the column's last fragment is that section's (so a block stays
 *  one block in a column); a fragment that continues a section drops its top space, one the section goes on from drops its rule. A column runs over when its content is taller than the column.
 *  Each sheet is laid in several versions (TRIES) from where the sheet before it ended, and the version that leaves the least of its page empty is kept: a page is composed, not poured. */
function composer(doc: Document, host: HTMLElement, band: HTMLElement | null, n: number, o: SheetsOf, aims: HTMLElement | null, colophon: HTMLElement | null = null,
  toc: HTMLElement | null = null) {
  let col!: HTMLElement, sheet!: HTMLElement, region!: HTMLElement, foot!: HTMLElement;
  // (the units laid in this region, in order: a balanced region is laid again from them; the charts waiting for the head of the next column)
  let placed: Unit[] = [], held: Unit[] = [];
  // (whether the unit being laid is followed by its own block's words: its heading may then stand without its figure, the words after it, the figure waiting for the next column (item 14))
  let wordsNext = false;
  /** how many units have been put so far (a waiting picture is tried again under the words only after more were laid: underAgain) */
  let puts = 0;
  /** the unit after the one being laid, where the caller knows it (a heading looks at the words it heads: roomFor) */
  let after1: Unit | null = null;
  // (the sheets kept so far, the plates on them (they alternate sides), and the version being laid now: its plates, the figures set smaller, the blocks spilled into the columns)
  let giveWant = 0, crowdedBeside = false;
  let kept = 0, plates = 0, laidPlates = 0, shrunk = 0, spilled = 0, aimsOut = !aims && !toc, aimsOff = false, frontKept = false;
  const classed = (e: Element, cls: string): boolean => e.className.split(' ').includes(cls);
  const kidsOf = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[];
  const bandsOf = (sh: HTMLElement): HTMLElement[] => kidsOf(sh).filter((c) => classed(c, 'band'));
  const regionsOf = (sh: HTMLElement): HTMLElement[] => kidsOf(sh).filter((c) => classed(c, 'cols'));
  const colsIn = (r: HTMLElement): HTMLElement[] => kidsOf(r);
  const regionEmpty = (): boolean => colsIn(region).every((c) => !c.children.length);
  // (a sheet that holds nothing yet: its first region empty, no plate on it)
  const fresh = (): boolean => regionEmpty() && regionsOf(sheet).length === 1 && !bandsOf(sheet).some((b) => classed(b, 'plate-band') || classed(b, 'wide-band'));
  const line = (cls: string, tag: string, left: string, right = ''): HTMLElement => {
    const e = doc.createElement(tag), a = doc.createElement('span'), b = doc.createElement('span');
    e.className = cls; a.textContent = left; b.className = cls === 'sheet-foot' ? 'n' : 'part'; b.textContent = right; e.append(a, b);
    return e;
  };
  const fromOf = new WeakMap<HTMLElement, HTMLElement>();   // (a fragment, and the section it is a piece of)
  const newRegion = (): void => {
    region = doc.createElement('div');
    region.className = 'cols';
    // (a column's width, for the caption of a figure set narrower than its column: handout.ts)
    region.style.setProperty('--colw', `${(n > 1 ? colOf(roomOf(o.box).w) : roomOf(o.box).w).toFixed(2)}mm`);
    for (let i = 0; i < n; i++) { const c = doc.createElement('div'); c.className = 'col'; region.append(c); }
    sheet.insertBefore(region, tail());
    col = region.firstElementChild as HTMLElement;
    placed = [];
  };
  /** Where what is laid next on the sheet goes: before a figure set at the sheet's foot (tryPlate `atFoot`), else before the foot line. */
  const tail = (): HTMLElement => kidsOf(sheet).find((k) => classed(k, 'at-foot')) ?? foot;
  /** The part of the talk a unit belongs to (marks: each block's section `data-part`): the running head names the part a sheet opens in. */
  const partOf = (u: Unit | undefined): string => (u?.story?.sec ?? u?.from)?.getAttribute('data-part') ?? '';
  /** The colophon as the foot sets it (a line of its own over the copyright line), made once. */
  const colo = colophon ? doc.createElement('span') : null;
  if (colo) { colo.className = 'colophon'; colo.textContent = (colophon!.textContent ?? '').replace(/\s+/g, ' ').trim(); }
  /** What is left is the questions after the talk alone: the sheet that takes them may be the last, so its foot keeps room for the colophon from the start. */
  const endOnly = (q: readonly Unit[]): boolean => q.every((u) => !u.story && !!u.from?.classList.contains('check'));
  /** Whether a sheet runs over: a column, or the sheet itself (a region laid at a fixed height that a longer foot pushes down). */
  const sheetOver = (): boolean => regionsOf(sheet).some((r) => colsIn(r).some(overCol)) || readMetric(sheet, 'scrollHeight') > readMetric(sheet, 'clientHeight') + 0.5;
  const newSheet = (first: Unit | undefined, close = false): void => {
    sheet = doc.createElement('div');
    sheet.className = 'sheet';
    // (the running head, from page 2: "Lecture notes · the talk's title" at the left, the part of the talk the sheet opens in at the right, so a reader knows where they are;
    // page 1 opens with the title)
    // (a talk whose first part is named as the talk is would print its title twice across the head: the right is then left empty. The left is the same on every sheet: it read
    // "Lecture notes" alone on the sheets of such a part and "Lecture notes · the title" after them (The portal circulation pp. 2 to 4, review item 20, 14 Dec))
    if (kept > 0 && o.head) {
      const part = partOf(first), same = part.trim().toLowerCase() === o.head.trim().toLowerCase();
      sheet.append(line('sheet-head', 'div', o.label ? `${o.label} · ${o.head}` : o.head, same ? '' : part));
    }
    if (band && kept === 0) { const b = doc.createElement('div'); b.className = 'band'; b.append(band); sheet.append(b); }
    // (the copyright line and the page number close every sheet, so they are on every printed page; the number is filled in once the sheets are counted)
    foot = line('sheet-foot', 'p', o.foot ?? CREDIT);
    // (the notes' colophon over the copyright line of the sheet they end on: close)
    if (close && colo) foot.insertBefore(colo, foot.firstElementChild);
    sheet.append(foot);
    host.append(sheet);
    newRegion();
  };
  // (the one place a laid node is taken off again: a block tried and not fitting, a plate that leaves the columns no room, a region laid again, a version of a sheet not kept; the sheets are laid
  // off screen)
  const drop = (e: HTMLElement): void => e.remove();
  const mm = (px: number): number => (px * 25.4) / 96;
  const hOf = (e: HTMLElement): number => mm(readMetric(e, 'offsetHeight'));
  /** An element's top from the page's, px, through its offset parents (NaN where a box has no place, as in a document that lays nothing out). */
  const pageTop = (e: HTMLElement): number => {
    let t = 0;
    for (let at: Element | null = e, n = 0; at && n < 40; n++) { const p = readPlace(at as HTMLElement); t += p.top; at = p.parent; }
    return t;
  };
  /** The current region's room, mm (what the bands and regions above leave of the sheet, or the height it was set to). */
  const room = (): number => mm(readMetric(region, 'clientHeight'));
  /** What a column holds, mm (never its box: a column's scrollHeight is the region's height whenever it holds less). */
  const held1 = (c: HTMLElement): number => kidsOf(c).reduce((a, k) => a + hOf(k), 0);
  /** The share of the sheet's column area still free from where the columns have reached: what is left of the current column and every column after it. */
  const freeShare = (): number => {
    const r = room(), cs = colsIn(region), at = cs.indexOf(col);
    return (Math.max(0, r - held1(col)) + r * (cs.length - 1 - at)) / (cs.length * roomOf(o.box).h);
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
  /** A unit's own figure (a block's top that is its figure alone), which a column may set smaller (shrink); laid again, it starts at its column's width. */
  /** Whether an element is or holds a figure or a chart (two levels down: a block's top, a column's fragment). */
  const carriesFig = (e: HTMLElement, depth = 2): boolean =>
    ['figure', 'svg'].includes(e.tagName.toLowerCase()) || classed(e, 'pic-last') || (depth > 0 && kidsOf(e).some((k) => carriesFig(k, depth - 1)));
  // (the top's figure under its heading too: a heading keeps what it heads in its unit (018fe2922), and a figure reached only when it stood alone was never set smaller under its title)
  const ownFig = (u: Unit): HTMLElement | null => (u.el.matches('div.top') ? kidsOf(u.el).find((k) => k.matches('figure.fig')) ?? null : null);

  const put = (u: Unit): void => {
    puts++;
    const h = holder(u);
    ownFig(u)?.style.removeProperty('width');
    h.append(u.el, ...(u.tail ? [u.tail] : []));
    if (u.from) h.classList.toggle('open', !u.last);
    placed.push(u);
  };
  const undo = (u: Unit): void => {
    const h = u.el.parentElement;
    drop(u.el);
    if (u.tail) drop(u.tail);
    placed = placed.filter((x) => x !== u);
    if (h && h !== col && !h.children.length) drop(h);
    else if (h && h !== col && u.from) h.classList.add('open');
  };
  /** Whether `e` stands in `box` (its parents up to it). */
  const within = (e: HTMLElement, box: HTMLElement): boolean => { for (let x: HTMLElement | null = e; x; x = x.parentElement) if (x === box) return true; return false; };
  const over = (): boolean => overCol(col);
  const empty = (): boolean => !col.children.length;
  // (a column under a band, or under another region, is short)
  const whole = (): boolean => !bandsOf(sheet).length && regionsOf(sheet).length === 1;
  /** The version being laid, read only when a lab table asks whether it waits (so a sheet with no lab table never reads tableWaits, notes-knobs.ts). */
  let tableT: Try | null = null;
  /** A lab table alone in its block's piece: a screen holding one `table.labs` (the Tests card's results, printed with its caption). */
  const labTable = (e: HTMLElement): boolean => e.matches('div.screen') && e.children.length === 1 && e.firstElementChild!.matches('table.labs');
  /** A chart (or a figure set in a column) that may wait for the head of the next column while the words after it fill this one, as a journal places a figure. */
  const floats = (u: Unit): boolean => {
    if (!u.from || u.story) return false;
    if (u.el.matches('figure.pic') || u.el.matches('div.pic-last')) return true;
    if (!u.el.matches('div.top') || u.el.children.length !== 1) return false;
    const only = u.el.firstElementChild as HTMLElement;
    return only.matches('figure.fig') || only.matches('figure.pic') || (labTable(only) && !!tableT?.tableWaits && (!!col.nextElementSibling || !!tableT.tableOverleaf));
  };
  /** A paragraph of background breaks between sentences, as a journal column breaks it: the longest run of its sentences that fits stays (put), the rest is returned, or null when no head fits.
   *  A unit taller than a whole column on its own (`alone`), or a block's top that runs over a column which holds something, breaks between its parts instead: its title and key line here, its
   *  picture heading the next column. A question never breaks from its answer, nor a chart or a figure from its caption. */
  /** A block's top that is its heading alone (its small line, title and key line). */
  const headOnly = (u: Unit): boolean => u.el.matches('div.top') && u.el.children.length > 0 && kidsOf(u.el).every(headish);
  /** Whether the words `w` that a heading heads can start under it in this column: whole, or broken (split) with its least piece here. Nothing is left laid. */
  const roomFor = (w: Unit | null): boolean => {
    if (!w || !texty(w)) return true;
    // (a case is one piece, never broken: a heading and its key line stand at the column's foot with it heading the next column (owner, 15 Dec: "lots of wasted space"; Outflow 4 and 5, the whole
    // block moved on and the foot stood 17 and 22% blank). Measured on the real pages, blank over 16 mm summed over each paper's pages but the last: Letter 1071 to 1046, iPhone sheet 902 to 900)
    if (w.el.matches('div.top') && kidsOf(w.el).every((k) => k.matches('div.screen'))) return true;
    put(w);
    const fits = !over();
    undo(w);
    if (fits) return true;
    const n = placed.length, rest = split(w);
    if (rest && placed.length > n) undo(placed.at(-1)!);
    return !!rest;
  };
  /** A unit of words a heading may stand over while its figure waits for the next column: a paragraph of the background, a question, or what is on screen alone. */
  const texty = (u: Unit): boolean => u.el.matches('div.say') || u.el.matches('div.ask')
    || (u.el.matches('div.top') && u.el.children.length > 0 && kidsOf(u.el).every((k) => k.matches('div.screen')));
  /** A block top's heading parts: its small line, its title and its key line. */
  const headish = (k: HTMLElement): boolean => k.tagName.toLowerCase() === 'h2' || k.matches('p.kick') || k.matches('div.line-say');
  /** The boxes from a top that holds only what is on screen down to its case's one paragraph (the screen, then the paragraph), or null when it is not that: a case alone. */
  const caseVia = (e: HTMLElement): HTMLElement[] | null => {
    if (!e.matches('div.top') || e.children.length !== 1) return null;
    const sc = e.firstElementChild as HTMLElement;
    if (!sc.matches('div.screen') || sc.children.length !== 1) return null;
    const c = sc.firstElementChild as HTMLElement;
    return c.tagName.toLowerCase() === 'p' && !c.children.length ? [sc, c] : null;
  };
  /** A heading top whose key line is too long for the room left breaks inside the key line, between words: LEAD_HERE_LINES stay under the heading and LEAD_NEXT_LINES or more go on, so a heading
   *  need not leave a column's foot blank when only its whole head (small line, title, key line) does not fit (TIPS 3, HVPG 2: 40 to 50 mm blank at the column's foot, 17 Dec). */
  const leadBreak = (u: Unit, kids: HTMLElement[], at: number): Unit | null => {
    if (typeof getComputedStyle !== 'function') return null;
    const hereMin = o.rule?.leadHere ?? LEAD_HERE_LINES;
    const say = kids[at], paras = say ? kidsOf(say) : [], p = paras.length === 1 ? paras[0]! : null;
    if (!say || !paras.length || !kids.slice(0, at).some((k) => k.tagName.toLowerCase() === 'h2') || !kids.slice(0, at).every(headish)) return null;
    // (a key line of several paragraphs breaks between them, the first hereMin lines or more stay: the rest is a key line of its own at the head of the next column)
    if (paras.length > 1) {
      if (paras.some((x) => x.tagName.toLowerCase() !== 'p')) return null;
      for (let j = paras.length - 1; j >= 1; j--) {
        const el = u.el.cloneNode(false) as HTMLElement, line = say.cloneNode(false) as HTMLElement;
        line.append(...paras.slice(0, j).map((x) => x.cloneNode(true) as HTMLElement));
        el.append(...kids.slice(0, at).map((x) => x.cloneNode(true) as HTMLElement), line);
        if (classed(u.el, 'cont')) el.classList.add('cont');
        const head: Unit = { ...u, el, last: false, tail: undefined };
        put(head);
        const lh = parseFloat(readStyle(line).lineHeight);
        if (over() || !(lh > 0) || readMetric(line, 'offsetHeight') / lh < hereMin - 0.5) { undo(head); continue; }
        const el2 = u.el.cloneNode(false) as HTMLElement, line2 = say.cloneNode(false) as HTMLElement;
        line2.classList.add('cont', 'paras');
        line2.append(...paras.slice(j).map((x) => x.cloneNode(true) as HTMLElement));
        el2.append(line2, ...kids.slice(at + 1).map((x) => x.cloneNode(true) as HTMLElement));
        el2.classList.add('cont');
        return { ...u, el: el2, first: false, goesOn: true };
      }
      return null;
    }
    if (!p || p.tagName.toLowerCase() !== 'p') return null;
    const text = p.textContent ?? '', cuts: number[] = [];
    for (let i = 0; i < text.length; i++) if (text[i] === ' ') cuts.push(i + 1);
    const cont = classed(u.el, 'cont');
    const piece = (k: number): Unit => {
      const el = u.el.cloneNode(false) as HTMLElement, line = say.cloneNode(false) as HTMLElement;
      line.append(textSlice(p, 0, k));
      el.append(...kids.slice(0, at).map((x) => x.cloneNode(true) as HTMLElement), line);
      if (cont) el.classList.add('cont');
      return { ...u, el, last: false, tail: undefined };
    };
    const linesOf = (x: Unit): number => {
      const q = kidsOf(kidsOf(x.el).at(-1)!)[0]!, lh = parseFloat(readStyle(q).lineHeight);
      return lh > 0 ? Math.round(readMetric(q, 'offsetHeight') / lh) : 0;
    };
    // (the whole key line stands here when it fits with three lines or more and only a lab table follows it, the table waiting overleaf: no cut inside the key line)
    if (tableT?.tableOverleaf && kids.length === at + 2 && labTable(kids[at + 1]!)) {
      const whole = piece(text.length);
      put(whole);
      if (!over() && linesOf(whole) >= hereMin) {
        const el = u.el.cloneNode(false) as HTMLElement;
        el.append(...kids.slice(at + 1).map((x) => x.cloneNode(true) as HTMLElement));
        el.classList.add('cont');
        return { ...u, el, first: false, goesOn: true };
      }
      undo(whole);
    }
    let a = -1, b = cuts.length - 1;
    while (a < b) {
      const m = Math.ceil((a + b) / 2), head = piece(cuts[m]!);
      put(head);
      const o1 = over();
      undo(head);
      if (o1) b = m - 1; else a = m;
    }
    if (a < 0) return null;
    let k = cuts[a]!, head = piece(k);
    put(head);
    let here = linesOf(head);
    undo(head);
    // (the tail keeps at least two lines: its length against the average line of the head)
    const avg = k / Math.max(1, here);
    while (a > 0 && text.length - k < LEAD_NEXT_LINES * avg * 0.8) { k = cuts[--a]!; }
    head = piece(k);
    put(head);
    here = linesOf(head);
    if (over() || here < hereMin || text.length - k < LEAD_NEXT_LINES * avg * 0.8) { undo(head); return null; }
    const el = u.el.cloneNode(false) as HTMLElement, line = say.cloneNode(false) as HTMLElement;
    line.classList.add('cont');
    line.append(textSlice(p, k, text.length));
    el.append(line, ...kids.slice(at + 1).map((x) => x.cloneNode(true) as HTMLElement));
    el.classList.add('cont');
    return { ...u, el, first: false, goesOn: true };
  };
  /** A question kept whole with at least two lines of its answer (HEAD_CHARS), the rest going on at the next column's head (owner, 17 Dec). */
  const splitAnswer = (u: Unit): Unit | null => {
    const isAsk = u.el.matches('div.ask'), wrap = !isAsk && u.el.matches('div.qhead');
    const ol = !isAsk ? (wrap ? kidsOf(u.el).at(-1) : u.el) : null;
    const li = ol && ol.tagName.toLowerCase() === 'ol' ? kidsOf(ol)[0] : undefined;
    const box = isAsk ? u.el : li, isCont = isAsk ? u.el.matches('div.ask.cont') : !!li?.matches('li.cont');
    if (!box) return null;
    const kids = kidsOf(box), at = kids.findIndex((k) => k.matches('p.a'));
    if (at < 0 || (!isCont && (at < 1 || !kids.slice(0, at).some((k) => k.matches('p.q'))))) return null;
    const para = kids[at]!, words = wordBits(para.textContent ?? ''), said = (a: number, b: number): string => words.slice(a, b).join(' ');
    const dup = <T extends HTMLElement>(e: T): T => e.cloneNode(false) as T, copy = (e: HTMLElement): HTMLElement => e.cloneNode(true) as HTMLElement;
    const head = (k: number): Unit => {
      const box1 = dup(box), a1 = dup(para);
      a1.textContent = said(0, k);
      box1.append(...kids.slice(0, at).map(copy), a1);
      if (isAsk) return { ...u, el: box1, last: false, tail: undefined };
      const ol1 = dup(ol!); ol1.append(box1);
      const el = wrap ? dup(u.el) : ol1;
      if (wrap) el.append(...kidsOf(u.el).slice(0, -1).map(copy), ol1);
      return { ...u, el, last: false, tail: undefined };
    };
    const rest = (k: number): Unit => {
      const box2 = dup(box), a2 = dup(para);
      a2.textContent = said(k, words.length);
      box2.classList.add('cont');
      box2.append(a2, ...kids.slice(at + 1).map(copy));
      if (isAsk) return { ...u, el: box2, first: false, goesOn: true };
      box2.removeAttribute('data-n');
      const ol2 = dup(ol!); ol2.append(box2);
      return { ...u, el: ol2, first: false, goesOn: true };
    };
    let lo = 1, hi = words.length - 1;
    while (lo <= hi && said(0, lo).length < HEAD_CHARS) lo++;
    while (hi >= lo && said(hi, words.length).length < HEAD_CHARS) hi--;
    if (lo > hi) return null;
    const fits = (k: number): boolean => { const h = head(k); put(h); const o1 = over(); undo(h); return !o1; };
    if (!fits(lo)) return null;
    while (lo < hi) { const k = Math.ceil((lo + hi) / 2); if (fits(k)) lo = k; else hi = k - 1; }
    put(head(lo));
    return rest(lo);
  };
  const split = (u: Unit, alone = false): Unit | null => {
    const answered = u.el.matches('div.qhead') || u.el.matches('ol') || u.el.matches('div.ask') ? splitAnswer(u) : null;
    if (answered) return answered;
    // (a review's question never parts from its answer nor its heading from its first question; only a whole-column first question breaks to the next column)
    if (u.el.matches('div.qhead') && !(alone && whole())) return null;
    if (u.el.matches('div.qhead')) {
      const kids = kidsOf(u.el), ol = kids.at(-1), li = ol ? kidsOf(ol)[0] : undefined;
      const ans = li ? kidsOf(li).filter((k) => k.matches('p.a')) : [];
      if (!ol || !li || !ans.length || ans.length === kidsOf(li).length) return null;
      const shell = <T extends HTMLElement>(e: T): T => e.cloneNode(false) as T;
      const head = shell(u.el), ol1 = shell(ol), li1 = shell(li);
      li1.append(...kidsOf(li).filter((k) => !ans.includes(k)).map((k) => k.cloneNode(true) as HTMLElement));
      ol1.append(li1);
      head.append(...kids.slice(0, -1).map((k) => k.cloneNode(true) as HTMLElement), ol1);
      const ol2 = shell(ol), li2 = shell(li);
      li2.classList.add('cont');
      li2.removeAttribute('data-n');
      li2.append(...ans.map((k) => k.cloneNode(true) as HTMLElement));
      ol2.append(li2);
      const first: Unit = { ...u, el: head, last: false, tail: undefined };
      put(first);
      if (!over()) return { ...u, el: ol2, first: false, goesOn: true };
      undo(first);
      return null;
    }
    const top = !alone && u.el.matches('div.top');
    // (nor the running order or the objectives from their label)
    const whole1 = ['div.ask', 'figure.pic', 'figure.fig', 'div.pic-last', 'nav.rail', 'div.aims'].some((q) => u.el.matches(q));
    if ((alone || top) && !u.breaks && u.el.children.length > 1 && !whole1) {
      const kids = kidsOf(u.el);
      const part = (from: number, to: number, cont: boolean): Unit => {
        const el = u.el.cloneNode(false) as HTMLElement;
        el.append(...kids.slice(from, to).map((k) => k.cloneNode(true) as HTMLElement));
        if (cont) el.classList.add('cont');
        return { ...u, el, first: u.first && !cont, last: cont ? u.last : false, goesOn: cont || u.goesOn, tail: to === kids.length ? u.tail : undefined };
      };
      // (the head keeps at least the title, so a title never stands alone at a column's foot)
      const least = Math.max(1, kids.findIndex((k) => k.tagName.toLowerCase() === 'h2') + (top ? 2 : 1));
      // (nor a title, its small line or its key line at a column's foot without what they head: the head reaches past the key line to the figure, readings or chart, or it does not break
      // here (Day 2, 14 Dec: the title in one column, the key line alone in the next, the figure overleaf))
      const say1 = kids.findIndex((k) => k.matches('div.line-say'));
      // (but a head that keeps its key line, opening a column with the next column of the region beside it, may let its case go on at that column's head: what it heads
      // is beside it on the same paper, not overleaf (stiffness p7, 17 Dec: block 8's title, key line and case stood in one column over a wide chart, the other column 78 mm blank))
      const beside = alone && !!col.nextElementSibling && empty();
      const bare = (k: number): boolean => {
        const hs = kids.slice(0, k);
        if (beside && hs.some((x) => x.matches('div.line-say')) && hs.some((x) => x.tagName.toLowerCase() === 'h2')
          && kids.slice(k).every((x) => x.matches('div.screen') && !!x.querySelector('p.case'))) return false;
        return hs.some(headish) && (hs.every(headish) || (say1 >= 0 && k <= say1 && hs.some((x) => x.tagName.toLowerCase() === 'h2')));
      };
      // (a heading whose figure or chart is all that follows it in its top, with its block's words next in line, may stand without it: the words go on under the heading and the picture
      // waits for the next column's head (flow), so the column is not left blank under a heading that moved on with its figure (HVPG 6, a column 60% empty, review item 14, 14 Dec))
      const floatAfter = (k: number): boolean => wordsNext && k === kids.length - 1 && kids.slice(0, k).every(headish)
        && (kids[k]!.matches('figure.fig') || kids[k]!.matches('figure.pic'));
      for (let k = kids.length - 1; k >= least; k--) {
        if (bare(k) && !floatAfter(k)) continue;
        const head = part(0, k, u.el.classList.contains('cont'));
        put(head);
        // (a heading that stays while its figure goes on keeps three lines of its own words under it, or goes on too)
        if (!over() && (!bare(k) || roomFor(after1))) return part(k, kids.length, true);
        undo(head);
      }
      return top ? leadBreak(u, kids, say1) : null;
    }
    // (a paragraph of the background, or the case on screen: a patient's story is words and breaks between sentences as the background does, so a heading need not leave the
    // column's foot blank over a case that is longer than the room left (15 Dec, the text never waits: a third of the short columns on the 8 talks stood over a case))
    const via = u.breaks ? [] : caseVia(u.el), p = u.breaks ? u.el.firstElementChild : via ? via.at(-1)! : null, text = p?.textContent ?? '';
    if (!p) return null;
    const said = sentencesOf(text);
    const piece = (words: string, cont: boolean, on: boolean, end = on): Unit => {
      const el = u.el.cloneNode(false) as HTMLElement, q = p.cloneNode(false) as HTMLElement;
      q.textContent = words;
      // (the case's own boxes between the unit and its paragraph, each a shell, marked as going on where the piece does)
      let at = el;
      for (const box of (via ?? []).slice(0, -1)) { const c = box.cloneNode(false) as HTMLElement; if (cont) c.classList.add('cont'); at.append(c); at = c; }
      at.append(q);
      if (cont) el.classList.add('cont');
      // (the grid's set-down belongs to the piece under the plate, not to one that goes on in the next column)
      if (on) el.style.removeProperty('margin-top');
      return { ...u, el, first: u.first && !cont, last: cont ? u.last : false, goesOn: on ? true : u.goesOn, tail: end ? u.tail : undefined };
    };
    const part = (from: number, to: number, cont: boolean): Unit => piece(said.slice(from, to).join(' '), cont, from > 0, to === said.length);
    const own = u.el.classList.contains('cont');
    // (a piece under a heading at the column's foot needs two lines (owner, 17 Dec); elsewhere more than two, broken at word boundaries)
    const lastIn = placed.at(-1), minHead = lastIn && o.rule?.twoLine !== false && within(lastIn.el, col) && lastIn.from === u.from && headOnly(lastIn) ? HEAD_CHARS : WIDOW_CHARS;
    const words = wordBits(text);
    const byWords = (atLeast: number): Unit | null => {
      let a = 0, b = words.length - 1;
      while (a < b) {
        const k = Math.ceil((a + b) / 2), head = piece(words.slice(0, k).join(' '), own, false);
        put(head);
        const o1 = over();
        undo(head);
        if (o1) b = k - 1; else a = k;
      }
      const head = words.slice(0, a).join(' '), tail = words.slice(a).join(' ');
      if (head.length <= minHead || (atLeast > 0 && head.length < atLeast + LINES_CHARS) || tail.length < WIDOW_CHARS) return null;
      if (o.rule && minHead < WIDOW_CHARS && head.length <= WIDOW_CHARS) o.rule.fired++;
      put(piece(head, own, false));
      return piece(tail, true, true);
    };
    if (said.length < 2) return byWords(0);
    // (no 1-line widow at foot/head, except HEAD_CHARS under a heading)
    const widow = (from: number, to: number): boolean => to - from < 2 && (said[from]?.length ?? 0) < (from === 0 ? minHead : WIDOW_CHARS);
    let lo = 0, hi = said.length - 1;
    while (lo < hi) {
      const k = Math.ceil((lo + hi) / 2), head = part(0, k, u.el.classList.contains('cont'));
      put(head);
      const o1 = over();
      undo(head);
      if (o1) hi = k - 1; else lo = k;
    }
    // (a tail of one short sentence: one sentence less stays, so two go on)
    if (lo > 1 && widow(lo, said.length)) lo--;
    const ok = !(lo < 1 || widow(0, lo) || widow(lo, said.length));
    const finer = byWords(ok ? said.slice(0, lo).join(' ').length : 0);
    if (finer) return finer;
    if (!ok) return null;
    if (o.rule && minHead < WIDOW_CHARS && said.slice(0, lo).join(' ').length < WIDOW_CHARS) o.rule.fired++;
    put(part(0, lo, own));
    return part(lo, said.length, true);
  };
  /** The share shrink keeps: SHRINK_KEEP, but 0 where a laid column is laid again as it was (relay at its natural height), which must reproduce any width it held (it lost a figure). */
  let keep = SHRINK_KEEP;
  /** A figure in a column that runs over it, set a little smaller (at most a sixth) to stay beside its words; or, for the last piece of a block, the block's figure already in this column. */
  const shrink = (u: Unit): boolean => {
    const own = ownFig(u);
    const mine = (): HTMLElement | undefined => kidsOf(col).filter((x) => fromOf.get(x) === u.from).flatMap((x) => kidsOf(x))
      .flatMap((x) => (x.matches('div.top') ? kidsOf(x) : [])).filter((x) => x.matches('figure.fig')).at(-1);
    const f = own ?? (u.last && u.from ? mine() : undefined);
    if (!f) return false;
    const w = colOf(roomOf(o.box).w), was = f.style.getPropertyValue('width');
    const share = was ? parseFloat(was) / w : 1;
    return elastic(f, () => !overCol(col), share, share * keep);
  };
  /**
   * Sets a figure `f` in a column smaller, a twentieth of the column at a time below `from` of it, down to its names' floor (floorOf), until `fits`: true at the first width that does; false,
   * its width as it was, where none does. Figures are elastic (design lead rule 3, 15 Dec): one shrinks into room that would go blank, before anything moves to the next column or page.
   */
  const elastic = (f: HTMLElement, fits: () => boolean, from = 1, least = 0): boolean => {
    const w = colOf(roomOf(o.box).w), floor = Math.max(floorOf(f), least * w), was = f.style.getPropertyValue('width');
    const widths: string[] = [];
    for (let k = Math.min(0.95, from - 0.05); k > 0.3 - 1e-9 && k * w >= floor - 1e-6; k -= 0.05) widths.push(`${(k * w).toFixed(1)}mm`);
    // (a narrower figure is never taller, so the widest width that fits is found by halving, a layout for each halving, not for each width: 14 widths were 14 forced layouts)
    let lo = 0, hi = widths.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      f.style.setProperty('width', widths[mid]!);
      if (fits()) hi = mid; else lo = mid + 1;
    }
    if (lo < widths.length) { f.style.setProperty('width', widths[lo]!); return true; }
    if (was) f.style.setProperty('width', was); else f.style.removeProperty('width');
    return false;
  };
  /** The narrowest a figure may be set, mm: where its smallest name (a figure's, figures/svg.ts data-name, grown as far as names grow) or its smallest word (a chart's) prints at
   *  NAME_FLOOR_PT; FIG_FLOOR_SHARE of a column where it says neither. */
  const floorOf = (f: HTMLElement): number => {
    const w = colOf(roomOf(o.box).w), all = (e: HTMLElement): HTMLElement[] => [e, ...kidsOf(e).flatMap(all)];
    const els = all(f), svg = els.find((e) => e.tagName.toLowerCase() === 'svg');
    const stageW = Number((svg?.getAttribute('viewBox') ?? '').split(/[\s,]+/)[2]);
    if (!svg || !(stageW > 0)) return w * FIG_FLOOR_SHARE;
    const names = els.map((e) => Number((e.getAttribute('data-name') ?? '').split(' ')[4])).filter((v) => v > 0);
    const words = els.filter((e) => e.tagName.toLowerCase() === 'text').map((e) => Number.parseFloat(e.getAttribute('font-size') ?? '')).filter((v) => v > 0);
    const pt = NAME_FLOOR_PT * (25.4 / 72);
    if (names.length) return (pt * stageW) / (Math.min(...names) * GROW_MAX);
    if (words.length) return (pt * stageW) / Math.min(...words);
    return w * FIG_FLOOR_SHARE;
  };
  /** A waiting figure set in the rest of the current column, smaller, down to its floor (floorOf); false (the column as it was) where it does not fit even there, or the column is empty. */
  const fitHere = (u: Unit): boolean => {
    const f = u.el.matches('figure.pic') ? u.el : ownFig(u);
    if (!f || empty()) return false;
    const w = colOf(roomOf(o.box).w), floor = floorOf(f);
    put(u);
    if (!over()) return true;
    for (let k = 0.95; k > 0.3 && k * w >= floor - 1e-6; k -= 0.05) {
      f.style.setProperty('width', `${(k * w).toFixed(1)}mm`);
      if (!over()) return true;
    }
    undo(u);
    f.style.removeProperty('width');
    return false;
  };
  /** A unit alone in its column that still runs past it: its figure set smaller, LONE_FIG_STEPS, the first width that fits; the smallest when none does. */
  const lone = (u: Unit): void => {
    const f = ownFig(u), w = colOf(roomOf(o.box).w);
    if (!f) return;
    for (const k of LONE_FIG_STEPS) {
      f.style.setProperty('width', `${(k * w).toFixed(1)}mm`);
      if (!over()) return;
    }
  };
  /** A block's figure set at the foot of the current column, smaller, down to its names' floor (elastic), when that is what keeps the room there from going blank;
   *  false (the column as it was) when it does not fit even so, or the column has little room. */
  const footFig = (u: Unit): boolean => {
    const f = ownFig(u);
    if (!f || mm(readMetric(col, 'clientHeight') - held1(col)) < FOOT_ROOM_MM) return false;
    put(u);
    if (!over() || elastic(f, () => !over())) return true;
    undo(u);
    return false;
  };
  /** The next column of this region, with the charts that waited for it at its head; false at the region's last column (the sheet is full, or a region laid again ran over). */
  const next = (): boolean => {
    const other = col.nextElementSibling as HTMLElement | null;
    if (!other) return false;
    col = other;
    const h = held;
    held = [];
    for (let i = 0; i < h.length; i++) {
      const r = flow(h[i]!, false);
      if (r !== 'ok') { held = [r, ...h.slice(i + 1), ...held]; break; }
    }
    return true;
  };
  /**
   * Puts a unit in the columns from where they have reached. 'ok' when it is laid (or waits, a chart, for the next column's head); otherwise what is left of it when the region's last column is
   * reached (the unit itself, or the rest of a paragraph broken there). A unit that runs over a column which holds something breaks there if it may (its head stays) or goes whole to the next
   * column; one too tall for its empty column breaks between its parts, or waits for a whole column (under a band), or stands alone in its own column: nothing is dropped and nothing loops.
   */
  function flow(unit: Unit, wait: boolean): 'ok' | Unit {
    // (a figure or chart never goes ahead of one that waits for the next column: they print in their order, Fig. 3 before Fig. 4; the words may go on past them)
    if (wait && held.length && floats(unit)) { held.push(unit); return 'ok'; }
    // (nothing of another block goes ahead of a chart that waits: the chart heads the next column first, so it never prints after the next block's heading (Varices 8, 13 Dec))
    // (a section ends while its figure waits for the next column: the figure is set smaller here, to the room its section leaves, while its names stay at NAME_FLOOR_PT or more
    // (design lead's ruling, 14 Dec pm: the waiting figure shrinks to its floor; one that cannot fit even there waits, as before))
    // (one set to wait for the head of the next column while the words fill this one (balance's `defer`) lets them by)
    while (held.length && !early.has(held[0]!) && held[0]!.from !== unit.from && fitHere(held[0]!)) held.shift();
    // (but text never waits for a figure (design lead, 15 Dec, the journal float rule): where the region has a next column, the chart that waits will head it, so the next block's
    // heading and words fill the foot of this one first rather than leave it blank (Mohammad, 16 Dec, tips-doppler p5 and Ascites p1: "empty!!!!!"; the model's Letter column
    // feet, 16 Dec: 61 of the 250 short columns stood over a chart that waited while the next block could not go ahead of it). Its own figures wait behind the chart, in order.
    // At a region's last column the chart still heads the next sheet before anything of another block.)
    // (the front matter never runs ahead: the objectives and the running order follow all of block 1, its waiting figure and its sources too (design lead's A4, 14 Dec), core 12 review 17 Dec)
    const front = classed(unit.el, 'aims') || classed(unit.el, 'rail');
    if (held.length && !early.has(held[0]!) && held[0]!.from !== unit.from && (front || !runAhead()) && !next()) return unit;
    let u = unit;
    for (;;) {
      const fresh1 = empty();
      put(u);
      // (a heading alone in its unit stays at a column's foot only with three lines of its own words under it (design lead ruling, 14 Dec pm): else it heads the next column)
      if ((!over() || shrink(u)) && (fresh1 || !headOnly(u) || roomFor(after1)) ) return 'ok';
      undo(u);
      if (fresh1) {
        const rest = split(u, true);
        // (a heading that opens its column without its figure: the figure waits for the next column's head and the block's words fill under the heading here, as in a column that
        // holds something (below); moved on at once it took the next column and the words went overleaf, circulation p2, 15 Dec: the column under a heading 49 mm blank)
        if (wait && rest && wordsNext && floats(rest)) { held.push(rest); return 'ok'; }
        if (rest) { if (!next()) return rest; u = rest; continue; }
        if (!whole()) { if (!next()) return u; continue; }
        put(u);
        // (too tall for a whole column on its own: its figure is set smaller until it fits, never cut off at the page's foot (the column clips what runs past it): a group of panels with
        // their monitors printed its caption, key and scale under the folio, gastric-varices Figs 7 and 8, 14 Dec pm)
        if (over()) lone(u);
        next();
        return 'ok';
      }
      if (wait && floats(u)) { held.push(u); return 'ok'; }
      const rest = split(u);
      // (a heading that stood without its picture: the picture waits for the next column, the block's words go on here under the heading)
      if (wait && rest && wordsNext && floats(rest)) { held.push(rest); return 'ok'; }
      // (a column that holds only figures or charts at its head, with room the words after them cannot take: the figures go to the head of the next column of the region and the
      // words take this one, as a journal floats a figure to a column's head (where-resistance p2, 15 Dec: a profile alone in its column over 80 mm of paper, the next case beside it))
      if (wait && !rest && col.nextElementSibling) {
        // (only real figures (taller than the words' room for a heading and its lines), and only for a block's words: never past the objectives or the running order, nor the review)
        const heads = placed.filter((x) => within(x.el, col)), tall = heads.reduce((a, x) => a + hOf(x.el), 0) >= WORDS_MM;
        if (heads.length && tall && !!u.from && !review(u) && heads.every((x) => floats(x) && !x.story && !!x.from)) {
          for (const x of heads) undo(x);
          held = [...heads, ...held];
          for (const x of heads) early.add(x);
          continue;
        }
      }
      if (!next()) return rest ?? u;
      if (rest) u = rest;
    }
  }

  /** Whether the next block's words may fill the foot of this column while a chart waits for the head of the next: the region has a next column, empty, that the chart fits. */
  const runAhead = (): boolean => {
    const nx = col.nextElementSibling as HTMLElement | null;
    return !!nx && !nx.children.length && !empty();
  };
  /** The figures laid to wait for the head of the next column while the words after them fill this one (relay's `defer`). */
  let early = new Set<Unit>();
  /** Lays `us` again in the current region at `h` mm of height (null: the room the sheet leaves it): true when they all fit in its columns, none running over. `defer`: the figures and
   *  charts that open `us` wait for the head of the next column, and the words after them fill this one first (a journal's float at a column's head). */
  const relay = (us: readonly Unit[], h: number | null, defer = false): boolean => {
    if (h == null) { region.style.removeProperty('flex'); region.style.removeProperty('height'); } else { region.style.setProperty('flex', 'none'); region.style.setProperty('height', `${h}mm`); }
    for (const c of colsIn(region)) c.replaceChildren();
    col = region.firstElementChild as HTMLElement;
    placed = [];
    const outer = held, outerEarly = early;
    const outerKeep = keep;
    keep = h == null ? 0 : SHRINK_KEEP;
    let from = 0;
    if (defer) while (from < us.length - 1 && floats(us[from]!)) from++;
    held = us.slice(0, from);
    early = new Set(held);
    try {
      for (const [i, u] of us.entries()) {
        if (i < from) continue;
        after1 = us[i + 1] ?? null;
        if (flow(u, true) !== 'ok') return false;
      }
      after1 = null;
      const last = held;
      held = [];
      for (const u of last) if (flow(u, false) !== 'ok') return false;
      return held.length === 0 && colsIn(region).every((c) => !overCol(c));
    } finally { held = outer; early = outerEarly; keep = outerKeep; }
  };
  /** Whether the region's columns came out near level (what each column holds, not its box): no column holding under a third of the fullest, or ending more than LONE_MM short of it
   *  (a unit that cannot be shared may stand beside the words after it). */
  const level = (): boolean => {
    const hs = colsIn(region).map(held1);
    // (never one column holding something beside an empty one: a lone unit that cannot be shared over a band leaves a column of blank paper beside it (design lead A11, 14 Dec:
    // "above a spanning block the two columns differ by at most one line"); the block after it goes on in the empty column instead, in a version that sets a block in the columns)
    if (Math.min(...hs) <= 0.5 && Math.max(...hs) > BAND_MM + 0.5) return false;
    return Math.min(...hs) >= Math.max(...hs) / 3 || Math.max(...hs) - Math.min(...hs) <= LONE_MM;
  };
  /** The least height, mm, at which `us` fit the current region's columns, or null where they do not fit its room; the region is laid again at its room. */
  const leastOf = (us: readonly Unit[]): number | null => {
    const full = room();
    if (!relay(us, full)) { relay(us, null); return null; }
    let lo = 0, hi = full;
    while (hi - lo > 0.5) { const mid = (lo + hi) / 2; if (relay(us, mid)) hi = mid; else lo = mid; }
    relay(us, null);
    return hi + BALANCE_SLACK_MM;
  };
  /** The current region's columns balanced: the least height (to half a millimetre) at which what it holds still fits, so its columns end level. False (the region as it was) when it cannot be. */
  const balance = (loose = false): boolean => {
    const us = joined(placed), full = room();
    // (laid a little taller than the least height: at the very edge a column's fraction of a pixel decides, and a single chart went to the second column beside an empty first, run8 proof)
    // (`loose`: as short as what it holds allows even when the columns cannot end level, a chart that does not break standing alone in its column)
    const least = (defer: boolean): number | null => {
      let lo = 0, hi = full;
      while (hi - lo > 0.5) { const mid = (lo + hi) / 2; if (relay(us, mid, defer)) hi = mid; else lo = mid; }
      return relay(us, Math.min(full, hi + BALANCE_SLACK_MM), defer) && (loose || level()) ? hi : null;
    };
    // (and, where a figure or a chart opens the region, with it at the head of the second column, the words that follow it filling the first: a chart alone over its column
    // could not end level with the words beside it, 40 to 70 mm of the column blank over each plate of where-resistance, 15 Dec)
    const a = least(false), b = us.length > 1 && floats(us[0]!) ? least(true) : null;
    const defer = b != null && (a == null || b < a - BAND_MM);
    const h = defer ? b : a;
    if (h != null) { relay(us, Math.min(full, h + BALANCE_SLACK_MM), defer); return true; }
    relay(us, null);
    return false;
  };

  /** A story's plate on this sheet: under what the current region holds (balanced) or across its empty head, its figure as large as the room left allows (times the version's scale) and no
   *  smaller than `least` of that, its words filled beside the figure; the units that go on under it, or null (the sheet as it was) when it does not fit. A plate alternates sides, the opening one
   *  at the left for its initial; a block of few words, or one whose view was printed before, is a column plate (half the width), its words and chart down the other column. */
  let heroOff = false;
  const tryPlate = (s: Story, t: Try, least = MIN_FIG_SHARE, under = false, atFoot = false): HTMLElement[] | null => {
    const above = region, aboveUnits = joined(placed);
    // (`atFoot`: a figure with no words of its own (headless) set at the sheet's foot, under the region that holds the words before it, which go on filling that region over it
    // (the journal's float at a page's foot): set under its words, between two regions, the words after it could not fill the room left under it, a question too tall for it, and the
    // sheet's foot stood blank, where-resistance pp. 2 to 6, 15 Dec. One a sheet, and only under words)
    if (atFoot && (regionEmpty() || kidsOf(sheet).some((k) => classed(k, 'at-foot')) || s.head.length || s.paras.length)) return null;
    /** the least height the region's words take, mm, balanced (atFoot) */
    const need = atFoot ? leastOf(aboveUnits) : 0;
    if (need == null) return null;
    // (a region that cannot end level keeps the plate off this sheet: what it holds is never floated past the plate's heading, where it would read as the next block's (Varices 8, 13 Dec))
    // (never over a chart alone in its column beside an empty one: the block goes on in the empty column instead, its heading and words beside the chart (design lead ruling, 14 Dec pm,
    // the item 32 rule; the fill measurement found 8 such columns), in a version that sets a block in the columns, and the sheet's judge picks)
    if (!atFoot && !regionEmpty() && !balance()) return null;
    const wasEmpty = !atFoot && regionEmpty();
    // (a sheet with nothing on it, not even the cover: a figure is as large there as the sheet allows)
    const bare = fresh() && !bandsOf(sheet).length;
    const b = doc.createElement('div');
    b.className = 'band plate-band';
    if (atFoot) { b.classList.add('at-foot'); sheet.insertBefore(b, foot); } else if (wasEmpty) sheet.insertBefore(b, region); else { sheet.insertBefore(b, tail()); newRegion(); }
    const fail = (): null => {
      drop(b);
      if (atFoot) { relay(aboveUnits, null); return null; }
      // (laid again as they were, the columns go on from where they had reached: a block set in them next follows in its order)
      if (!wasEmpty) { drop(region); region = above; relay(aboveUnits, null); } else col = region.firstElementChild as HTMLElement;
      return null;
    };
    // (the figure on the side its names stand on, the words on the other, so the names face the margin, never the words (owner, 15 Dec); a figure named on both sides alternates)
    const side: 'l' | 'r' = !s.left ? 'l' : s.names ?? ((plates + laidPlates) % 2 === 1 && !s.lead ? 'r' : 'l');
    // (a group of panels is the page's width as a hero is, set smaller by a version's scale)
    const big = s.hero || s.group;
    // (the title beside the figure where the block is an ordinary plate with a title; the knob is read last, so a version that differs only in it lays the same sheet where this does not apply)
    const headBeside = !big && !s.lead && !s.hero && s.head.length > 0 && t.sideHead === true;
    // (beside its title the figure may be as large as the room allows: up to SIDE_W_SHARE of the page wide and SIDE_FIG_SHARE of its height, the words narrowing beside it to fill, owner 16 Dec)
    const rows = side === 'r' ? s.left! : s.rows, share = headBeside ? SIDE_W_SHARE : plateShare(big, s.half, t.scale);
    const page = roomOf(o.box), avail = room() - need;
    // (a figure beside its words may run past the type area at its outer side, into the margin and off the paper where it draws and names nothing there: the bigger it is printed, the more it
    // says, magazine style (owner, 15 Dec). `pw` is the width the figure may spread over, the bled side included; the words keep the measure they had)
    const svgOf = (e: HTMLElement): HTMLElement | null => (e.tagName.toLowerCase() === 'svg' ? e : kidsOf(e).map(svgOf).find(Boolean) ?? null);
    const svgEl = svgOf(s.fig) ?? undefined, bleedW0 = Math.min(figWMax(page.w, share), figShare(page.h) * s.aspect);
    // (names stop the bleed where they stop: text keeps the type area, only the drawing goes into the margin)
    const bleed = big || t.bleed === false ? 0 : bleedOf(freeEdge(svgEl, side), bleedW0);
    const pw = page.w + bleed;
    // (a hero is as tall as HERO_SHARE of the room and never made smaller by a version's scale: it is the page's picture)
    // (a group of tall panels, a 2 x 2 of a figure and its monitor, is as tall as GROUP_TALL_SHARE of the page where that lets it span the measure: at a hero's height it stood in the middle with
    // 45% of the width blank, outside audit 14 Dec item 10)
    const heroH = s.group ? Math.max(HERO_SHARE * page.h, Math.min(GROUP_TALL_SHARE * page.h, figWMax(page.w, share) / s.aspect)) : HERO_SHARE * page.h;
    const full = Math.min(big ? heroH : headBeside ? SIDE_FIG_SHARE * page.h : figShare(page.h), figWMax(pw, share) / s.aspect) - (big ? t.give ?? 0 : 0);
    // (the plate rule's least height (design lead, 14 Dec, items 13 and 31; plateHolds): a figure beside words no narrower than its names allow at 6.5 pt, nor than leaves its words a line of
    // 112 mm at its widest. It replaces the shares a figure was shrunk to (60%, 40% under the cover); a version's smaller scale never takes a figure under it. Where even the largest size
    // cannot keep it, the block is set in the columns, its figure a column wide)
    const ext = Math.max(0, ...rows), minW = big ? 0 : Math.max(s.floorW, ext > 0 ? (pw - AIR_MM - MAX_MEASURE_MM) / ext : 0), minH = minW / s.aspect;
    if (!big && minH > full + 1e-6) return fail();
    const want = s.hero ? full : Math.max(Math.min(full * t.scale, big ? full : (headBeside ? SIDE_FIG_SHARE : MAX_FIG_SHARE) * page.h, figWMax(pw, share) / s.aspect), minH);
    // (the head first, alone, to know what height is left for the figure)
    const capAt = !big && s.key === true ? (t.capAcross ? 'foot' : t.capBeside ? 'text' : false) as false | 'foot' | 'text' : false, across = capAt !== false;
    const trial = plateEls(s, plateOf(rows, s.aspect, pw, want, s.key, share, s.cap, bleed, across), side, bleed, headBeside, capAt);
    b.append(trial.plate);
    drop(trial.body);
    const capW = across ? pw : Math.min(figWMax(pw, share), want * s.aspect) - bleed;
    const can = avail - mm(readMetric(b, 'offsetHeight')) - PLATE_GAP_MM - (s.key ? (s.cap ? captionMm(s.cap, capW) : KEY_MM) : 0) - FIT_MM;
    drop(trial.plate);
    // (`under`: a group's picture that waited, set under its block's words, as small as its names allow at NAME_FLOOR_PT: the floor is the hard rule there, the panels' least share
    // gives way to it (design lead ruling A, 14 Dec pm). A group whose panels name nothing keeps the least share)
    const floorH = under && s.floorW > 0 ? s.floorW / s.aspect : 0;
    if (can < (floorH || (big ? least * want : minH))) return fail();
    // (the panels of a group are never printed under PANEL_MIN_SHARE of the measure, except on a bare sheet, where nothing larger can be had)
    // (on a bare sheet the largest size stands even when its panels come under the least, nothing larger being had; a smaller one never does: the figure is not shrunk there to keep the block's
    // words on the sheet, which printed Circulation's five panels as thumbnails)
    const wide = (h: number): boolean => !s.group || (floorH > 0 && h >= floorH - 1e-6)
      || panelShare(s, Math.min(h * s.aspect, figWMax(page.w, share)), page.w) >= PANEL_MIN_SHARE || (bare && h >= Math.min(want, can) - 1e-6);
    if (!wide(Math.min(want, can))) return fail();
    // (a figure of height h, its words filled beside it: null when the plate leaves the columns no room)
    let loose = false, stage = 0;
    const attempt = (h: number): { plate: HTMLElement; rest: HTMLElement[]; g: Plate; took: Took } | null => {
      let g = plateOf(rows, s.aspect, pw, h, s.key, share, s.cap, bleed, across);
      // (the plate rule: names never under 6.5 pt, lines beside never past 112 mm; a figure that cannot keep both goes in a column (plateHolds). A hero or a group spans the page)
      if (!big && !plateHolds(g.figW, Math.max(0, ...rows), pw, s.floorW)) return null;
      const build = (): ReturnType<typeof plateEls> => {
        const e = plateEls(s, g, side, bleed, headBeside, capAt);
        // (a chart beside the figure keeps a column's width)
        e.text.style.setProperty('--col', `${colOf(page.w).toFixed(2)}mm`);
        for (const k of kidsOf(b)) drop(k);
        b.append(e.plate);
        return e;
      };
      let els = build();
      // (the figure stands in its plate out of the flow (position: absolute), so the plate is as tall as its plan, which sized the legend from its letters: a group's legend, its panel row and
      // its scale and artery keys ran past the plan, and past the page's foot, unseen by every measure (gastric-varices Figs 7 and 8, 14 Dec pm). The figure as printed is measured, and
      // where it runs past the plan the plan is made again with its legend as tall as it prints)
      const real = mm(readMetric(els.body.firstElementChild as HTMLElement, 'offsetHeight')), plan = g.steps.reduce((a, x) => a + x.h, 0);
      if (s.key && !across && real > plan + 0.3) {
        g = plateOf(rows, s.aspect, pw, h, s.key, share, { ...(s.cap ?? { chars: 0, row: false }), mm: real - g.figH }, bleed);
        els = build();
      }
      // (page 1's running order beside the opening figure, after its words, its readings and its chart, where it fits (the approved samples, 14 Dec))
      const fh = (g.steps.reduce((a, x) => a + x.h, 0) * 96) / 25.4;
      const over = (): boolean => readMetric(els.body, 'offsetHeight') > fh + 0.5;
      // (the last stage: the objectives a compact list at the head of the words beside the figure, above block 1's words, where no size sets them under it (design lead, 14 Dec pm:
      // "Readers expect the aims before the content"); block 1's opening paragraph keeps the talk's one initial, raised in its line (L7, 15 Dec: no initial on the opening page))
      aims?.classList.toggle('aims-side', false);
      const aside = stage === 3 && !aimsOut && !!aims && kept === 0;
      if (aside) { aims!.classList.add('aims-side'); els.text.append(aims!); if (over()) { drop(aims!); aims!.classList.toggle('aims-side', false); } }
      const beside = aside && !!aims!.parentElement;
      const st = { ...s, ...(toc && !aimsOut ? { after: [...s.after, toc] } : {}), ...(beside ? { raised: true } : {}) };
      let rest = fill(st, els.text, over, drop);
      // (the caption after the words beside the figure: where it does not fit there, this version does not hold)
      if (els.cap) {
        els.text.append(els.cap);
        if (over()) return null;
      }
      // (page 1's objectives a band across the sheet under the opening plate (his pick on the outside reviews, 13 Dec, "Figure first"; the samples' band, 14 Dec), counted in the room the
      // columns keep, so the figure is sized with them on the sheet; the running order that found no room beside the figure joins the band, at its right, rather than go on alone overleaf)
      // (under the plate the objectives stood between block 1's words beside it and the rest of them, its sources, in the columns under the band (design lead's A4, 14 Dec): the band
      // takes them only where all of block 1 stands beside the figure, else they follow block 1 in the columns (plateStep); `loose`, where no size keeps both on page 1, the band as before)
      if (!aimsOut && aims && kept === 0 && !beside && stage !== 3 && (loose || rest.every((e) => classed(e, 'rail')))) {
        b.append(aims);
        if (room() < FIT_MM) drop(aims);
        const t = aims.parentElement ? rest.find((e) => classed(e, 'rail')) : undefined;
        if (t) { b.append(t); if (room() < FIT_MM) drop(t); else rest = rest.filter((e) => e !== t); }
      }
      // (all of the block beside its figure: the words after it go on there, a whole unit at a time, while they fit (design lead, 15 Dec: text never waits for a figure; the paper
      // beside a figure whose own words ended stood blank, 3 to 15% of the page on the 8 talks))
      // (and where what is left of the block is its figures and charts alone, which wait under the plate: the words after them come up beside the figure, and the stream after the plate
      // starts with them (circulation p3, 15 Dec: the profile left under its plate, the paper beside the figure half blank))
      const waitsOnly = rest.length > 0 && !(!aimsOut && kept === 0) && rest.every((e) => !wordsOnly(e) || classed(e, 'src'));
      const took = atFoot ? null : !rest.length ? besideMore(els.text, over) : waitsOnly ? besideMore(els.text, over, restUnits(s, rest)) : null;
      if (atFoot ? relay(aboveUnits, null) : room() >= FIT_MM) return { plate: els.plate, rest, g, took };
      for (const k of kidsOf(b)) drop(k);
      return null;
    };
    // (whether what is left of the block fits the columns under the plate, on this sheet; the columns are left empty again)
    const keeps = (rest: HTMLElement[]): boolean => {
      if (atFoot) return relay(aboveUnits, null);
      const ok = relay(restUnits(s, rest), null);
      for (const c of colsIn(region)) c.replaceChildren();
      col = region.firstElementChild as HTMLElement;
      placed = [];
      return ok;
    };
    // (the figure as large as the room allows; smaller, down to MIN_FIG_SHARE of its size, when that keeps the whole block on its sheet, so a chart or a case is not left alone at
    // the head of the next sheet beside an empty column; when no size keeps it, the largest size that fits the sheet at all)
    const top = Math.min(want, can);
    // (a hero keeps the largest size that fits: the rest of its block goes on in the columns, on the next sheet if need be)
    // (the opening figure, under the cover, is as large as leaves page 1 its objectives (his pick: they follow Fig. 1 on page 1), not set smaller to keep its readings and chart there:
    // page 1 opens on a large figure (owner, 13 Dec: "I like big figures where there is enough space"), they go on in the columns under it)
    const opening = !aimsOut && kept === 0;
    // (the front matter on page 1: the objectives in the band under the opening figure, and the running order beside the figure or in the band, so neither opens page 2 nor stands
    // after block 1's words (design lead's A4, 14 Dec: "In this chapter" on page 2 in meso-rex, cause-treated, gastric-varices and five more))
    // (where block 1 is too long to stand beside the figure, the size at which what is left of it, then the objectives and the running order, all fit the columns under it)
    // (and the talk's opening words start on page 1, its initial with them: beside the figure, or LEAD_LINES lines of them in the columns under it (L7, design lead 15 Dec: the
    // drop cap missing on the opening page of five talks; a group across the page and the objectives under it took all of page 1, the opening paragraph went overleaf))
    const front = (a: { plate: HTMLElement; rest: HTMLElement[] }): boolean => {
      const set = !aims || !!aims.parentElement, railSet = !a.rest.some((e) => classed(e, 'rail'));
      const lead = !s.lead || !!a.plate.querySelector('p.lead') || room() >= (LEAD_LINES + 1) * BAND_MM;
      return lead && (stage >= 2 ? set : stage === 1 ? set && railSet : (set && railSet) || (!!aims && !aims.parentElement && keepsFront(a.rest)));
    };
    const keepsFront = (rest: HTMLElement[]): boolean => {
      const us = restUnits(s, rest), at = us.findIndex((x) => classed(x.el, 'rail'));
      us.splice(at < 0 ? us.length : at, 0, aimsUnit());
      const ok = relay(us, null);
      for (const c of colsIn(region)) c.replaceChildren();
      col = region.firstElementChild as HTMLElement;
      placed = [];
      return ok;
    };
    const steps = big ? [...FIG_STEPS, MIN_FIG_SHARE, least].map((k) => k * want) : [...FIG_STEPS.map((k) => k * want).filter((h) => h > minH), minH];
    // (a waiting group set under its words steps down from the room's height to its names' floor: its caption and keys print taller than they are planned, so the room's own height
    // can run the sheet over by a millimetre)
    const downTo = floorH > 0 ? [...Array.from({ length: 13 }, (_, i) => top * (0.95 - 0.05 * i)).filter((h) => h > floorH), floorH] : [];
    const sizes = (under ? [top, ...downTo] : s.hero ? [top] : [top, ...steps.filter((h, i, a) => h < top - 1 && a.indexOf(h) === i)]).filter(wide);
    let laid: { plate: HTMLElement; rest: HTMLElement[]; g: Plate; took: Took } | null = null, fits: number | null = null;
    let at = -1;
    // (the opening is tried in four stages: first for the size that keeps block 1 whole and the front matter after it on page 1; failing that, the band under the figure takes the
    // objectives and the running order beside them; failing that, the objectives alone, the figure down to its names' floor (design lead, 14 Dec pm: never a fixed share; the running
    // order then opens page 2); failing that, the objectives at the head of the words beside the figure)
    const floorFig = s.floorW > 0 ? s.floorW / s.aspect : 0;
    const toFloor = !opening || !(floorFig > 0) ? sizes : [...sizes, ...Array.from({ length: 19 }, (_, i) => top * (0.9 - 0.05 * i)), floorFig]
      .filter((h, i, a) => h >= floorFig - 1e-6 && h <= top + 1e-6 && a.indexOf(h) === i).sort((x, y) => y - x).filter(wide);
    // (and last, for a group whose panels' least share leaves page 1 no line of the opening words: down to its names' floor, the hard rule (ruling A, 14 Dec pm), as its
    // picture is set under its words; the objectives in the band as in stage 2 (L7))
    const leadSizes = opening && s.group && s.lead && floorFig > 0
      ? [...Array.from({ length: 19 }, (_, i) => top * (0.95 - 0.05 * i)), floorFig].filter((h) => h >= floorFig - 1e-6 && h < top - 1e-6 && !wide(h)) : [];
    let tried = sizes;
    // (the objectives start each version off the sheets: one laid by the version tried before stood in its column still, and read as set under this figure, so every later
    // version kept the figure at its largest whether or not they fitted)
    if (opening && aims?.parentElement) drop(aims);
    for (const p of opening ? [0, 1, 2, 3, 4] : [0]) {
      stage = p;
      loose = p > 0;
      tried = p === 2 ? toFloor : p === 4 ? leadSizes : sizes;
      for (const [i, h] of tried.entries()) {
        // (the opening figure is not set smaller than SHRINK_KEEP of its size for the objectives: they go beside it, in stage 3)
        if (opening && p < 3 && h < SHRINK_KEEP * top - 1e-6) continue;
        const a = attempt(h);
        if (!a) continue;
        if (fits == null) { fits = h; at = i; }
        if (opening ? front(a) : keeps(a.rest)) { laid = a; at = i; break; }
        drop(a.plate);
      }
      if (laid) break;
    }
    // (the front matter kept on page 1 after all of block 1, in the columns: where the version judge counts the objectives as out of their place (aimsOff), this is their place)
    frontKept = opening && !loose && !!laid && !!aims && !aims.parentElement;
    const kept1 = !!laid;
    if (!laid && fits != null) laid = attempt(fits);
    if (!laid) return fail();
    // (the steps of `sizes` are a tenth of the figure apart, so the size kept could be up to a tenth smaller than the room allows, and the sheet's foot stood blank under it (Day 2,
    // 14 Dec): the largest size between it and the step above that still fits (and keeps what it kept) is found by halving, to GROW_MM)
    if (t.grow && at > 0 && !s.hero) {
      let lo = tried[at]!, hi = tried[at - 1]!, ok = true;
      while (hi - lo > GROW_MM) {
        const mid = (lo + hi) / 2;
        drop(laid.plate);
        const a = attempt(mid);
        if (a && (!kept1 || (opening ? front(a) : keeps(a.rest)))) { laid = a; lo = mid; ok = true; } else { if (a) drop(a.plate); hi = mid; ok = false; }
      }
      if (!ok) laid = attempt(lo) ?? laid;
    }
    // (words that end well above the figure's foot: the figure is set to the words' depth, so no blank stands beside it (magazine review 13 Dec, fault 2);
    // a figure that shrinks gives the words more measure, so it is measured again, at most SNUG_TRIES times, never under the last of FIG_STEPS of its size; the opening figure too, 14 Dec)
    for (let k = 0; k < SNUG_TRIES && !s.hero && !opening && t.snug !== false; k++) {
      const deep = wordsDeep(laid.plate), h = Math.max(deep + SNUG_MM, FIG_STEPS.at(-1)! * want, least * want);
      if (!(deep > 0) || laid.g.figH - h < SNUG_MM || !wide(h)) break;
      const was = laid.g.figH, n0 = laid.rest.length, kept0 = keeps(laid.rest);
      drop(laid.plate);
      const a = attempt(h);
      if (a && a.rest.length <= n0 && (keeps(a.rest) || !kept0)) { laid = a; continue; }
      if (a) drop(a.plate);
      laid = attempt(was) ?? laid;
      break;
    }
    // (a figure with no words beside it grows to a hero's size, centred: decisions.md, figures take the blank when there is not enough text (varices p5))
    if (!heroOff && !big && !headBeside && !opening && !atFoot && !under && !laid.took && !(wordsDeep(laid.plate) > 0)) {
      drop(laid.plate);
      fail();
      const hero = tryPlate({ ...s, hero: true }, t, least, under, atFoot);
      if (hero) return hero;
      heroOff = true;
      try { return tryPlate(s, t, least, under, atFoot); } finally { heroOff = false; }
    }
    const { plate, rest, g } = laid;
    tookBeside = laid.took;
    plate.classList.toggle('open', rest.length > 0);
    // (a paragraph that runs on past the figure goes on in the column under it on the words' baseline grid, on the next line under the plate's foot, with no gap of its own
    // (design lead, 14 Dec: ordinary runaround, "the baseline grid carries straight through"); the break beside the figure is between sentences, so never on a hyphenated line (fill))
    const goesOn = rest[0];
    if (goesOn && classed(goesOn, 'say') && classed(goesOn, 'cont') && kidsOf(b).length === 1) {
      const body = plate.querySelector?.('.plate-body') as HTMLElement | null | undefined, text = plate.querySelector?.('.plate-text') as HTMLElement | null | undefined;
      // (the last line beside the figure is the foot of the last of its words, placed from the plate's body, the box the words and the figure stand in)
      // (both from the page's top, through their offset parents: the plate's caption can stand under its body, so the plate's foot is the band's)
      const last = text ? kidsOf(text).filter((k) => !classed(k, 'plate-sp')).at(-1) : undefined;
      const gap = body && last ? mm(pageTop(b) + readMetric(b, 'offsetHeight') - pageTop(last) - readMetric(last, 'offsetHeight')) : NaN;
      const shift = Number.isFinite(gap) ? gridShift(gap) : 0;
      if (shift > 0.05) goesOn.style.setProperty('margin-top', `${shift.toFixed(2)}mm`); else goesOn.style.removeProperty('margin-top');
    }
    // (a group with no words beside it stands in the middle of the measure, not at one side of blank paper: critic round 5, Budd-Chiari Fig. 1)
    const centred = (s.group || s.hero) && !(wordsDeep(plate) > 0);
    plate.classList.toggle('at-c', centred);
    if (centred) plate.style.setProperty('--fx', `${Math.max(0, (page.w - g.figW) / 2).toFixed(2)}mm`);
    laidPlates++;
    shrunk += Math.max(0, 1 - g.figH / Math.max(1, full));
    if (capAt === 'text') { const sv = s.fig.querySelector('svg'); if (sv && namesCrowded(sv, g.figW) >= CROWD_PAIRS) crowdedBeside = true; }
    // (at the foot, the region over it goes on from where its words reach)
    if (atFoot) relay(aboveUnits, null);
    else { col = region.firstElementChild as HTMLElement; placed = []; }
    return rest;
  };
  /** How deep a plate's words reach under its top, mm (what is beside the figure, not the floats that trace it); 0 when it cannot be read. */
  const wordsDeep = (plate: HTMLElement): number => {
    const text = plate.querySelector?.('.plate-text') as HTMLElement | null | undefined;
    const ks = text ? kidsOf(text).filter((k) => !classed(k, 'plate-sp')) : [];
    const deep = Math.max(0, ...ks.map((k) => readMetric(k, 'offsetTop') + readMetric(k, 'offsetHeight')));
    return Number.isFinite(deep) ? mm(deep) : 0;
  };
  /** A wide algorithm on this sheet: the columns above it balanced (they end level, as above a plate), the chart in a band across both at its natural size, a new region under it for what follows.
   *  'ok' when it is laid, 'end' when the room left cannot hold it (it opens the next sheet), null when it is taller than a whole sheet or the columns above cannot be balanced: it then goes in a
   *  column as any chart does (its words at a column's size). */
  const wideStep = (u: Unit): 'ok' | 'end' | null => {
    const above = region, aboveUnits = joined(placed), wasEmpty = regionEmpty(), wasFresh = fresh();
    if (!wasEmpty && !balance() && !balance(true)) return null;
    const b = doc.createElement('div');
    b.className = 'band wide-band';
    if (wasEmpty) sheet.insertBefore(b, region); else { sheet.insertBefore(b, tail()); newRegion(); }
    // (in a copy of its block's section, so the block's own styles reach it)
    const holderEl = u.from ? u.from.cloneNode(false) as HTMLElement : doc.createElement('div');
    if (u.from) { fromOf.set(holderEl, u.from); if (!u.first) holderEl.classList.add('cont'); }
    holderEl.append(u.el, ...(u.tail ? [u.tail] : []));
    b.append(holderEl);
    if (room() >= FIT_MM) { col = region.firstElementChild as HTMLElement; placed = []; return 'ok'; }
    drop(b);
    if (!wasEmpty) { drop(region); region = above; relay(aboveUnits, null); } else col = region.firstElementChild as HTMLElement;
    return wasFresh ? null : 'end';
  };
  /** A wide unit and the units of its block after it (its words, its question; not its sources line, which closes the block under the table) as they go when the table follows the words:
   *  the heading as a unit of the columns, the words, then the table alone, marked `later`. `n`: how many units of the queue they replace. Null when nothing could go before the table. */
  const besideFirst = (u: Unit, q: readonly Unit[]): { n: number; units: Unit[] } | null => {
    const fig = wideOf(u)!, head = u.el === fig ? [] : kidsOf(u.el).slice(0, -1);
    let n = 1;
    while (n < q.length && q[n]!.from === u.from && !q[n]!.story && !q[n]!.band && !wideOf(q[n]!) && !q[n]!.el.matches('p.src')) n++;
    if (!head.length && n === 1) return null;
    const shell = (kids: readonly HTMLElement[]): HTMLElement => {
      const e = u.el.cloneNode(false) as HTMLElement;
      e.append(...kids.map((k) => k.cloneNode(true) as HTMLElement));
      return e;
    };
    // (the block's Sources line, kept with the last words that go first, closes the block under the table as before (L3))
    const lastWords = n > 1 ? q[n - 1]! : null, tail = u.tail ?? lastWords?.tail;
    const table: Unit = { ...u, el: u.el === fig ? fig.cloneNode(true) as HTMLElement : shell([fig]), first: !head.length && u.first, later: true, tail };
    const words = q.slice(1, n).map((x) => (x === lastWords ? { ...x, tail: undefined } : x));
    return { n, units: [...(head.length ? [{ ...u, el: shell(head), last: false, tail: undefined }] : []), ...words, table] };
  };
  const aimsUnit = (): Unit => ({ el: aims!, from: null, first: true, last: true });
  const tocUnit = (): Unit[] => (toc ? [{ el: toc, from: null, first: true, last: true }] : []);

  /**
   * Lays the units after a plate's block (nextUnits) in the words' box beside its figure, in order, while the box stays within the figure's height (`over`): words only, a heading only with
   * the first words it heads, a paragraph that does not fit whole broken between its sentences there, its rest going on in the columns (design lead, 15 Dec: text never waits for a figure;
   * the paper beside a figure whose own words ended stood blank, 3 to 15% of the page on the 8 talks). A figure, a chart or a table met on the way waits (BESIDE_SKIP of them), and so does
   * the figure of a block set as a plate: its heading and words run on beside this figure and its figure follows right under it, a plate of its own, with the words after it beside it
   * (the journal flow: one stream of words through the frames, the figures floats; a block's plate that came next stopped the words, and the paper beside a short block's figure stood
   * blank, circulation p2, 15 Dec). The stream that goes on after the plate in place of `own` (the plate's own figures left to wait) and nextUnits, or null when nothing was laid.
   */
  const besideMore = (text: HTMLElement, over: () => boolean, own: readonly Unit[] = []): Took => {
    const list = [...own, ...nextUnits], skipped: Unit[] = [], skippedAt: number[] = [], grown: { at: number; n: number; u: Unit }[] = [];
    let i = 0, used = 0, rest: Unit | null = null;
    const pass = (u: Unit, at: number): void => { skipped.push(u); skippedAt.push(at); };
    while (i < list.length) {
      const u = list[i]!;
      // (a block set as a plate: taken apart, its heading and words in the stream, its figure waiting as a plate with no heading of its own)
      if (u.story && !u.band && skipped.length < BESIDE_SKIP) {
        const pieces = u.fallback ?? [], words1 = pieces[0] ? wordsPast(pieces[0], pieces.slice(1)) : undefined;
        const sp = pieces[0] && words1 ? headAhead(pieces[0], words1, pieces[0]) : null;
        if (sp) {
          const parts = [sp.head, ...pieces.slice(1)];
          list.splice(i, 1, ...parts);
          grown.push({ at: i, n: parts.length, u });
          pass({ ...sp.fig, band: headless(u.story) }, i);
          continue;
        }
      }
      if (u.story || u.band || wideOf(u) || classed(u.el, 'rail') || classed(u.el, 'aims')) break;
      // (a figure, a chart or a table of the stream waits: it follows the words laid here, right under the plate, in its order, and the words after it come up beside the figure
      // (text never waits for a figure: Sites 4, 15 Dec, a chart next in line left the third of the page beside the lobule blank))
      if (carriesFig(u.el, 8) || !wordsOnly(u.el)) {
        if (skipped.length >= BESIDE_SKIP) break;
        // (a unit that carries its block's heading is taken apart: the heading goes on in the stream, its figure waits; passed whole, its words printed before it (tips-complete p2, kind J))
        if (kidsOf(u.el).some(headish)) {
          const sp = headAhead(u, wordsPast(u, list.slice(i + 1)), u);
          if (!sp) break;
          list.splice(i, 1, sp.head);
          grown.push({ at: i, n: 1, u });
          pass(sp.fig, i);
          continue;
        }
        pass(u, i);
        i++;
        continue;
      }
      // (a heading goes only with the first words it heads, past its block's figures and charts, which wait)
      let j = i + 1;
      if (headOnly(u)) while (list[j] && list[j]!.from === u.from && waits(list[j]!)) j++;
      const w = list[j];
      if (headOnly(u) && !(w && texty(w) && !w.story && !carriesFig(w.el, 8) && w.from === u.from)) break;
      const passed = headOnly(u) ? list.slice(i + 1, j) : [];
      if (skipped.length + passed.length > BESIDE_SKIP) break;
      const pair = headOnly(u) ? [u, w!] : [u], end = headOnly(u) ? j : i;
      const els = (x: Unit): HTMLElement[] => [x.el, ...(x.tail ? [x.tail] : [])].map((e) => e.cloneNode(true) as HTMLElement);
      const qs = pair.flatMap(els);
      text.append(...qs);
      if (!over()) { passed.forEach((x, k) => pass(x, i + 1 + k)); i = end + 1; used = i; continue; }
      for (const q of qs) drop(q);
      // (a paragraph breaks between its sentences: the longest head that fits stays, two sentences or one long one, and the rest goes on; under its heading too. Or between its
      // words, as a journal breaks a paragraph at a figure's foot, where that keeps LINES_CHARS more of it beside the figure and leaves WIDOW_CHARS or more of it on each side (the
      // rule the columns break by, design lead 14 Dec pm): beside a figure a long sentence that did not fit left the paper beside it blank)
      const last = pair.at(-1)!, p0 = last.breaks ? last.el.firstElementChild as HTMLElement | null : null, text0 = p0?.textContent ?? '';
      if (!p0) break;
      const shell = (words: string, cont: boolean): HTMLElement => {
        const e = last.el.cloneNode(false) as HTMLElement, q = p0.cloneNode(false) as HTMLElement;
        q.textContent = words;
        e.append(q);
        if (cont) e.classList.add('cont');
        return e;
      };
      const before = pair.slice(0, -1).flatMap(els);
      text.append(...before);
      /** The most of `bits` (sentences or words) whose head fits beside the figure. */
      const most = (bits: string[]): number => {
        let lo = 0, hi = bits.length - 1;
        while (lo < hi) {
          const k = Math.ceil((lo + hi) / 2), h = shell(bits.slice(0, k).join(' '), classed(last.el, 'cont'));
          text.append(h);
          if (over()) hi = k - 1; else lo = k;
          drop(h);
        }
        return lo;
      };
      const minHead = headOnly(u) && o.rule?.twoLine !== false ? HEAD_CHARS : WIDOW_CHARS;
      const said = sentencesOf(text0), words = wordBits(text0);
      const s1 = said.length > 1 ? most(said) : 0;
      const bySaid = s1 >= 1 && !(s1 < 2 && said[0]!.length < minHead) && !(said.length - s1 < 2 && said.at(-1)!.length < WIDOW_CHARS);
      const w1 = most(words), wHead = words.slice(0, w1).join(' '), wTail = words.slice(w1).join(' ');
      const byWords = wHead.length > minHead && wTail.length >= WIDOW_CHARS && wHead.length >= (bySaid ? said.slice(0, s1).join(' ').length : 0) + LINES_CHARS;
      if (!bySaid && !byWords) { for (const q of before) drop(q); break; }
      if (o.rule && minHead < WIDOW_CHARS && (byWords ? wHead.length : said.slice(0, s1).join(' ').length) <= WIDOW_CHARS) o.rule.fired++;
      const [head, tail] = byWords ? [wHead, wTail] : [said.slice(0, s1).join(' '), said.slice(s1).join(' ')];
      text.append(shell(head, classed(last.el, 'cont')));
      passed.forEach((x, k) => pass(x, i + 1 + k));
      rest = { ...last, el: shell(tail, true), first: false, goesOn: true };
      used = end + 1;
      break;
    }
    if (!used) return null;
    // (only the figures passed before words that were laid wait: one passed with nothing laid after it keeps its place; a block taken apart and not reached is whole again)
    let kept = skipped.filter((_, k) => skippedAt[k]! < used);
    // (the charts that waited come up beside the figure, in their order, where the paper there is still free after the words: they printed right under the plate, the paper beside the
    // figure blank, hvpg p4, 15 Dec. The first that does not fit, or is not a chart that stands alone, stops it: nothing is put out of its order)
    while (kept.length) {
      const chart = loneChart(kept[0]!);
      if (!chart) break;
      const q = chart.cloneNode(true) as HTMLElement, tail = kept[0]!.tail?.cloneNode(true) as HTMLElement | undefined;
      text.append(q);
      if (tail) text.append(tail);
      if (over()) chartWidest(q, over);
      if (over()) { drop(q); if (tail) drop(tail); break; }
      kept = kept.slice(1);
    }
    for (const g of grown.reverse()) if (g.at >= used) list.splice(g.at, g.n, g.u);
    return { next: [...(rest ? [rest] : []), ...kept, ...list.slice(used)], all: own.length > 0 };
  };
  /** The one chart a unit holds and nothing else (a chart with its caption, however many wrappers it stands in), or null: what may be laid beside a plate's figure as the words are. */
  const loneChart = (u: Unit): HTMLElement | null => {
    if (u.story || u.band || wideOf(u)) return null;
    const figs: HTMLElement[] = [];
    const find = (e: HTMLElement): void => { if (e.tagName.toLowerCase() === 'figure') figs.push(e); else kidsOf(e).forEach(find); };
    find(u.el);
    const f = figs.length === 1 && figs[0]!.matches('.pic') ? figs[0]! : null;
    return f && (f === u.el || (u.el.textContent ?? '').trim() === (f.textContent ?? '').trim()) ? f : null;
  };
  /** A block's story as the plate of its figure alone, its heading and words gone on ahead of it: no heading, no words of its own; the words after it fill beside it. */
  const headless = (s: Story): Story => ({ ...s, head: [], line: null, eqs: null, after: [], paras: [], asks: [], lead: false });
  /** The units after the story being laid as a plate, in order (laySheet sets them), and what the plate laid took beside its figure (besideMore). */
  let nextUnits: readonly Unit[] = [], tookBeside: Took = null;
  const plateStep = (u: Unit, t: Try): Unit[] | null | 'end' => {
    const s = u.story!;
    let laid = tryPlate(s, t);
    // (a hero with no room for its full size here is a plate of the usual size rather than leave the sheet's foot blank)
    if (!laid && s.hero && !fresh()) laid = tryPlate({ ...s, hero: false }, t);
    // (under the cover, page 1's only band, a figure may be smaller still rather than print in a column: page 1 is never the cover alone; not a group, whose panels would be small)
    if (!laid && !s.group && fresh() && bandsOf(sheet).length) laid = tryPlate(s, t, COVER_FIG_SHARE);
    if (laid) {
      // (the plate's own leftovers taken into the stream beside it: what goes on is that stream)
      const took = tookBeside as Took;
      const rest = took?.all ? [] : restUnits(s, laid);
      // (the objectives under the opening plate when they fit there (tryPlate), else in the columns after what is left of block 1, ahead of the running order: never between block 1's
      // words and its sources (recompensation p1, "Sources: Baveno VIII 3.15" under "By the end you can", design lead's A4, 14 Dec))
      if (!aimsOut) {
        aimsOut = true;
        if (aims && aims.parentElement?.parentElement !== sheet && !aims.parentElement?.classList.contains('plate-text')) {
          const at = rest.findIndex((x) => classed(x.el, 'rail'));
          aims.classList.toggle('aims-side', false);
          rest.splice(at < 0 ? rest.length : at, 0, aimsUnit());
          aimsOff = !frontKept;
        }
      }
      return rest;
    }
    if (fresh()) { spilled += 1; return null; }
    // (a group of panels: its block's words go on here in the columns and its picture waits for the head of the next sheet (laySheet), so no sheet ends over blank paper for it)
    if (s.group) { spilled += 1; return null; }
    // (with room left, the block is set in the columns here, its figure at a column's width with its caption, rather than a sheet ended over blank paper; or the sheet ends, for this version)
    const spillOk = freeShare() > FREE_SHARE || (regionEmpty() && room() >= WORDS_MM);
    if (t.spill && spillOk) { spilled += 1; return null; }
    return 'end';
  };

  /** What a laid sheet leaves empty, as a share of its page: columns short of their region (a region that goes on to the next sheet is full by its nature), paper beside a figure its words
   *  did not reach, and paper under its last row (none on the notes' last sheet, which ends where the words do). */
  let holes = 0;
  const emptyShare = (last: boolean, sh: HTMLElement = sheet): number => {
    // (one measure with the model's (notes-blank.ts): a figure or table set narrower than its measure leaves its side air. Not the air inside a drawing's own box, which no version
    // changes but by the figure's size: counted, the chooser traded a figure's size for a page foot, real circulation p5 28% to 49% blank, 15 Dec round 4)
    const b = sheetBlank(sh, o.box, last, readMetric, false);
    holes = 0;
    if (!last) {
      for (const f of b.feet) if (f.mm > HOLE_MM) holes += Math.ceil(f.mm / HOLE_SPAN_MM);
      if (b.foot > HOLE_MM) holes += 2;
    }
    return b.blank;
  };
  /** The charts set taller (growTall), each with the drawing it printed before: a version of a sheet that is not kept puts them back (untall). */
  const talled = new Map<HTMLElement, Element>();
  /** The drawings of a chart taller at its own layout width, shortest first, its words kept (notes-charts.ts `data-tall`), or none. */
  const talls = (orig: Element): string[] => {
    try { const a = JSON.parse(orig.getAttribute('data-tall') ?? '[]') as unknown; return Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : []; } catch { return []; }
  };
  /** Puts back the charts set taller on a version of a sheet that was not kept (their sheet is off the host). */
  const untall = (): void => {
    for (const [f, orig] of talled) if (!host.contains(f)) { f.querySelector('svg')?.replaceWith(orig); talled.delete(f); }
  };
  /**
   * A column that ends with a blank over HOLE_MM gets its charts set taller (owner, 15 Dec: "if gaps are big make the figure bigger to fill"): a chart in a column is as wide as the column,
   * so the way to a bigger one is the same chart drawn taller at its own layout width, its words kept (notes-charts.ts `data-tall`). The last chart of the column first,
   * the tallest drawing that leaves the column whole. A chart that is not in a column of its own (a plate's, a strip across the page) stays as drawn.
   */
  const growTall = (): boolean => {
    let grew = false;
    const walkPics = (e: HTMLElement): HTMLElement[] => (e.tagName.toLowerCase() === 'figure' && classed(e, 'pic') && !classed(e, 'wide')
      ? [e] : kidsOf(e).flatMap(walkPics));
    const findSvg = (e: HTMLElement): HTMLElement | null => (e.tagName.toLowerCase() === 'svg' ? e : kidsOf(e).map(findSvg).find(Boolean) ?? null);
    for (const r of regionsOf(sheet)) {
      for (const c of colsIn(r)) {
        const footGap = (): number => mm(readMetric(r, 'clientHeight')) - held1(c);
        if (footGap() <= HOLE_MM) continue;
        const figs = walkPics(c).filter((f) => !!findSvg(f)?.getAttribute('data-tall')).reverse();
        for (const f of figs) {
          const now = findSvg(f)!, orig = talled.get(f) ?? now, alts = talls(orig);
          for (let k = alts.length - 1; k >= 0 && footGap() > HOLE_MM; k--) {
            const tmp = doc.createElement('div');
            tmp.innerHTML = alts[k]!;
            const next = tmp.firstElementChild;
            if (!next) continue;
            now.replaceWith(next);
            if (overCol(c)) { next.replaceWith(now); continue; }
            // (the drawing keeps its list, so the final fill pass may set a taller one where room has come free (fillSheets))
            const list = orig.getAttribute('data-tall');
            if (list) next.setAttribute('data-tall', list);
            talled.set(f, orig);
            grew = true;
            break;
          }
        }
      }
    }
    return grew;
  };
  /** The wide pictures set larger (growWide), each with the width it was drawn at: a version of a sheet that is not kept puts them back (unwide), as its figure is laid again from its own width. */
  const wided = new Map<HTMLElement, string>();
  const unwide = (): void => {
    const held0 = (e: HTMLElement | null): boolean => !!e && (e === host || held0(e.parentElement));
    for (const [f, was] of wided) if (!held0(f)) { f.style.setProperty('--wide', was); wided.delete(f); }
  };
  /** The shares an algorithm set across the page is grown by, the largest first, where the sheet has a blank under it (growWide). */
  const WIDE_GROW: readonly number[] = [1.3, 1.2, 1.1, 1.05];
  /**
   * An algorithm or chart set across the page at its natural width (a wide band) is grown to fill the blank under it (owner, 15 Dec: "if gaps are big make the figure bigger to fill"): its drawing
   * scales with its width, so its words grow with it, the largest share that leaves the sheet whole. Never a table or a pair of pictures in a row.
   */
  const growWide = (): boolean => {
    let grew = false;
    const blank = (): number => (1 - sheetFill(sheet)) * roomOf(o.box).h;
    // (the sheet's foot stays where it stands: a figure that reached into the page's foot margin does not overflow the sheet, it pushes the page number down)
    const footTop = readMetric(foot, 'offsetTop');
    for (const b of bandsOf(sheet).filter((x) => classed(x, 'wide-band')).reverse()) {
      if (blank() <= HOLE_MM) return grew;
      const within = (e: HTMLElement): HTMLElement | undefined => (e.tagName.toLowerCase() === 'figure' && classed(e, 'pic') && classed(e, 'wide') ? e : kidsOf(e).map(within).find(Boolean));
      const fig = within(b);
      const was = fig && !classed(fig, 'row') && kidsOf(fig).some((k) => k.tagName.toLowerCase() === 'svg') ? fig.style.getPropertyValue('--wide') : '';
      if (!fig || !was || !(Number(was) > 0)) continue;
      const h0 = hOf(fig), svgW = kidsOf(fig).find((k) => k.tagName.toLowerCase() === 'svg'), nat = Number(svgW?.getAttribute('data-wide')) || Number(was);
      // (never past WIDE_GROW[0] of its natural width, however many times it is grown: levelUnderWide grows it again)
      for (const k of WIDE_GROW) {
        const to = Math.min(Math.round(Number(was) * k), Math.round(nat * WIDE_GROW[0]!));
        if (to <= Number(was)) continue;
        fig.style.setProperty('--wide', String(to));
        if (!sheetOver() && readMetric(foot, 'offsetTop') <= footTop + 0.5 && hOf(fig) > h0 + 1) { wided.set(fig, was); grew = true; break; }
        fig.style.setProperty('--wide', was);
      }
    }
    return grew;
  };
  /** The region under a page-wide algorithm, its columns uneven, set level so the algorithm grows into the room that frees (growWide); laid as it was where it cannot grow (decisions.md). */
  const levelUnderWide = (): void => {
    const prev = region.previousElementSibling as HTMLElement | null, hs = colsIn(region).map(held1);
    if (!prev || !classed(prev, 'wide-band') || Math.max(...hs) - Math.min(...hs) <= HOLE_MM || !placed.length) return;
    const us = joined(placed);
    if (balance() && !growWide()) relay(us, null);
  };
  /** The column figures grown back (growNarrow), each with the width it was set at: a version of a sheet that is not kept puts them back (unnarrow). */
  const narrowed = new Map<HTMLElement, string>();
  const unnarrow = (): void => {
    const held0 = (e: HTMLElement | null): boolean => !!e && (e === host || held0(e.parentElement));
    for (const [f, was] of narrowed) if (!held0(f)) { f.style.setProperty('width', was); narrowed.delete(f); }
  };
  const growNarrow = (): boolean => {
    let grew = false;
    growNarrowIn(sheet, colOf(roomOf(o.box).w), (f, was) => { if (!narrowed.has(f)) narrowed.set(f, was); grew = true; });
    return grew;
  };
  /** How much of a sheet's room it fills: its bands across the page and what its columns hold, as a share. */
  const sheetFill = (sh: HTMLElement): number => {
    const across = bandsOf(sh).reduce((a, b) => a + hOf(b), 0) * n;
    const inCols = regionsOf(sh).reduce((a, r) => a + colsIn(r).reduce((x, c) => x + held1(c), 0), 0);
    return (across + inCols) / (n * roomOf(o.box).h);
  };
  /** A section's title (with its key line) left at the foot of the sheet's last column while its words go on overleaf. */
  const stranded = (): boolean => {
    const lastRegion = regionsOf(sheet).at(-1);
    if (!lastRegion) return false;
    const lastCol = colsIn(lastRegion).filter((c) => c.children.length).at(-1);
    const frag = lastCol?.lastElementChild as HTMLElement | null | undefined;
    const tail = frag ? frag.lastElementChild as HTMLElement | null : null;
    // (a title without its figure, or a piece of heading alone: the small line, the title or the key line with nothing they head, Day 2, 14 Dec)
    return !!tail && tail.matches('div.top') && (kidsOf(tail).some((k) => k.tagName.toLowerCase() === 'h2') && !kidsOf(tail).some((k) => k.matches('figure.fig') || k.matches('figure.pic'))
      || kidsOf(tail).every(headish));
  };

  /** The block a unit is a piece of (its section), or the unit itself when it is no block's (the cover, the questions after the talk). */
  const blockOf = (u: Unit): HTMLElement => u.story?.sec ?? u.from ?? u.el;
  /** Words only: nothing in the unit is a figure, a chart or a table. */
  const wordsOnly = (e: HTMLElement): boolean => !carriesFig(e, 8) && e.tagName.toLowerCase() !== 'table' && kidsOf(e).every(wordsOnly);
  /** A question of the review after the talk. */
  const review = (u: Unit): boolean => !!u.from && classed(u.from, 'check');
  /** Whether `u` may print ahead of `w`, a picture or a table that waits for the head of the next sheet, as a journal's words run on past a figure set overleaf (design lead rulings A and C,
   *  14 Dec pm): words only, never a figure or a table; past a group's picture, the next block's words while the part goes on; past a wide algorithm or table, any words (ten-years p12). */
  // (across a part's heading too, the heading never apart from that part's first words (headAhead): text never waits for a figure, design lead, 15 Dec)
  const ahead = (u: Unit, w: Unit): boolean => !u.story && !u.band && !wideOf(u) && wordsOnly(u.el)
    && (!!wideOf(w) || !review(u));
  /** A block's heading top (its small line, title and key line, then its figure or group) that runs ahead of a waiting picture: its heading here, its figure waiting behind the picture,
   *  so figures still print in their order. Null when the top is not that, or no words of its block follow it to stand under the heading. */
  const headAhead = (u: Unit, next: Unit | undefined, w: Unit): { head: Unit; fig: Unit } | null => {
    const ks = kidsOf(u.el);
    if (!next) return null;
    // (what waits is the top's figure, or what is on screen when it holds a table, with anything after it (core 12 review, 17 Dec, kind C: carvedilol p5, 170 mm blank beside the
    // ascites group because block 7's top ended on its lab table, so its heading could not run ahead and the sheet ended): the table follows right after the picture (ruling 14 Dec pm))
    const at = ks.findIndex((k) => !wordsOnly(k)), f = ks[at];
    if (u.story || !u.el.matches('div.top') || at < 1 || !f || f.matches('figure.pic.wide')) return null;
    if (!(f.matches('figure.fig') || f.matches('figure.pic') || (f.matches('div.screen') && !!f.querySelector('table')))) return null;
    if (ks.slice(at).some((k) => k.matches('figure.pic.wide') || (!k.matches('figure.fig') && !k.matches('figure.pic') && !k.matches('div.screen')))) return null;
    // (its heading parts, then what is on screen when that is words alone (a case): the case runs ahead under its heading too, the figure after it waits (15 Dec, text never waits))
    // (and any words of the top between them, an equation among them (hvpg 12, 15 Dec: "PPG = P portal vein − P IVC" under the key line kept the block's words from running on,
    // and the column beside them stood three quarters blank))
    const lead = ks.slice(0, at);
    if (!headish(lead[0]!)) return null;
    if (next.from !== u.from || !texty(next) || !ahead(next, w)) return null;
    const shell = (kids: HTMLElement[], cont: boolean): HTMLElement => {
      const e = u.el.cloneNode(false) as HTMLElement;
      e.append(...kids.map((k) => k.cloneNode(true) as HTMLElement));
      if (cont) e.classList.add('cont');
      return e;
    };
    // (a group's picture keeps its band: it is set across the sheet after the one it waits behind)
    return { head: { ...u, el: shell(lead, classed(u.el, 'cont')), last: false, band: undefined, tail: undefined }, fig: { ...u, el: shell(ks.slice(at), true), first: false, goesOn: true } };
  };
  /** A piece of a block that waits behind a waiting picture when its block's heading ran ahead: a figure or chart, or what is on screen when it holds a table (its lab table, ruling
   *  of 14 Dec pm: the case's words run ahead, the table follows right after the picture). Never a plate, a band or a wide table, which end the run. */
  const waits = (u: Unit): boolean => !u.story && !u.band && !wideOf(u) && (floats(u) || !wordsOnly(u.el));
  /** The first words of `u`'s block in `rest` that may stand under its heading, past the pieces that wait (waits). */
  /** A picture or chart set across the page (not a table): it waits behind a waiting picture as a column figure does, in its order (tips-complete p6). */
  const wideFig = (u: Unit): boolean => !u.story && !u.band && wideOf(u)?.tagName.toLowerCase() === 'figure';
  const wordsPast = (u: Unit, rest: readonly Unit[]): Unit | undefined => {
    let j = 0;
    while (rest[j] && rest[j]!.from === u.from && (waits(rest[j]!) || wideFig(rest[j]!))) j++;
    return rest[j];
  };
  /** A group's picture that waited for the next sheet, set under its block's words on this one, as large as the room left allows and down to where its names print at NAME_FLOOR_PT
   *  (design lead ruling A, 14 Dec pm: the 6.5 pt floor is the hard rule, the panels' least share gives way to it). */
  // (the words that come next in line, `after`, fill beside it where it leaves a measure (besideMore, tookBeside): text never waits for a figure, and a group set under its words
  // stood in the middle of the page with paper both sides, where-resistance pp. 3 to 6, 15 Dec)
  const underWords = (pic: Unit, t: Try, after: readonly Unit[] = []): boolean => {
    nextUnits = after;
    tookBeside = null;
    const own = pic.band ? { ...headless(pic.band), hero: !!pic.band.group || pic.band.hero } : null;
    // (at the sheet's foot first, the words after it filling the region over it; else between the regions, the words after it beside it and under it)
    const ok = !!own && (!!tryPlate(own, t, MIN_FIG_SHARE, true, true) || !!tryPlate(own, t, MIN_FIG_SHARE, true));
    nextUnits = [];
    return ok;
  };
  /** A plate's heading stood in the foot of the region's shortest column, which a chart beside it left short (Try.headUp): the story without its heading, or null. */
  const headUp = (u: Unit): Unit | null => {
    const s = u.story!, pieces = u.fallback ?? [];
    if (!s.head.length || s.lead || regionEmpty()) return null;
    const sp = pieces[0] ? headAhead(pieces[0], wordsPast(pieces[0], pieces.slice(1)), pieces[0]) : null;
    const into = colsIn(region).filter((c) => c.children.length).sort((a, b) => held1(a) - held1(b))[0];
    if (!sp || !into) return null;
    const was = col;
    col = into;
    put(sp.head);
    const fits = !over();
    const missed = mm(readMetric(col, 'scrollHeight') - readMetric(col, 'clientHeight'));
    if (!fits) undo(sp.head);
    col = was;
    if (!fits) { if (missed <= GIVE_MM) giveWant = Math.max(giveWant, missed); return null; }
    // (laid again in this order, the heading follows the words of its column, before the chart that stands in the next)
    placed = placed.filter((x) => x !== sp.head);
    placed.splice(placed.findLastIndex((x) => within(x.el, into)) + 1, 0, sp.head);
    return { ...u, story: { ...s, head: [], line: null, eqs: null }, fallback: [sp.fig, ...pieces.slice(1)] };
  };
  /** Version `srcUp`: a block's Sources line stands under its words, ahead of its question, so the question (kept whole) is the one tall unit (ascites p14). */
  const srcUp = (q: readonly Unit[], t: Try): readonly Unit[] => {
    const words = (u: Unit | undefined, to: Unit): boolean => !!u && u.from === to.from && !u.tail && !u.story && u.el.matches('div.say');
    const i = q.slice(0, SRC_LOOK).findIndex((u, k) => k > 0 && !!u.tail && u.el.matches('div.ask') && words(q[k - 1], u));
    if (i < 0 || !t.srcUp) return q;
    const out = [...q];
    out[i - 1] = { ...q[i - 1]!, tail: q[i]!.tail };
    out[i] = { ...q[i]!, tail: undefined };
    return out;
  };
  /** Lays one sheet from `q` (the units still to place, in order) with version `t`: what is left for the next sheet, and the marks the sheet is judged by. */
  const laySheet = function* (q0: readonly Unit[], t: Try, close = false): Generator<void, { rest: Unit[]; marks: SheetMarks }> {
    tableT = t;
    const q = srcUp(q0, t);
    laidPlates = 0; shrunk = 0; spilled = 0; held = []; aimsOff = false; frontKept = false; giveWant = 0; crowdedBeside = false;
    untall();
    unwide();
    unnarrow();
    /** the pictures of figure groups that wait for the head of the next sheet */
    const floated: Unit[] = [];
    /** the waiting pictures already tried under their words on this sheet; the blocks whose headings ran ahead of them */
    const triedUnder = new Map<Unit, number>(), ranAhead = new Set<HTMLElement>();
    /** The waiting group's picture set under the words, tried again before the sheet ends where more has been laid since it was last tried (the words that ran ahead of it
     *  can balance the columns over it now: a chart alone over an empty column kept it off, and the paper under the run-ahead words stood blank, 66%, Ascites 6) */
    const underAgain = (): boolean => {
      const f = floated[0];
      if (!f?.band || (triedUnder.get(f) ?? -1) >= puts) return false;
      const src = tailOf(f), ok = underWords(f, t, [...src, ...queue]);
      triedUnder.set(f, puts);
      if (!ok) return false;
      floated.shift();
      const took = tookBeside as Took;
      if (took) queue.splice(0, queue.length, ...took.next); else queue.unshift(...src);
      return true;
    };
    newSheet(q[0], close);
    const queue = [...q];
    out: while (queue.length || held.length) {
      // (a place to rest between two units: one version of a sheet is a few hundred ms of layout)
      yield;
      // (a chart still waiting takes the next room there is before a plate or the end of the notes)
      if (!queue.length || queue[0]!.story || wideOf(queue[0]!)) {
        if (queue[0]?.story && !floated.length && t.headUp) queue[0] = headUp(queue[0]) ?? queue[0];
        // (one that does not fit ends the sheet: it and the ones after it open the next, in their order)
        while (held.length) {
          if (fitHere(held[0]!)) { held.shift(); continue; }
          const x = held.shift()!; const r = flow(x, false);
          // (before a block set as a plate, a chart that finds no room left waits for the next sheet's head as a group's picture does, and the block's heading and words run on
          // here ahead of it, its figure behind it (text never waits for a figure, design lead 15 Dec: a chart too tall for the room under a group left 52 mm blank, Ascites 5, lobule 2))
          // (and before the next block's group picture, which waits or is laid in turn: stiffness p3, the elastography trace and the lobule group both too tall for the 76 mm left)
          if (r === x && (queue[0]?.story || (queue[0]?.band && blockOf(queue[0]) !== blockOf(x))) && floats(x)) { floated.push(x, ...held); held = []; break; }
          if (r !== 'ok') { queue.unshift(r, ...held); held = []; break out; }
        }
        if (!queue.length) break;
      }
      const u = queue[0]!;
      // (nothing of another block prints ahead of a group's picture that waits for the next sheet: the next section's heading and words printed before the figure of the section above it
      // (Sites 8 and 9, 14 Dec: "Where does the pressure fall?" on page 6, the right-heart-failure figure and its profile at the head of page 7). The sheet ends; the picture opens the next)
      // (design lead ruling A, 14 Dec pm: the picture is first set under its block's words here, as small as its names allow; where it still cannot fit, the next block's words run
      // ahead of it, words only and within the part, its heading with them and its figure behind the picture; past the talk's wide table, the review questions do (ruling C))
      if (floated.length && blockOf(u) !== blockOf(floated[0]!)) {
        if (!triedUnder.has(floated[0]!) && underAgain()) continue;
        // (a chart or figure of a block whose heading ran ahead waits behind the picture too, and the block's words go on)
        if (ranAhead.has(blockOf(u)) && (waits(u) || wideFig(u))) { floated.push(queue.shift()!); continue; }
        // (and a picture with no heading of its own (its block's heading printed before, a group or a chart that goes on from it) waits behind the picture in its order, so the words after
        // it run on here (core 12 review, 17 Dec, kind C: stiffness p3, the elastography trace and then the lobule group, both too tall for the 76 mm under Fig. 3, held the case
        // and the words after them overleaf))
        if (!u.story && u.el.matches('div.top.cont') && !kidsOf(u.el).some(headish) && (!!u.band || floats(u))) { floated.push(queue.shift()!); continue; }
        // (words of another block that run on past the picture: their block's figure, when it comes, waits behind the picture too, and its words after it go on)
        if (ahead(u, floated[0]!)) ranAhead.add(blockOf(u));
        if (!ahead(u, floated[0]!)) {
          // (a block set as a plate runs ahead in its pieces: its heading and words here, its figure a column wide right after the waiting picture, so figures keep their order
          // (design lead, 14 Dec pm). Blocks after it run on too, headings and words, until the columns are full; never past the part's end, never a chart or a table)
          const pieces = u.story && !wideOf(floated[0]!) ? u.fallback ?? [] : [u, ...queue.slice(1)];
          const words1 = pieces[0] ? wordsPast(pieces[0], pieces.slice(1)) : undefined, sp = pieces[0] ? headAhead(pieces[0], words1, floated[0]!) : null;
          // (a block that opens on its wide table: its heading and words run ahead too, the table behind the picture, heading the next sheet after it (besideFirst) (core 12 review,
          // 17 Dec, kind C: tips-complete p13, the summary's heading stopped behind the waiting group picture and 81 mm of the column stood blank))
          const late = !sp && !u.story && !u.later && wideOf(u) ? besideFirst(u, queue) : null;
          if (late) { queue.splice(0, late.n, ...late.units); continue; }
          if (!sp) { if (underAgain()) continue; break; }
          after1 = words1!;
          const r = flow(sp.head, true);
          after1 = null;
          // (a heading whose key line broke at the foot (leadBreak) leaves the rest of the key line to head the next sheet, its figure waiting behind the picture)
          if (r !== 'ok' && r === sp.head) { if (underAgain()) continue; break; }
          if (u.story) queue.splice(0, 1, ...(r === 'ok' ? [] : [r]), ...pieces.slice(1)); else if (r === 'ok') queue.shift(); else queue[0] = r;
          floated.push(sp.fig);
          ranAhead.add(blockOf(sp.head));
          continue;
        }
      }
      // (nothing that carries a figure prints ahead of a group's picture that waits for the next sheet: figures are numbered in print order, so it took the waiting one's number and
      // printed a page before it (hvpg on iPhone, Figs. 10 and 11 swapped, outside audit 14 Dec item 4). A picture alone waits behind it; a block's plate or a figure with words ends the sheet)
      if (floated.length && (u.story || u.band || carriesFig(u.el))) {
        if (u.band || (!u.story && floats(u))) { floated.push(queue.shift()!); continue; }
        if (underAgain()) continue;
        break;
      }
      if (u.story) {
        nextUnits = queue.slice(1);
        tookBeside = null;
        const r = plateStep(u, t);
        nextUnits = [];
        // (text never waits for a figure (design lead, 15 Dec, the journal float rule: 90% of the short columns on the 8 talks were a sheet ended before a figure, a case or a table
        // that did not fit the room left): the block's heading and words go on here in the columns, its figure opens the next sheet as a band across it at its full size, and
        // the words after it run on (the waiting picture above)
        if (r === 'end') {
          const pieces = u.fallback ?? [], words1 = pieces[0] ? wordsPast(pieces[0], pieces.slice(1)) : undefined;
          const sp = t.runOn && pieces[0] && !fresh() && freeShare() > RUN_ON_SHARE ? headAhead(pieces[0], words1, pieces[0]) : null;
          // (or the sheet ends here, its columns level above the foot)
          if (!sp) { if (!regionEmpty()) balance(); break; }
          after1 = words1!;
          const fr = flow(sp.head, true);
          after1 = null;
          if (fr === sp.head) { if (!regionEmpty()) balance(); break; }
          queue.splice(0, 1, ...(fr === 'ok' ? [] : [fr]), ...pieces.slice(1));
          // (its figure waits for the next sheet's head, a plate with no heading of its own, the words that come next in line beside it (besideMore))
          floated.push({ ...sp.fig, band: headless(u.story) });
          ranAhead.add(blockOf(sp.head));
          if (fr !== 'ok') break;
          continue;
        }
        // (a block that opens the notes and is set in the columns still carries the objectives and the running order: they head its first column)
        if (!r && !aimsOut) { aimsOut = true; queue.splice(0, 1, ...(aims ? [aimsUnit()] : []), ...tocUnit(), ...u.fallback!); continue; }
        // (with the units laid beside its figure after it)
        const took = tookBeside as Took;
        if (r && took) queue.splice(0, queue.length, ...r, ...took.next); else queue.splice(0, 1, ...(r ?? u.fallback!));
        continue;
      }
      const st = t.strip ? stripOf(u, doc) : null;
      if (st) {
        const w = wideStep(st);
        if (w === 'ok') { queue.shift(); continue; }
        if (w === 'end') break;
      }
      // (a panorama that waited for this sheet, or comes where the sheet has room: a band across it, the words after it under it)
      // (where there is no room for it, nothing is laid: the columns go on, and break the block's top between its heading, here, and its picture, which heads the next sheet (split))
      if (panoramaOf(u) && wideStep(u) === 'ok') { queue.shift(); continue; }
      if (wideOf(u)) {
        // (a block whose table or wide picture would stand under columns that cannot end level (a chart alone in one, paper beside it) opens in the column beside instead: its heading
        // and words go on there and the table follows them, in the first band across both columns (Ascites 6, Table 1 under a profile alone in its column, a quarter of the page blank,
        // review item 32, 14 Dec). Only in a version that sets a block in the columns; the sheet's judge picks between them, as a plate's does (tryPlate))
        // (never a panorama: it is its block's picture and heads the sheet it comes to, the words after it under it, not the other way round)
        const moved = t.spill && !u.later && !regionEmpty() ? besideFirst(u, queue) : null;
        if (moved && !balance()) { queue.splice(0, moved.n, ...moved.units); continue; }
        // (a version in which the algorithm waits where the columns above it end 3 lines or more apart: the next block's words fill them, it heads the next sheet (wideWaits))
        if (t.wideWaits && !regionEmpty()) {
          let m = 1;
          while (queue[m] && queue[m]!.from === u.from && queue[m]!.el.matches('p.src')) m++;
          const us = joined(placed), hs = balance() ? colsIn(region).map(held1) : [0];
          relay(us, null);
          const nx = queue[m], runs = !!nx && (ahead(nx, u) || !!headAhead(nx, wordsPast(nx, queue.slice(m + 1)), u));
          if (runs && Math.max(...hs) - Math.min(...hs) >= HOLE_MM) { floated.push(...queue.splice(0, m)); continue; }
        }
        const w = wideStep(u);
        if (w === 'ok') { queue.shift(); continue; }
        // (and where the table has no room left on this sheet: its block's heading and words go on in the columns here, the table opens the next sheet)
        if (w === 'end') {
          if (moved) { queue.splice(0, moved.n, ...moved.units); continue; }
          // (and where the region the table would open is empty (under a band, a chart across the page): its block's heading and words fill it, the table heads the next sheet, as a
          // plate's words run on past its figure (core 12 review, 17 Dec, kind C: carvedilol p10 and ascites p8, the summary's table with no room under the chart across the page, the
          // sheet ended over 66 to 89 mm of blank paper))
          const late = t.spill && !u.later && regionEmpty() && !fresh() ? besideFirst(u, queue) : null;
          if (late) { queue.splice(0, late.n, ...late.units); continue; }
          // (the talk's wide table with no room left here heads the next sheet, its sources line under it, and the review questions after it fill the columns here (design lead ruling C,
          // 14 Dec pm: the table that did not fit ended the sheet over a column half blank, hvpg p12, where-resistance p10))
          let n = 1;
          while (queue[n] && queue[n]!.from === u.from && queue[n]!.el.matches('p.src')) n++;
          if (queue[n] && ahead(queue[n]!, u)) {
            floated.push(...queue.splice(0, n));
            // (where this column holds only the charts that waited for its head, the words that run ahead fill the column before it first, under the words above them, as they would
            // have run on past the waiting chart (runAhead) (core 12 review, 17 Dec, kind C: next-bleed p8, 102 mm blank under the summary's words, the endoscopic view at the head of
            // the column beside, the review questions after it and the table overleaf))
            const prev = col.previousElementSibling as HTMLElement | null, mine = placed.filter((x) => within(x.el, col));
            if (prev && prev.children.length && mine.length && mine.every(floats) && !overCol(prev)) col = prev;
            continue;
          }
          break;
        }
      }
      // (the picture of a figure group: a band across the sheet when its panels are PANEL_MIN_SHARE of the measure there; else it waits for the head of the next sheet while the words after it
      // fill this one, as a textbook floats its figures)
      if (u.band) {
        // (its heading, where the unit carries it, goes across over the band, as a plate's does)
        const kids = kidsOf(u.el), at = kids.findIndex((k) => k.matches('figure.fig.group')), headed = at > 0;
        const own: Story = { ...u.band, ...(headed ? {} : { head: [], line: null, eqs: null }), after: [], paras: [], asks: [], lead: false, hero: !!u.band.group || u.band.hero };
        // (the words after it go on beside the picture where it is set with room beside it, as beside a plate; its Sources line first (L3))
        const src = tailOf(u);
        nextUnits = [...src, ...queue.slice(1)];
        tookBeside = null;
        const set = tryPlate(own, t);
        nextUnits = [];
        if (set) {
          const took = tookBeside as Took;
          queue.splice(0, took ? queue.length : 1, ...(took ? took.next : src));
          continue;
        }
        if (!(fresh() && !bandsOf(sheet).length)) {
          // (the picture waits for the next sheet's head; its heading stays here, the block's words under it, so no words print ahead of their heading)
          if (headed) {
            const part = (ks: HTMLElement[], cont: boolean): HTMLElement => {
              const e = u.el.cloneNode(false) as HTMLElement;
              e.append(...ks.map((k) => k.cloneNode(true) as HTMLElement));
              if (cont) e.classList.add('cont');
              return e;
            };
            const pic: Unit = { ...u, el: part(kids.slice(at), true), first: false, goesOn: true };
            queue[0] = { ...u, el: part(kids.slice(0, at), u.el.classList.contains('cont')), band: undefined, last: false, tail: undefined };
            floated.push(pic);
            continue;
          }
          floated.push(queue.shift()!);
          continue;
        }
      }
      const after = queue[1];
      // (words of the block come next: its background, its question, or what is on screen (a case is words): the journal rule, a figure that does not fit the rest of the column goes
      // to the next column's head and these words fill the room under its heading (his ask, 14 Dec pm: half-empty columns before a figure that did not fit, dozens of pages))
      // (and past the block's chart or figure that follows: the heading's figure waits for the next column's head with the chart behind it, in their order, and the words fill
      // under the heading (design lead ruling B, 14 Dec pm: a figure too tall for the foot, then a chart, left the foot blank, next-bleed p5))
      let j = 1;
      while (queue[j] && queue[j]!.from === u.from && !queue[j]!.story && floats(queue[j]!)) j++;
      const words1 = queue[j];
      wordsNext = !!words1 && words1.from === u.from && !words1.story && texty(words1);
      after1 = wordsNext ? words1! : after ?? null;
      const r = flow(u, true);
      wordsNext = false;
      after1 = null;
      if (r === 'ok') { queue.shift(); continue; }
      // (a chart of the block above that waits for the next sheet's head leaves the last column's foot to this block's heading and words, as past a waiting picture: ten-years p9, 86 mm blank)
      if (r === u && held.length && !floated.length && !!words1 && words1.from === u.from && !words1.story && texty(words1) && held[0]!.from !== u.from && ahead(u, held[0]!)
        && !classed(u.el, 'aims') && !classed(u.el, 'rail') && freeShare() > RUN_ON_SHARE) { floated.push(...held); held = []; continue; }
      // (a figure or chart taller than any column left on the sheet waits for the next sheet's head, and what follows runs on here ahead of it: the next block's heading and words,
      // its own figure behind it, so figures keep their order (the journal float rule: text never waits for a figure, design lead 15 Dec; a chart too tall for the region under
      // a group left it blank, 52 mm, Ascites 5, lobule 2))
      // (in an empty region, first set smaller in its first column, down to its names' floor, where that fills the region instead (elastic, design lead rule 3):
      // a chart a few millimetres too tall for the room under a group left all of it blank, outflow 7)
      const w2 = queue[1];
      if (r === u && floats(u) && regionEmpty()) {
        col = region.firstElementChild as HTMLElement;
        put(u);
        const f = u.el.matches('figure.pic') ? u.el : kidsOf(u.el)[0]!;
        if (!over() || elastic(f, () => !over())) { queue.shift(); continue; }
        undo(u);
      }
      // (its own block's words too, a case or a paragraph, never its Sources line: a figure or chart too tall for the room left under a plate heads the next sheet and the words after it
      // fill this one, as a journal's words run on past a figure set overleaf (core 12 review, 17 Dec, kind C: stiffness p3, 79 mm blank under Fig. 3 while the elastography trace waited
      // with the case after it))
      const own = !!w2 && !w2.story && blockOf(w2) === blockOf(u) && ahead(w2, u) && !w2.el.matches('p.src') && texty(w2);
      // (and past the next block's picture that waits too (its group or figure, laid or set to wait in turn as the loop comes to it), so the words after both fill the room: stiffness p3,
      // the elastography trace then the lobule group, both too tall for the 76 mm left, the case after them overleaf)
      const next = !!w2 && !w2.story && blockOf(w2) !== blockOf(u) && (!!w2.band || floats(w2));
      if (r === u && floats(u) && w2 && (((w2.story || ahead(w2, u)) && blockOf(w2) !== blockOf(u)) || own || next)) {
        floated.push(queue.shift()!);
        continue;
      }
      queue[0] = r;
      break;
    }
    // (a figure next in line, too tall for the room left at the sheet's foot, is set smaller there, down to FOOT_FIG_MIN of a column's width, rather than leave that room blank
    // and open the next sheet: the room is blank paper otherwise (owner, 13 Dec: "still some wasted space"))
    // (the notes end while a group's picture waits: it is set under its words here when it fits, ruling A)
    if (!queue.length && floated[0] && underWords(floated[0], t)) {
      // (its Sources line under it, in the columns, where there is room; else it opens the next sheet (L3))
      const src = tailOf(floated.shift()!)[0];
      if (src && flow(src, false) !== 'ok') queue.push(src);
    }
    const nx = held[0] ?? (held.length ? undefined : queue[0]);
    if (nx && !nx.story && !floated.length && footFig(nx)) { if (held[0] === nx) held.shift(); else queue.shift(); }
    const rest = [...floated, ...held, ...queue];
    held = [];
    // (the notes' last sheet ends as a journal page ends: its last columns balanced, level)
    const last = !rest.length;
    if (last && !regionEmpty()) balance();
    // (an empty region left under a plate that reached the sheet's foot is taken away: nothing stands under the plate, so no blank columns are kept there)
    const under = kidsOf(sheet)[kidsOf(sheet).indexOf(region) - 1];
    if (regionEmpty() && regionsOf(sheet).length > 1 && under && (classed(under, 'plate-band') || classed(under, 'wide-band'))) drop(region);
    // (a sheet that kept room for the colophon and does not end the notes gives it back: the next sheet ends them)
    if (rest.length && colo?.parentElement === foot) drop(colo);
    if (!last) { growTall(); growWide(); levelUnderWide(); growNarrow(); }
    const lone = !!rest[0] && !rest[0].story && floats(rest[0]) && !!rest[1]?.story;
    // (whether the sheet holds anything of `q`: a plate, or a unit in its columns. Not read from what is left: a chart that waited heads what is left, the same unit `q` began with,
    // and what is left can be as long as `q` was, so a sheet of two plates passed for empty and its blocks printed again on the next sheet, 13 Dec)
    // (a band across the sheet is laid too: a wide table that fills a sheet on its own was taken for nothing laid, and put again in a column, cut off at its foot (model, gastric-varices
    // on the iPhone sheet, 15 Dec))
    const none = laidPlates === 0 && !bandsOf(sheet).some((b) => classed(b, 'wide-band')) && regionsOf(sheet).every((r) => colsIn(r).every((c) => !c.children.length));
    // (a figure or chart that goes overleaf while its block's words or heading print here: it would print a page from its section, Landmark trials 3, instruments, 14 Dec)
    const here = new Set(regionsOf(sheet).flatMap((r) => colsIn(r)).flatMap((c) => kidsOf(c)).map((f) => fromOf.get(f)).filter((x): x is HTMLElement => !!x));
    const gone = (u: Unit): boolean => !u.story && !!u.from && floats(u) && here.has(u.from);
    const parted = rest.filter(gone).length;
    // (those at the head of what is left, of the block this sheet ends in: they open the page turned to)
    const lastFrom = rest[0]?.from;
    let overleaf = 0;
    while (overleaf < rest.length && gone(rest[overleaf]!) && rest[overleaf]!.from === lastFrom) overleaf++;
    const leadless = kept === 0 && !sheet.querySelector('p.lead');
    // (a wide algorithm left in a column, scaled to it: the band ones keep their natural size)
    const squeezed = regionsOf(sheet).flatMap((r) => colsIn(r)).flatMap((c) => kidsOf(c))
      .filter((k) => k.matches('figure.pic.wide') || !!kidsOf(k).at(-1)?.matches('figure.pic.wide')).length;
    const marks = { empty: emptyShare(last), shrunk, spilled, stranded: !last && stranded(), lone, aimsOff, holes, none, parted, overleaf, leadless, squeezed, give: giveWant, crowded: crowdedBeside };
    return { rest, marks };
  };

  return {
    /** Lays every sheet: each in the versions of TRIES (stopping at the first that is good enough), the best one kept. */
    *run(units: readonly Unit[]): Generator<void, void> {
      // (notes that do not open on a figure: the objectives and the running order head the first column)
      const first = !units[0]?.story && !aimsOut;
      const q0: Unit[] = first ? [...(aims ? [aimsUnit()] : []), ...tocUnit(), ...units] : [...units];
      if (first) aimsOut = true;
      /** What each kept sheet started from, so the sheets from one of them on can be laid again. */
      const log: { q: Unit[]; aims: boolean; plates: number; t: Try; laid: number; left: string; score: number; alts: SheetPlan['alts'] }[] = [];
      /** Lays sheets from `q` until the notes end: the first in the versions of `tries`, the rest in TRIES, or each in the version `replay` names. */
      function* pass(q: Unit[], tries: readonly Try[], replay: Try[] = []): Generator<void, void> {
        for (let guard = 0; q.length && guard < 400; guard++) {
          const aimsBefore = aimsOut, platesBefore = plates, fixed = replay[guard];
          let best: { t: Try; score: number } | null = null, got: { rest: Unit[]; marks?: SheetMarks } | null = null, onPage = false;
          // (what each version laid read of itself: a version that agrees with one laid on all of that, and on nothing else, would lay the sheet just as it did, so it is not laid, notes-knobs.ts)
          const laidTries: { t: Try; used: ReadonlySet<keyof Try> }[] = [];
          const todo: Try[] = [...(fixed ? [fixed] : guard === 0 && !o.rule?.wide ? tries : o.rule?.wide ? WIDE_TRIES : TRIES)];
          let firstPlates = -1;
          const tried: SheetPlan['alts'] = [];
          for (let ti = 0; ti < todo.length; ti++) {
            const t = todo[ti]!;
            // (the strip versions only where a chart that carries a strip is near: elsewhere they lay the sheet as the version before them did)
            if (t.strip && !fixed && !q.slice(0, STRIP_LOOK).some(strippable)) continue;
            if (!fixed && laidTries.some((l) => sameOn(l.t, t, l.used))) continue;
            aimsOut = aimsBefore;
            const watch = watched(t);
            const r = yield* laySheet(q, watch.probe);
            laidTries.push({ t, used: watch.used });
            // (a version that sets a plate's block in the columns, its figure smaller, is not one the Sources line's move may buy: srcUp keeps the plates the first version laid)
            const lp = laidPlates;
            if (firstPlates < 0) firstPlates = lp;
            // (a heading that missed a short column's foot by a few mm: this version again with the page-wide pictures that much lower (Try.give))
            if (r.marks.give && !t.give && !fixed) todo.splice(ti + 1, 0, { ...t, give: Math.ceil((r.marks.give + 0.6) * 10) / 10 });
            // (a version that places nothing is never kept while another places something)
            const s = sheetScore(r.marks) + (r.marks.none ? 10 : 0) + (t.srcUp && lp < firstPlates ? 10 : 0);
            tried.push({ t, score: s, left: leftOf(r.rest) });
            if (!best || s < best.score - (o.rule?.noise ?? 1e-6)) { best = { t, score: s }; got = r; }
            if (s <= GOOD_ENOUGH || fixed) { onPage = true; break; }
            drop(sheet);
          }
          // (the kept version is laid again, unless it is the one on the page now)
          if (!onPage) { aimsOut = aimsBefore; got = yield* laySheet(q, best!.t); }
          // (the sheet that ends the notes takes the colophon in its foot; when that runs it over, the sheet is laid again keeping room for it, and what no longer fits goes on)
          if (colo && !got!.rest.length && colo.parentElement !== foot) {
            foot.insertBefore(colo, foot.firstElementChild);
            if (sheetOver()) { drop(sheet); aimsOut = aimsBefore; got = yield* laySheet(q, best!.t, true); }
          }
          const keptT = best!.t, keptLeft = tried.find((x) => x.t === keptT)?.left ?? '';
          log.push({ q, aims: aimsBefore, plates: platesBefore, t: keptT, laid: laidPlates, left: keptLeft, score: best!.score, alts: tried.filter((x) => x.t !== keptT) });
          plates += laidPlates;
          kept++;
          o.watch?.sheet?.(kept);
          if (o.rule) o.rule.score += best!.score;
          // (a sheet that placed nothing at all still moves on: its first unit stands alone on it, so nothing loops)
          if (got!.marks?.none) { put(q[0]!); got = { rest: q.slice(1) }; }
          q = got!.rest;
          // (page 1's running order that found no room there opens page 2, at the head of its first column, before what is left of block 1 (design lead, 14 Dec pm))
          const r = kept === 1 ? q.findIndex((u) => classed(u.el, 'rail')) : -1;
          if (r > 0) q = [q[r]!, ...q.slice(0, r), ...q.slice(r + 1)];
        }
      };
      yield* pass(q0, TRIES, [...(o.replay ?? [])]);
      yield* tailPlates();
      o.plan = log.map((x) => ({ t: x.t, left: x.left, score: x.score, alts: x.alts }));
      /** A last sheet that would hold a few lines: the sheets from one of the last with a plate laid again tighter (below). */
      function* tailPlates(): Generator<void, void> {
      // (a last sheet that would hold a few lines (a question and the foot): one of the last TAIL_CANDS sheets with a plate is laid again in a tighter version (TAIL_TRIES: its short
      // blocks in the columns, or its figure smaller), the sheets after it in the versions they had, so what follows moves up and the notes end a sheet sooner; kept only when they do,
      // else the sheets are laid again as they were. Magazine review 13 Dec: no page is left near blank)
      const n0 = log.length;
      if (n0 < 2 || sheetFill(kidsOf(host).at(-1)!) >= TAIL_FILL) return;
      const all = log.slice(), cands = all.flatMap((x, i) => (x.laid > 0 && i < n0 - 1 ? [i] : [])).slice(-TAIL_CANDS).reverse();
      if (!cands.length) return;
      const back = (j: number): void => {
        for (const sh of kidsOf(host).slice(j)) drop(sh);
        log.length = j; kept = j; plates = all[j]!.plates; aimsOut = all[j]!.aims;
      };
      for (const j of cands) {
        for (const t of TAIL_TRIES) {
          back(j);
          yield* pass(all[j]!.q, [t], [t, ...all.slice(j + 1).map((x) => x.t)]);
          if (log.length < n0) return;
        }
      }
      const j = cands.at(-1)!;
      back(j);
      yield* pass(all[j]!.q, TRIES, all.slice(j).map((x) => x.t));
      }
    },
  };
}

/** Packs units into sheets inside a copy of `scope` shown off screen (so nothing moves on screen while it is measured, and the copy carries the classes and the box the sheets
 *  are styled by), numbers the pages, and returns the host holding the sheets. */
function* lay(doc: Document, scope: HTMLElement, band: HTMLElement | null, units: Unit[], n: number, o: SheetsOf, colophon: HTMLElement | null = null): Generator<void, HTMLElement> {
  const probe = doc.createElement('section');
  probe.className = `${scope.className} paged`;
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;display:block;';
  boxVars(probe, o.box);
  const host = doc.createElement('div');
  host.className = 'sheets';
  probe.append(host);
  doc.body.append(probe);
  // (the objectives leave the opening: page 1 opens with the title, the standfirst and the first block's figure, and they follow under it; his pick, 13 Dec, "Figure first")
  // (and the running order, which follows the opening block's words: the samples he approved, 14 Dec)
  const aims = band ? elKids(band).find((k) => hasCls(k, 'aims')) ?? null : null, toc = band ? elKids(band).find((k) => hasCls(k, 'rail')) ?? null : null;
  // (both leave the opening in the hidden copy the sheets are laid in, before any sheet is shown, as the plan that held them did)
  for (const k of [aims, toc]) k?.remove();
  yield* composer(doc, host, band, n, o, aims, colophon, toc).run(units);
  const sheets = elKids(host);
  // (the folio: the page's number, then the talk's title, as a magazine's)
  sheets.forEach((sh, i) => {
    const f = elKids(sh).find((k) => hasCls(k, 'sheet-foot')), no = doc.createElement('b'), title = doc.createElement('span');
    no.textContent = String(i + 1);
    title.textContent = o.head ?? '';
    f?.lastElementChild?.replaceChildren(no, title);
  });
  finMark(host);
  yield;
  // (the running order's pages and the chapter review's scale: notes-end.ts)
  finishSheets(host);
  yield;
  // (final fill pass on every sheet but the last: grow plates, column bleeds and narrow figures into remaining empty space without changing pagination)
  fillSheets(host, o.box);
  yield;
  growAll(host);
  yield;
  // (each column's foot shared out between its gaps, so the columns end level at the sheet's foot: notes-feather.ts)
  featherSheets(host);
  const sheets2 = elKids(host);
  const measured = sheets2.map((sh, i) => sheetBlank(sh, o.box, i === sheets2.length - 1, readMetric));
  o.blanks = measured.map((m) => m.blank);
  o.fill = measured.at(-1)?.fill ?? 1;
  probe.remove();
  return host;
}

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

/**
 * Post-layout final fill pass across every non-last sheet in `host`: measures empty area on each finished sheet and grows plates, column figures (into outer bleed), and narrow figures into the
 * remaining room without ever changing pagination or adding a page. Runs before `growAll` so labels are placed at final grown sizes and bleed cuts.
 */
export function fillSheets(host: HTMLElement, box: Box): void {
  const page = roomOf(box), colW = colOf(page.w);
  const px = (e: HTMLElement, k: 'offsetHeight' | 'clientHeight' | 'clientWidth'): number => readMetric(e, k);
  const hOf = (e: HTMLElement): number => pxMm(readMetric(e, 'offsetHeight'));
  const held1 = (c: HTMLElement): number => elKids(c).reduce((a, k) => a + hOf(k), 0);
  const overCol = (c: HTMLElement): boolean => readMetric(c, 'scrollHeight') > readMetric(c, 'clientHeight') + 0.5;
  const sheetOver = (sh: HTMLElement): boolean => elKids(sh).filter((k) => hasCls(k, 'cols')).some((r) => elKids(r).some(overCol))
    || readMetric(sh, 'scrollHeight') > readMetric(sh, 'clientHeight') + 0.5;
  const findSvg = (e: HTMLElement): HTMLElement | null => (e.tagName.toLowerCase() === 'svg' ? e : elKids(e).map(findSvg).find(Boolean) ?? null);
  const hasCase = (e: HTMLElement): boolean => hasCls(e, 'case') || elKids(e).some(hasCase);
  const walkFigs = (e: HTMLElement): HTMLElement[] => (e.tagName.toLowerCase() === 'figure' && hasCls(e, 'fig') && !hasCls(e, 'group') ? [e] : elKids(e).flatMap(walkFigs));

  const tallAlts = (svg: HTMLElement): string[] => {
    try { const a = JSON.parse(svg.getAttribute('data-tall') ?? '[]') as unknown; return Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : []; } catch { return []; }
  };
  const picsIn = (e: HTMLElement): HTMLElement[] => (e.tagName.toLowerCase() === 'figure' && hasCls(e, 'pic') && !hasCls(e, 'wide') ? [e] : elKids(e).flatMap(picsIn));
  const textsIn = (e: HTMLElement): HTMLElement[] => (hasCls(e, 'plate-text') ? [e] : elKids(e).flatMap(textsIn));
  /** A chart drawn taller (`data-tall`) in a column or beside a plate's words takes the blank under it, the sheet and its foot kept (docs/decisions.md, 17 Dec). */
  const growTallPics = (sh: HTMLElement): boolean => {
    let grew = false;
    const foot = elKids(sh).find((k) => hasCls(k, 'sheet-foot')), ft0 = foot ? readMetric(foot, 'offsetTop') : 0;
    const areas: { at: HTMLElement; whole: () => boolean }[] = [];
    for (const b of elKids(sh)) {
      if (hasCls(b, 'cols')) for (const c of elKids(b)) areas.push({ at: c, whole: () => !overCol(c) });
      else if (hasCls(b, 'plate-band')) for (const t of textsIn(b)) {
        const body = t.parentElement, h0 = body ? hOf(body) : 0;
        if (body) areas.push({ at: t, whole: () => hOf(body) <= h0 + 0.5 });
      }
    }
    for (const { at, whole } of areas) {
      for (const f of picsIn(at).reverse()) {
        const now = findSvg(f), alts = now ? tallAlts(now) : [];
        if (!now || !alts.length) continue;
        const h0 = hOf(f);
        for (let k = alts.length - 1; k >= 0; k--) {
          const tmp = f.ownerDocument.createElement('div');
          tmp.innerHTML = alts[k]!;
          const next = tmp.firstElementChild;
          if (!next) continue;
          now.replaceWith(next);
          if (hOf(f) > h0 + 1 && whole() && !sheetOver(sh) && (!foot || readMetric(foot, 'offsetTop') <= ft0 + 0.5)) { grew = true; break; }
          next.replaceWith(now);
        }
      }
    }
    return grew;
  };

  for (const sh of elKids(host).slice(0, -1)) {
    centreLoneIn(sh, colW, () => sheetOver(sh));
    for (let pass = 0; pass < 4; pass++) {
      let changed = false;
      // 1. Grow plate bands into page foot, tightened slack columns, or beside-plate blank space.
      const platesOn = elKids(sh).filter((b) => hasCls(b, 'plate-band'));
      if (platesOn.length) {
        const tightened: { r: HTMLElement; was: string }[] = [];
        for (const r of elKids(sh).filter((k) => hasCls(k, 'cols'))) {
          const rh = pxMm(readMetric(r, 'clientHeight')), maxH = Math.max(0, ...elKids(r).map(held1));
          if (rh - maxH > 2) { tightened.push({ r, was: r.style.height }); r.style.height = `${(maxH + 0.8).toFixed(2)}mm`; }
        }
        let plateGrew = false;
        for (const b of platesOn) {
          const plate = elKids(b).find((k) => hasCls(k, 'plate')), body = plate ? elKids(plate).find((k) => hasCls(k, 'plate-body')) : undefined;
          const fig = body ? elKids(body).find((k) => hasCls(k, 'fig')) : undefined, text = body ? elKids(body).find((k) => hasCls(k, 'plate-text')) : undefined;
          if (!plate || !body || !fig) continue;
          const fw = parseFloat(body.style.getPropertyValue('--fw')) || 0, fh = parseFloat(body.style.getPropertyValue('--fh')) || 0;
          if (!(fw > 0) || !(fh > 0)) continue;
          const bleed = Number(body.getAttribute('data-bleed')) || 0, isGroup = hasCls(fig, 'group');
          let ar = 0;
          if (isGroup) ar = Number(fig.getAttribute('data-aspect')) || 1.5;
          else {
            const vb = (findSvg(fig)?.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
            if (vb.length === 4 && vb[2]! > 0 && vb[3]! > 0) ar = vb[2]! / vb[3]!;
          }
          if (!(ar > 0)) continue;
          const capH = Math.max(0, fh - fw / ar);
          const wordsEls = text ? elKids(text).filter((k) => !hasCls(k, 'plate-sp')) : [];
          const cur = sheetBlank(sh, box, false, px, false);
          if (!wordsEls.length) {
            // (a figure with no words beside it may spread past the type area only over strips it leaves free of its drawing, at most BLEED_MAX_MM each side, so nothing it draws reaches
            // the paper's edge: a bled plate keeps the bleed it was given, a plate at the centre may bleed at both sides by what both of its sides leave free (17 Dec, kind B, his Safari PDFs))
            const sv = isGroup ? undefined : findSvg(fig) ?? undefined;
            const bothRoom = (w: number): number => Math.min(bleedRoom(freeEdge(sv, 'l'), w), bleedRoom(freeEdge(sv, 'r'), w));
            const symCap = isGroup ? page.w : bleed ? page.w + bleed : page.w + 2 * BLEED_MAX_MM;
            const targetW = Math.min(symCap, Math.max(fw, (fh + cur.foot - capH) * ar));
            if (targetW <= fw + 1) continue;
            const wasFw = body.style.getPropertyValue('--fw'), wasFh = body.style.getPropertyValue('--fh'), wasFx = body.style.getPropertyValue('--fx');
            const wasBls = body.style.getPropertyValue('--bl-s'), wasBoth = body.getAttribute('data-bleed-both');
            let hit = false;
            for (let w = targetW; w > fw + 1; w -= GROW_MM) {
              const newFh = w / ar + capH;
              body.style.setProperty('--fw', `${w.toFixed(2)}mm`);
              body.style.setProperty('--fh', `${newFh.toFixed(2)}mm`);
              if (w > page.w + 0.5 && !bleed && (w - page.w) / 2 > bothRoom(w) + 1e-6) continue;
              if (w > page.w + 0.5 && !bleed) {
                const bls = (w - page.w) / 2;
                body.style.setProperty('--bl-s', `${bls.toFixed(2)}mm`);
                body.setAttribute('data-bleed-both', bls.toFixed(2));
              } else {
                body.style.removeProperty('--bl-s');
                body.removeAttribute('data-bleed-both');
                if (hasCls(plate, 'at-c')) body.style.setProperty('--fx', `${Math.max(0, (page.w - w) / 2).toFixed(2)}mm`);
              }
              const realH = hOf(fig);
              if (realH > newFh + 0.3) body.style.setProperty('--fh', `${(realH + 0.2).toFixed(2)}mm`);
              const fhNow = parseFloat(body.style.getPropertyValue('--fh')) || newFh;
              if (!sheetOver(sh) && sheetBlank(sh, box, false, px, false).fill <= 1 + 0.5 / page.h && hOf(fig) <= fhNow + 0.5) { hit = true; break; }
            }
            if (hit) { plateGrew = true; changed = true; }
            else {
              body.style.setProperty('--fw', wasFw);
              body.style.setProperty('--fh', wasFh);
              if (wasFx) body.style.setProperty('--fx', wasFx);
              if (wasBls) body.style.setProperty('--bl-s', wasBls); else body.style.removeProperty('--bl-s');
              if (wasBoth != null) body.setAttribute('data-bleed-both', wasBoth); else body.removeAttribute('data-bleed-both');
            }
          } else if (text && !hasCase(text) && (cur.foot > 2 || (cur.why['beside a plate'] ?? 0) > 0.02)) {
            const maxW = Math.min(SIDE_W_SHARE * page.w + bleed, page.w + bleed - 52);
            if (maxW <= fw + 1) continue;
            const sps = elKids(text).filter((k) => hasCls(k, 'plate-sp'));
            const origSp = sps.map((sp) => {
              const w0 = Number(sp.getAttribute('data-w')) || 0;
              const swNum = parseFloat(sp.style.width) || 0;
              return { sp, w: w0, h: Number(sp.getAttribute('data-h')) || 0, sw: sp.style.width, sh: sp.style.height, dcExtra: Math.max(0, swNum - w0) };
            });
            const wasFw = body.style.getPropertyValue('--fw'), wasFh = body.style.getPropertyValue('--fh');
            const wasDcX = body.style.getPropertyValue('--dc-x');
            let hit = false;
            for (let w = maxW; w > fw + 1; w -= GROW_MM) {
              const sc = w / fw, newFh = w / ar + capH;
              body.style.setProperty('--fw', `${w.toFixed(2)}mm`);
              body.style.setProperty('--fh', `${newFh.toFixed(2)}mm`);
              let firstNw: number | null = null;
              for (const o0 of origSp) {
                const nw = Math.max(0, (o0.w + bleed) * sc - bleed), nh = o0.h * sc;
                if (firstNw === null && o0.dcExtra > 0) firstNw = nw;
                o0.sp.setAttribute('data-w', nw.toFixed(2));
                o0.sp.setAttribute('data-h', nh.toFixed(2));
                o0.sp.style.width = `${(nw + o0.dcExtra).toFixed(2)}mm`;
                o0.sp.style.height = `${nh.toFixed(2)}mm`;
              }
              if (wasDcX && firstNw !== null) body.style.setProperty('--dc-x', `${firstNw.toFixed(2)}mm`);
              const realH = hOf(fig);
              if (realH > newFh + 0.3) body.style.setProperty('--fh', `${(realH + 0.2).toFixed(2)}mm`);
              const fhNow = parseFloat(body.style.getPropertyValue('--fh')) || newFh;
              const next = sheetBlank(sh, box, false, px, false);
              if (!sheetOver(sh) && next.fill <= 1 + 0.5 / page.h && hOf(body) <= fhNow + 0.5 && hOf(fig) <= fhNow + 0.5 && next.blank < cur.blank - 0.002) { hit = true; break; }
            }
            if (hit) { plateGrew = true; changed = true; }
            else {
              body.style.setProperty('--fw', wasFw);
              body.style.setProperty('--fh', wasFh);
              if (wasDcX) body.style.setProperty('--dc-x', wasDcX);
              for (const o0 of origSp) {
                o0.sp.setAttribute('data-w', o0.w.toFixed(2));
                o0.sp.setAttribute('data-h', o0.h.toFixed(2));
                o0.sp.style.width = o0.sw;
                o0.sp.style.height = o0.sh;
              }
            }
          }
        }
        if (!plateGrew) for (const t0 of tightened) t0.r.style.height = t0.was;
      }
      // 2. Grow narrow column figures back and bleed outer-column figures into the margin.
      let colGrew = false;
      const lastR = elKids(sh).filter((k) => hasCls(k, 'cols')).at(-1);
      const locked = lastR && lastR.style.height && sheetBlank(sh, box, false, px, false).foot > 2 ? lastR.style.height : '';
      if (locked && lastR) lastR.style.height = '';
      growNarrowIn(sh, colW, () => { colGrew = true; });
      for (const r of elKids(sh).filter((k) => hasCls(k, 'cols'))) {
        const cs = elKids(r);
        cs.forEach((c, ci) => {
          if (ci > 0 && ci < cs.length - 1) return;
          const side: 'l' | 'r' = ci === 0 ? 'l' : 'r';
          if (pxMm(readMetric(r, 'clientHeight')) - held1(c) <= 2) return;
          for (const f of walkFigs(c).reverse()) {
            if (f.getAttribute('data-bleed-side')) continue;
            const maxBl = Math.min(COLUMN_BLEED_MM, bleedOf(freeEdge(findSvg(f) ?? undefined, side), colW));
            if (!(maxBl >= 2)) continue;
            const prev = { bl: f.style.getPropertyValue('--bl'), attr: f.getAttribute('data-bleed'), side: f.getAttribute('data-bleed-side') };
            let hit = 0;
            for (let bl = maxBl; bl >= 2; bl -= GROW_MM) {
              f.style.setProperty('--bl', `${bl.toFixed(2)}mm`);
              f.setAttribute('data-bleed', bl.toFixed(2));
              f.setAttribute('data-bleed-side', side);
              if (!overCol(c) && !sheetOver(sh) && sheetBlank(sh, box, false, px, false).fill <= 1 + 0.5 / page.h) { hit = bl; break; }
            }
            if (hit > 0) colGrew = true;
            else {
              if (prev.bl) f.style.setProperty('--bl', prev.bl); else f.style.removeProperty('--bl');
              if (prev.attr != null) f.setAttribute('data-bleed', prev.attr); else f.removeAttribute('data-bleed');
              if (prev.side != null) f.setAttribute('data-bleed-side', prev.side); else f.removeAttribute('data-bleed-side');
            }
          }
        });
      }
      if (growTallPics(sh)) colGrew = true;
      if (colGrew) changed = true;
      else if (locked && lastR) lastR.style.height = locked;
      if (!changed) break;
    }
    plateAloneIn(sh, () => sheetOver(sh));
  }
}

/** A sheet that holds one plate and no words, its figure already as large as the measure allows, stands in the middle of the type area, not over a blank foot (decisions.md). */
export function plateAloneIn(sheet: HTMLElement, over: () => boolean): void {
  const kids = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[], has = (e: Element, c: string): boolean => (e.getAttribute('class') ?? '').split(' ').includes(c);
  const body = kids(sheet).filter((k) => !has(k, 'sheet-head') && !has(k, 'sheet-foot') && !(has(k, 'cols') && kids(k).every((c) => !c.children.length)));
  const b = body[0];
  if (body.length !== 1 || !b || !has(b, 'plate-band') || has(b, 'at-foot')) return;
  const deep = (e: HTMLElement): HTMLElement[] => [e, ...kids(e).flatMap(deep)];
  if (deep(b).some((e) => has(e, 'plate-text') && kids(e).some((k) => !has(k, 'plate-sp')))) return;
  const head = kids(sheet).find((k) => has(k, 'sheet-head')), foot = kids(sheet).find((k) => has(k, 'sheet-foot')), fig = deep(b).find((e) => e.tagName.toLowerCase() === 'figure');
  const pb = fig?.parentElement;
  if (!head || !foot || !fig || !pb) return;
  const top = (e: HTMLElement): number => readPlace(e).top, inkTop = top(pb) + top(fig), inkEnd = inkTop + readMetric(fig, 'offsetHeight');
  const shift = (top(foot) - inkEnd - (inkTop - top(head) - readMetric(head, 'offsetHeight'))) / 2;
  if (!(shift > 2)) return;
  b.style.setProperty('margin-top', `${pxMm(shift).toFixed(2)}mm`);
  if (over()) b.style.removeProperty('margin-top'); else sheet.classList.add('plate-page');
}

/** The article's last paragraph of background ends with the end mark (marks: its shell `data-fin`; a journal closes a feature with a small square): the last such paragraph laid. */
function finMark(root: HTMLElement): void {
  let last: HTMLElement | null = null;
  const walk = (e: HTMLElement, fin: boolean, say: boolean): void => {
    for (const k of elKids(e)) {
      const f = fin || k.getAttribute('data-fin') != null, s = say || hasCls(k, 'say');
      if (f && s && k.tagName.toLowerCase() === 'p') last = k;
      walk(k, f, s);
    }
  };
  walk(root, false, false);
  if (last) (last as HTMLElement).className = `${(last as HTMLElement).className} fin`.trim();
}

const pxMm = (px: number): number => (px * 25.4) / 96;
const elKids = (e: Element): HTMLElement[] => Array.from(e.children) as HTMLElement[];
// (an svg element's className is not a string: its class attribute is read instead)
const hasCls = (e: Element, cls: string): boolean => (typeof e.className === 'string' ? e.className : (e.getAttribute('class') ?? '')).split(' ').includes(cls);
/** How far a plate's figure lets a name reach, mm from the figure's left, down its height: the floats its words start beside (notes-wrap.ts plateEls), less a millimetre of air. */
function wordsEdge(body: HTMLElement): { top: number; h: number; w: number; r: boolean }[] {
  const text = elKids(body).find((k) => hasCls(k, 'plate-text')), bleed = Number(body.getAttribute('data-bleed')) || 0;
  let at = 0;
  return (text ? elKids(text).filter((k) => hasCls(k, 'plate-sp')) : []).map((sp) => {
    const h = Number(sp.getAttribute('data-h')) || 0, top = at;
    at += h;
    // (a name keeps AIR_MM from the words, as the drawing does: it never reaches past the outline the words are laid against)
    return { top, h, w: Number(sp.getAttribute('data-w')) + bleed - AIR_MM, r: hasCls(sp, 'r') };
  });
}
/** The words of the sheet a figure prints on, without any figure's own names: a name they mention is never left off the figure (figures/names-dom.ts unfit). */
function pageWords(fig: Element, seen: Map<Element, string>): string {
  let sheet: Element | null = fig;
  while (sheet && !hasCls(sheet, 'sheet')) sheet = sheet.parentElement;
  if (!sheet) return '';
  const had = seen.get(sheet);
  if (had != null) return had;
  let said = sheet.textContent ?? '';
  const strip = (e: Element): void => {
    if (e.tagName.toLowerCase() !== 'svg') { elKids(e).forEach(strip); return; }
    const t = e.textContent ?? '';
    if (t) said = said.replace(t, ' ');
  };
  strip(sheet);
  seen.set(sheet, said);
  return said;
}
/** How far a figure runs past the type area, mm, at the side it bleeds: a plate's (plateEls `data-bleed` on its body: a plate at the right bleeds right, any other left), or any figure that
 *  says it itself (`data-bleed` mm and `data-bleed-side` l or r on its `figure.fig`: a column figure grown past its outer column into the margin, COLUMN_BLEED_MM). None otherwise. */
export function bledCut(el: Element | null | undefined): Cut {
  if (!el) return NO_CUT;
  const own = el.getAttribute('data-bleed-side');
  if (own === 'l' || own === 'r') {
    const b = Number(el.getAttribute('data-bleed')) || 0;
    return b > 0 ? (own === 'r' ? { l: 0, r: b } : { l: b, r: 0 }) : NO_CUT;
  }
  const both = hasCls(el, 'plate-body') ? Number(el.getAttribute('data-bleed-both')) || 0 : 0;
  if (both > 0) return { l: both, r: both };
  const bl = hasCls(el, 'plate-body') ? Number(el.getAttribute('data-bleed')) || 0 : 0;
  if (!(bl > 0)) return NO_CUT;
  return el.parentElement && hasCls(el.parentElement, 'at-r') ? { l: 0, r: bl } : { l: bl, r: 0 };
}
/** Every figure's names grown toward a print size now that its printed width is known (grow.ts; the outside reviews, 13 Dec: names printed at 2.5 to 3.9 pt). Beside a plate's words a name
 *  never reaches past where the words start: the figure's right on a plate at the left, its left on one at the right. */
function growAll(root: HTMLElement, seen = new Map<Element, string>()): void {
  for (const k of elKids(root)) {
    if (!hasCls(k, 'fig-pic')) { growAll(k, seen); continue; }
    const svg = elKids(k)[0], figMm = pxMm(readMetric(k, 'clientWidth'));
    const body = k.parentElement?.parentElement, edge = body && hasCls(body, 'plate-body') ? wordsEdge(body) : [];
    const beside = (y0: number, y1: number): { w: number; r: boolean }[] => edge.filter((e) => e.top < y1 && e.top + e.h > y0);
    // (a figure that says its own bleed (a column figure grown past its column) is read before its plate's)
    const cut = k.parentElement?.getAttribute('data-bleed-side') ? bledCut(k.parentElement) : bledCut(body);
    if (svg) {
      layNames(svg, figMm, (y0, y1) => Math.min(figMm, ...beside(y0, y1).filter((e) => !e.r).map((e) => e.w)),
        (y0, y1) => Math.max(0, ...beside(y0, y1).filter((e) => e.r).map((e) => figMm - e.w)), pageWords(k, seen), PRINT_STAY, cut);
    }
  }
}

/** Each chart set to what it draws (the approved samples, 14 Dec: no empty band under a chart): its box cut to its drawing, read once while the notes stand laid out as one page, before
 *  they are measured into sheets. A box that already fits is left as it is; where the drawing cannot be read (no layout), nothing changes. */
function trimCharts(root: HTMLElement): void {
  for (const k of elKids(root)) {
    if (k.tagName.toLowerCase() !== 'svg') { trimCharts(k); continue; }
    // (an arrow of a table's cell or legend (notes-table.ts ARROW_PATH) is no chart: its box is its drawing, and cut with air round it it printed at 0.7 of its size)
    if (!k.closest('figure.pic') || k.closest('table') || k.classList.contains('ar')) continue;
    const vb = (k.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number), read = (k as Element & { getBBox?: () => { x: number; y: number; width: number; height: number } }).getBBox;
    if (vb.length !== 4 || vb.some((v) => !Number.isFinite(v)) || !read) continue;
    const bb = read.call(k);
    if (!(bb.height > 0)) continue;
    // (the box is rounded: drawing that reaches an edge is given CHART_PAD of air there, so the corner radius never cuts it; the bottom keeps TRIM_AIR or the pad, the more)
    const x0 = Math.min(vb[0]!, bb.x - CHART_PAD), x1 = Math.max(vb[0]! + vb[2]!, bb.x + bb.width + CHART_PAD);
    const top = Math.min(vb[1]!, bb.y - CHART_PAD), bottom = Math.max(bb.y + bb.height + Math.max(TRIM_AIR, CHART_PAD), top + 10);
    const same = x0 >= vb[0]! - 0.5 && x1 <= vb[0]! + vb[2]! + 0.5 && top >= vb[1]! - 0.5 && bottom >= vb[1]! + vb[3]! - 0.5;
    if (same) continue;
    const w = x1 - x0, h = bottom - top;
    k.setAttribute('viewBox', `${x0.toFixed(2)} ${top.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`);
    k.style.setProperty('aspect-ratio', `${w.toFixed(2)} / ${h.toFixed(2)}`);
    k.removeAttribute('height');
  }
}
/** Every lone figure under `root` cut to what it draws and names (notes-wrap.ts trimEmpty), once, before the sheets are laid: the plate path cut its figure when it read it (storyOf, figureOf),
 *  so a figure that printed in a column, or in a piece of a block that goes on, kept the stage's empty bands (HVPG Fig 4 on Letter: 13 mm of paper above and below the lobule, 15 Dec).
 *  The panels of a group are cut together where the group is made (figures/group-crop.ts) and are left as they are. */
export function trimFigures(root: Element): void {
  for (const k of elKids(root)) {
    if (!hasCls(k, 'fig-pic')) { trimFigures(k); continue; }
    const svg = elKids(k)[0];
    if (!hasCls(k, 'gp') && svg && svg.tagName.toLowerCase() === 'svg') trimEmpty(svg);
  }
}
/** The air a drawing that reaches a chart's edge keeps there, in the chart's units: more than a 2.6 mm corner radius cuts from a square corner (about 3.7 of 420 units at a column). */
const CHART_PAD = 4;
/** The air a trimmed chart keeps under its drawing, in its own units. */
const TRIM_AIR = 2;

/** The opening's title takes the size class its sheet's measure gives it (notes-title.ts): the same rule on every paper. */
export function setTitleStep(full: HTMLElement, box: Box): void {
  const cover = full.querySelector<HTMLElement>('.cover'), h1 = cover?.querySelector('h1');
  if (!cover || !h1) return;
  const cls = titleStep(h1.textContent ?? '', roomOf(box).w).trim();
  for (const c of ['long', 'longer']) cover.classList.toggle(c, c === cls);
}

/** Lays the full notes out as sheets of two columns, in place: `full` keeps its id and classes and gains `paged` and the sheets' box; its flowing contents move into the
 *  sheets. Returns the number of sheets. */
export function paginate(doc: Document, full: HTMLElement, o: SheetsOf): number {
  const steps = paginateSteps(doc, full, o);
  let r = steps.next();
  while (!r.done) r = steps.next();
  return r.value;
}
/** The same, in turns: `rest` is awaited at each place the work can stop (between two units of a sheet, between the phases after them; a caller that wants a rest only once a turn is spent
 *  passes `() => turn.due() ? turn.rest() : undefined`), so a page that is drawing and taking taps is
 *  never held for the whole laying, which was one task of 43 s on Lobule (15 Dec: the app froze while the notes PDF was prepared). `rest` is a task of its own (clock/slice.ts). */
export async function paginateIn(doc: Document, full: HTMLElement, o: SheetsOf, rest: () => Promise<void> | void): Promise<number> {
  const steps = paginateSteps(doc, full, o);
  let r = steps.next();
  while (!r.done) { await rest(); r = steps.next(); }
  return r.value;
}
function* paginateSteps(doc: Document, full: HTMLElement, o: SheetsOf): Generator<void, number> {
  // (the pictures' bytes stand aside while the sheets are laid, notes-hold.ts, and come back into the sheets)
  const putBack = holdPictures(full);
  try { return yield* paginateHeld(doc, full, o); } finally { putBack(full); }
}
/** The pictures of an instrument monitor (a caption on the drawing) that carry a taller drawing of themselves (notes-charts.ts `data-tall`). */
const tallMonitors = (e: HTMLElement): HTMLElement[] => elKids(e).flatMap((k) => {
  if (k.tagName.toLowerCase() !== 'svg') return tallMonitors(k);
  return k.getAttribute('data-caption') && k.getAttribute('data-tall') ? [k] : [];
});
/** The blank a page may hold before the repair lays the talk again (the gate's PAGE_BLANK_MAX, tests/budgets.json), the lays a repair may spend, the versions of a sheet it tries in place of the
 *  kept one, and how many sheets back from a page over the limit it looks. A talk with no page over the limit is laid once, as before. */
export const BLANK_AIM = 0.12, REPAIR_LAYS = 20, REPAIR_ALTS = 10, REPAIR_BACK = 4;
/** What is left to lay after a sheet, as a key: two versions of a sheet with the same key lay every sheet after it alike. */
const leftOf = (rest: readonly Unit[]): string => `${rest.length}:${rest[0]?.el.textContent?.length ?? 0}`;
/** The ways a talk still over the limit is laid again, in turn: a key line may stand two lines under its heading, and the sheet judge's noise (a version scoring that much worse may stand). */
const LAY_VARIANTS: readonly { leadHere?: number; wide?: boolean }[] = [{ leadHere: LEAD_HERE_MIN }, { wide: true }, { wide: true, leadHere: LEAD_HERE_MIN }];
/** The pages but the last that are over BLANK_AIM, by index. */
const overOf = (blanks: readonly number[]): number[] => blanks.slice(0, -1).flatMap((b, i) => (b > BLANK_AIM ? [i] : []));
/** Whether one laying stands in place of another: fewer pages over the limit (and sheets, and excess), or the same and a lower sheet score. */
const beats = (a: SheetsOf, b: SheetsOf, aScore: number, bScore: number): boolean => {
  const x = layCost(a.blanks ?? [], a.fill ?? 1), y = layCost(b.blanks ?? [], b.fill ?? 1);
  return x < y - 1e-9 || (x === y && aScore < bScore - 1e-6);
};
/** What a whole laying costs the repair (lower is better): the pages over the limit, then the sheets, then how far over they are. */
const layCost = (blanks: readonly number[], fill: number): number =>
  overOf(blanks).length * 100 + Math.max(0, STUB_AIM - fill) * 20 + blanks.length + overOf(blanks).reduce((a, i) => a + blanks[i]! - BLANK_AIM, 0);
/** The share of its page the last sheet should hold (tests/notes-journal-rules.ts LAST_FILL): a laying that ends on less is dearer by the shortfall, among layings with as many pages over. */
export const STUB_AIM = 0.5;
const wantsRepair = (blanks: readonly number[]): boolean => overOf(blanks).length > 0;
function* paginateHeld(doc: Document, full: HTMLElement, o: SheetsOf): Generator<void, number> {
  trimCharts(full);
  yield;
  // (crowded edge names stand in a column beside their figure before the words are laid against its outline: figures/names-dom.ts)
  columnAll(full, PRINT_STAY);
  // (every figure cut to its drawing and names before anything is laid, wherever it will print: trimFigures)
  trimFigures(full);
  yield;
  // (a copy of the notes as they stand, for laying them again: laying moves the pieces into the sheets)
  const twin = full.cloneNode(true) as HTMLElement, master = full.cloneNode(true) as HTMLElement;
  // (a monitor's tracing drawn taller (data-tall) moves a blank down the talk like any chart: the talk is also laid with the monitors at their size and the better one stands)
  const flat = tallMonitors(twin).length ? twin.cloneNode(true) as HTMLElement : null;
  if (flat) for (const m of tallMonitors(flat)) m.removeAttribute('data-tall');
  const { band, units, colophon } = unitsOf(full);
  setTitleStep(full, o.box);
  const rule: LayRule = { twoLine: true, fired: 0, score: 0 };
  const o1: SheetsOf = { ...o, rule };
  let lays = 0;
  // (each laying after the first only makes the pages fuller: it runs while the watcher can spare the time, LayWatch)
  const more = (): boolean => { if (o.watch?.spare && !o.watch.spare()) return false; o.watch?.laying?.(++lays, 'better'); return true; };
  o.watch?.laying?.(0, 'first');
  let host = yield* lay(doc, full, band, units, 2, o1, colophon), used = rule, won = o1, plain = false;
  // (where the two-line rule decided a break, the talk is laid again with the old three lines and the better layout stands: fewer sheets, then the lower score. A tiny change in one sheet
  // moves its blank down the talk, so which rule serves a talk is judged on the whole talk (Hvpg and Variceal bleed, 18 Dec))
  if (rule.fired > 0 && more()) {
    const again = unitsOf(twin), old: LayRule = { twoLine: false, fired: 0, score: 0, noise: 0.002 }, o2: SheetsOf = { ...o, rule: old };
    setTitleStep(twin, o.box);
    const host2 = yield* lay(doc, twin, again.band, again.units, 2, o2, again.colophon);
    if (beats(o2, won, old.score, rule.score)) { host = host2; used = old; won = o2; }
  }
  if (flat && more()) {
    const again = unitsOf(flat), plainRule: LayRule = { twoLine: used.twoLine, fired: 0, score: 0, noise: used.noise }, o3: SheetsOf = { ...o, rule: plainRule };
    setTitleStep(flat, o.box);
    const host3 = yield* lay(doc, flat, again.band, again.units, 2, o3, again.colophon);
    if (beats(o3, won, plainRule.score, used.score)) { host = host3; won = o3; plain = true; }
  }
  // (a page still over the blank limit: the talk is laid again with a key line two lines under its heading at a column's foot instead of three, and with the sheet judge taking a version that scores
  // a little worse where that leaves a page fuller (its noise); the better laying stands, if it has fewer pages over the limit)
  for (const v of LAY_VARIANTS) {
    if (!overOf(won.blanks ?? []).length || !more()) break;
    const src = master.cloneNode(true) as HTMLElement;
    if (plain) for (const m of tallMonitors(src)) m.removeAttribute('data-tall');
    const again = unitsOf(src), o5: SheetsOf = { ...o, rule: { ...used, fired: 0, score: 0, ...v } }, r = o5.rule!;
    setTitleStep(src, o.box);
    const h5 = yield* lay(doc, src, again.band, again.units, 2, o5, again.colophon);
    if (layCost(o5.blanks ?? [], o5.fill ?? 1) < layCost(won.blanks ?? [], won.fill ?? 1) - 1e-9) { host = h5; used = r; won = o5; }
  }
  // (and then the talk is laid again with another version of a sheet at or just before it, the pages after it searched anew, and a whole laying that leaves fewer
  // pages over stands. The sheet judge is greedy, a version that fills its own sheet can leave the next one a hole it cannot fill: only the whole talk can say)
  type Laying = { host: HTMLElement; plan: SheetPlan[]; blanks: number[]; fill: number; done?: boolean };
  const states: Laying[] = [{ host, plan: won.plan ?? [], blanks: won.blanks ?? [], fill: won.fill ?? 1 }];
  const seenStates = new Set<string>([`${(won.blanks ?? []).join()}:${(won.fill ?? 1).toFixed(2)}`]);
  for (let repairs = 0; repairs < REPAIR_LAYS; ) {
    // (the best laying not yet taken apart, its first page over the limit: each sheet from there back is laid in the versions that left another page after it)
    const cur = states.filter((x) => !x.done && wantsRepair(x.blanks)).sort((a, b) => layCost(a.blanks, a.fill) - layCost(b.blanks, b.fill))[0];
    if (!cur) break;
    cur.done = true;
    const spots = overOf(cur.blanks), tried = new Set<number>();
    for (const j of spots) for (let k = j; k >= Math.max(0, j - REPAIR_BACK) && repairs < REPAIR_LAYS; k--) {
      // (a sheet is taken once, whichever page over the limit it stands behind)
      if (tried.has(k * 1000 + j)) continue;
      tried.add(k * 1000 + j);
      // (a version that leaves what the kept one left lays the sheets after it alike, so it is tried only on the sheet that is over, and only where its own score differs)
      const seen = new Set<string>(), kept = cur.plan[k];
      const alts = (kept?.alts ?? []).slice().sort((a, b) => a.score - b.score).filter((a) => {
        const key = `${a.left}:${a.score.toFixed(3)}`;
        if (seen.has(key) || (a.left === kept?.left && (k < j || Math.abs(a.score - kept.score) < 1e-6))) return false;
        seen.add(key);
        return true;
      }).slice(0, REPAIR_ALTS);
      for (const a of alts) {
        if (repairs++ >= REPAIR_LAYS || !more()) break;
        const src = master.cloneNode(true) as HTMLElement;
        if (plain) for (const m of tallMonitors(src)) m.removeAttribute('data-tall');
        const again = unitsOf(src), r: LayRule = { twoLine: used.twoLine, fired: 0, score: 0, noise: used.noise, leadHere: used.leadHere };
        const o4: SheetsOf = { ...o, rule: r, replay: [...cur.plan.slice(0, k).map((x) => x.t), a.t] };
        setTitleStep(src, o.box);
        const h = yield* lay(doc, src, again.band, again.units, 2, o4, again.colophon);
        const sig = `${(o4.blanks ?? []).join()}:${(o4.fill ?? 1).toFixed(2)}`;
        if (!seenStates.has(sig)) { seenStates.add(sig); states.push({ host: h, plan: o4.plan ?? [], blanks: o4.blanks ?? [], fill: o4.fill ?? 1 }); }
      }
    }
  }
  const cur = states.reduce((a, b) => (layCost(b.blanks, b.fill) < layCost(a.blanks, a.fill) - 1e-9 ? b : a));
  host = cur.host;
  full.replaceChildren(host);
  full.classList.add('paged');
  boxVars(full, o.box);
  renumber(host);
  keysOnce(host);
  return host.children.length;
}

/** The figures numbered in the order they print: a chart that waited for the room under the next plate (tryPlate) prints after that plate's figure, so "Fig. 3" always comes before "Fig. 4".
 *  The tables are numbered the same way, in a sequence of their own: "Table 2" never stands before "Table 1". */
function renumber(host: Element): void {
  let n = 0, t = 0;
  const walk = (e: Element): void => {
    if (e.classList.contains('fk-no')) { e.textContent = `Fig. ${++n}`; return; }
    if (e.classList.contains('tk-no')) { e.textContent = `Table ${++t}`; return; }
    for (const k of [...e.children]) walk(k);
  };
  walk(host);
}


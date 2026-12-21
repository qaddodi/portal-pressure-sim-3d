// How one slide's cards find their size: which step comes next, judged from what the layer measured. Pure (no page, no clock):
// CardLayer renders a step, measures it, asks `judge` and `nextSizing`, and holds one `Sizing` per slide and size (`Sizings`).
import { measureWhy } from './arrival-gate.ts';
import { wordsFitOf } from './card-fit.ts';
import { tightensTable } from './frame-props.ts';
import { stepsKeeping } from './keeps-size.ts';
import { clampPage, nextToMeasure, tallestPage } from './pages.ts';
import { dataFitOf, pairSteps, stepVars, type PairBase } from './pair-ladder.ts';

/** What has been settled so far for one slide at one screen size. Nothing here is undone: a step is taken once and stands. */
export interface Sizing {
  /** the sizes the pair's ladder steps from, read at the first measure; and the index of the step now taken */
  base?: PairBase; lad: number;
  /** the data card's own zoom, once the ladder is spent; the words' zoom, once their last page is spent */
  fitK?: number; wfitK?: number;
  /** a table's rows sit closer (the type never shrinks) */
  tight: boolean;
  /** the words card's pages */
  pages: number;
  /** a card whose fit is spent and still stands past its room keeps its height, for good, so the plan does not swing between the two */
  dataHeld: boolean; wordsHeld: boolean;
  /** by page count: each page's height as the walk measured it, out of sight, so that every page stands at the tallest */
  walked: Readonly<Record<number, readonly (number | undefined)[]>>;
}
export type Sizings = Readonly<Record<string, Sizing>>;
export const UNSIZED: Sizing = { lad: 0, tight: false, pages: 1, dataHeld: false, wordsHeld: false, walked: {} };

/** The sizings with one slide's entry moved on. */
export const withSizing = (all: Sizings, key: string, change: Partial<Sizing>): Sizings => ({ ...all, [key]: { ...(all[key] ?? UNSIZED), ...change } });

/** The step an unfinished card is waiting for, in the arrival log's words; '' when nothing is left to do. In the order they are tried. */
export type Growing = 'ladder' | 'data fit' | 'words fit' | 'pages' | 'rows' | 'page walk' | '';

export interface ShownIn {
  /** the most pages the words card can have, and the page the presenter is on */
  cap: number; page: number | 'last';
  /** these words are on screen already (their pages are never walked under the reader's eyes), or the slide's give-up has run */
  live: boolean; late: boolean;
  /** a pair that takes the ladder; its data card keeps its size (keeps-size.ts) */
  ladOn: boolean; keeps: boolean;
  /** the words stand alone in the middle, at their own width: no fit */
  alone: boolean;
}
export type CardVars = Record<string, string | number> | undefined;
export interface Shown {
  pages: number; at: number;
  /** the page the walk measures now; undefined when every page has a height. `walking` says whether the walk is on */
  nextPage: number | undefined; walking: boolean;
  /** the pages' heights so far, and the tallest */
  got: readonly (number | undefined)[] | undefined; pageMax: number;
  /** the ladder's steps, 0 before its sizes are read, and the step taken */
  steps: number; lad: number;
  fitK: number | undefined; wfitK: number | undefined; tight: boolean;
  dataVars: CardVars; wordsVars: CardVars;
}

const zoomed = (vars: CardVars, k: number | undefined): CardVars => (k != null && k < 1 ? { ...vars, '--pz-fit': k } : vars);

/** What the cards are drawn with at this point of the sizing. */
export function shownAt(s: Sizing, a: ShownIn): Shown {
  const pages = Math.min(s.pages, a.cap), got = s.walked[pages], nextPage = nextToMeasure(got, pages);
  const walking = nextPage !== undefined && !a.live && !a.late;
  const cands = s.base ? stepsKeeping(pairSteps(s.base), a.keeps) : [];
  const lad = a.ladOn ? Math.min(s.lad, Math.max(0, cands.length - 1)) : 0;
  const ladVars = a.ladOn ? stepVars(cands[lad]) : undefined;
  const fitK = a.ladOn ? s.fitK : undefined, wfitK = a.alone ? undefined : s.wfitK;
  return {
    pages, at: walking ? nextPage : clampPage(a.page, pages), nextPage, walking, got, pageMax: tallestPage(got, pages),
    steps: cands.length, lad, fitK, wfitK, tight: s.tight, dataVars: zoomed(ladVars, fitK), wordsVars: zoomed(ladVars, wfitK),
  };
}

/** One card's measure: its height, the charts not drawn yet, the signature it was drawn with, the fonts in or not. */
export interface Measured { h: number; open: number; sig: string; f: boolean }
export interface JudgeIn extends Pick<ShownIn, 'cap' | 'ladOn' | 'alone'> {
  /** the signature now drawn: a measure taken at any other is an older step's and is not judged */
  sig: string;
  words: Measured | undefined; data: Measured | undefined;
  /** the cards' ids, and the words panel's visual */
  wordsId: string; dataId: string | null | undefined; visual: string | undefined;
  /** the plan made on these heights */
  plan: { overflow: readonly string[]; short?: boolean; maxH: { words: number; data: number } };
}
export interface Verdict {
  growing: Growing;
  /** the fit was made, the card measured at it, and it still stands taller than its room: hold it from now on */
  dataSpent: boolean; wordsSpent: boolean;
}

/** A measure of the step now drawn, with the fonts in and every chart drawn. */
const whole = (m: Measured | undefined, sig: string): m is Measured => m?.sig === sig && m.f !== false && m.open === 0;

/** What the measures ask for. The words give way last: the title's steps, then the data card's fit, then the words' pages, their fit and a table's rows. */
export function judge(s: Sizing, now: Shown, m: JudgeIn): Verdict {
  const { overflow, maxH } = m.plan, wordsNow = m.words?.sig === m.sig;
  // (`short`: the instrument wants more than the room it was squeezed to; the title steps before a chart is held short)
  const pairOver = m.ladOn && (overflow.length > 0 || !!m.plan.short) && wordsNow && m.data?.sig === m.sig;
  const ladder = pairOver && (!s.base || now.lad < now.steps - 1);
  const dataFit = pairOver && !ladder && now.fitK === undefined && overflow.includes(m.dataId ?? 'ladder');
  const tooTall = overflow.includes(m.wordsId) && wordsNow && !ladder && !dataFit;
  const rows = tightensTable({ tooTall, tight: now.tight, pages: now.pages, cap: m.cap, visual: m.visual });
  const wordsFit = tooTall && !m.alone && !rows && now.pages >= m.cap && now.wfitK === undefined;
  return {
    growing: ladder ? 'ladder' : dataFit ? 'data fit' : wordsFit ? 'words fit' : tooTall && now.pages < m.cap ? 'pages' : rows ? 'rows' : now.walking ? 'page walk' : '',
    dataSpent: m.ladOn && now.fitK !== undefined && !s.dataHeld && whole(m.data, m.sig) && m.data.h > maxH.data + 0.5,
    wordsSpent: m.ladOn && now.wfitK !== undefined && !s.wordsHeld && whole(m.words, m.sig) && m.words.h > maxH.words + 0.5,
  };
}

/** The lettering a step is worked out from, in px, read where the cards stand: the ladder's base, the data card's smallest, the words' own. */
export interface Lettering { base?: PairBase; dataMinPx?: number; wordsPx?: number }

/** The change the verdict makes to the sizing, or 'settled' when it makes none. (The page walk is not here: it waits for a height that stands still, `walkedPage`.) */
export function nextSizing(s: Sizing, now: Shown, m: Pick<JudgeIn, 'words' | 'data' | 'plan'>, v: Verdict, px: Lettering): Partial<Sizing> | 'settled' {
  const change: Partial<Sizing> = {};
  if (v.growing === 'ladder') {
    if (s.base) change.lad = now.lad + 1;
    else change.base = px.base ?? { titlePx: 0, bodyPx: 0, labelPx: 0 };
  } else if (v.growing === 'data fit') change.fitK = dataFitOf(m.data?.h ?? 0, m.plan.maxH.data, px.dataMinPx ?? Infinity);
  else if (v.growing === 'words fit') change.wfitK = wordsFitOf(m.words?.h ?? 0, m.plan.maxH.words, px.wordsPx ?? 0, true);
  else if (v.growing === 'pages') change.pages = now.pages + 1;
  else if (v.growing === 'rows') change.tight = true;
  if (v.dataSpent) change.dataHeld = true;
  if (v.wordsSpent) change.wordsHeld = true;
  return Object.keys(change).length ? change : 'settled';
}

/** Whether the page the walk is on has a height to keep: measured at this step, whole, and standing still. */
export const pageStands = (now: Shown, words: Measured | undefined, sig: string, settleLeft: number): words is Measured =>
  now.walking && whole(words, sig) && settleLeft <= 0 && words.h > 0;

/** The walk's sizings with one page's height kept; the same object when it is already the height kept. */
export function walkedPage(all: Sizings, key: string, pages: number, page: number, h: number): Sizings {
  const s = all[key] ?? UNSIZED, was = s.walked[pages] ?? [];
  if (was[page] === h) return all;
  const next = was.slice();
  next[page] = h;
  return withSizing(all, key, { walked: { ...s.walked, [pages]: next } });
}

/** Why the slide's cards are not all measured, a reason a card (arrival-gate.ts `measureWhy`); empty when they are. The cards are let in on it.
 *  Only the words are held to the signature: a kept data card's measure stands across slides. */
export function measuredWhyOf(cards: readonly { slot: 'words' | 'data'; h: number; at: Measured | undefined }[], a: { sig: string; settleLeft: number; docked: boolean }): string[] {
  if (!cards.length) return ['no card wanted'];
  return cards.map((c) => measureWhy({
    slot: c.slot, h: c.h, sigOk: c.slot === 'data' || c.at?.sig === a.sig, open: c.at?.open ?? 0, fontsOk: c.at?.f, settleLeft: a.settleLeft, docked: a.docked,
  })).filter(Boolean);
}

// A teaching card's height decided from the slide and the screen, before anything is drawn (review 16 Dec, lane 23 CARD-01, Mohammad's ruling of 16 Dec: "text never shrinks; a slide that does
// not fit at full type is split, per screen"). Pure (node; the split table it decides is what the app reads). The words are set by scripts/text/measure.ts from the app's own faces; the card's padding,
// gaps and type are the stylesheet's own formulas, read from the one type table (layout/device.ts typeFor, card-rules.ts). What is not words (a time-lapse row, a slider, the answer
// buttons, a procedure's rail, an equation) stands in `rows`, a height the caller hands in (scripts/card-drift-probe.mjs records them per screen).
// The model is judged against the page by scripts/card-drift.mjs (every paragraph and every card of every talk, on four screens) and tests/words-model.test.ts (a recorded sample).
import { breakLines, type Face, type Run } from './measure.ts';
import { typeFor, type Viewport, SLIDE_TYPE } from '../../src/ui/layout/device.ts';
import { layoutOf, cardPad, pzh, clamp } from '../../src/ui/layout/card-rules.ts';
import { widthOf, pillRoom, credRow } from '../../src/ui/layout/plan.ts';
import { rolePx } from '../../src/shared/type-roles.ts';
import { parseLine, gluePieces } from '../../src/ui/text/line.ts';
import { nb } from '../../src/ui/text/glue.ts';
import { typesetter, type RichSlide, type Node } from '../../src/ui/text/rich.ts';
import { valueText, meanPart, VALUE_PENDING } from '../../src/ui/text/tokens.ts';
import { reserveOf, raisesOnly, altsOf, printedEnds, readingsApart, readingsEase } from '../../src/ui/cards/roll-reserve.ts';
import { modelLines } from '../../src/ui/charts/flowtime/model.ts';
import { variantsOf } from '../../src/ui/cards/variants.ts';
import { cardFields } from '../../src/ui/cards/card-fields.ts';
import { sentences } from '../../src/ui/cards/pages.ts';
import { richOf } from '../../src/ui/text/rich.ts';
import { movesReadings } from '../../src/decks/controls.ts';
import type { Deck, Slide } from '../../src/decks/schema.ts';
import { titleText, titleEms } from '../../src/ui/cards/title-breaks.ts';
import { titleRatioFor, titleSecondPx } from '../../src/ui/layout/device.ts';

/** What the words of a teaching card are set in on one screen, and the card's own room round them (the stylesheet's formulas: app-04-presenter.css, app-05, app-11, deck-ui.css). */
export interface WordsSheet {
  /** the words' width inside the card, px */
  cw: number;
  title: Face & { lh: number; pb: number };
  line: Face & { lh: number };
  /** the words' size before Settings › Text size (a long title's second size is set from it) */
  body: number;
  /** a caveat's and a source line's type, and the air above each */
  small: Face & { lh: number; caveatMt: number; citeMt: number };
  /** the flex gap between the card's blocks; the card's padding above and below (below: the pill's room on a stacked screen); the half tab of air under the name tab */
  gap: number; padT: number; padB: number; tabGap: number;
  /** the card's border, top and bottom together */
  border: number;
}

const LETTER_TIGHT = -0.015;   // (.pz-h letter-spacing, var(--ls-tight), em)

/** The sheet for a screen: every number from the type table and the planner, none measured. */
export function wordsSheet(vp: Viewport, linek = 1): WordsSheet {
  const t = typeFor(vp.w, vp.h), lay = layoutOf(vp.w, vp.h), stacked = lay === 'stack' || lay === 'tab';
  const pad = cardPad(vp.w, vp.h);
  const cw = widthOf(vp, false, 0) - 2 * pad.x - 2;
  // (a stacked card's caveat and source: max(--t-cap, 0.8 of the words); a floating card's: the small-caps role)
  const smallPx = stacked ? Math.max(rolePx('cap', Math.min(vp.w, vp.h)), (t.body / SLIDE_TYPE.stackedBody) * 0.8) : t.kicker;
  const tabH = stacked ? 12 * 1.85 : pad.y * 0.72;
  return {
    cw,
    title: { family: 'display', weight: 540, size: t.slideTitle, ls: LETTER_TIGHT * t.slideTitle, lh: t.slideTitle * t.slideTitleLead, pb: t.slideTitle * (stacked ? 0.22 : 0.3) + 2 },
    line: { family: 'ui', weight: 400, size: t.body * linek, lh: t.body * linek * t.bodyLead },
    body: t.body,
    small: { family: 'ui', weight: 400, size: smallPx, lh: smallPx * 1.4, caveatMt: smallPx * 0.5, citeMt: smallPx * 0.4 },
    gap: stacked ? 8 : clamp(2.3 * pzh(vp.w, vp.h), 10, 30),
    padT: pad.y,
    padB: stacked ? pillRoom() + credRow(vp) : pad.y,
    tabGap: tabH / 2,
    border: 2,
  };
}

const BOLD = 600;
/** A typeset node of the line as runs (Line.tsx's elements, as boxes the wrap sees). */
function nodeRuns(n: Node, face: Face): Run[] {
  const b = { ...face, weight: BOLD };
  switch (n.t) {
    case 'text': return [{ text: n.s, face }];
    case 'bold': return [{ text: n.s, face: b }];
    // (a short disease name never parts across a line: `pz-nw` under 26 letters)
    case 'disease': return [{ text: n.s, face: b, ...(n.s.length <= 25 ? { nowrap: true } : {}) }];
    // (a figure term and a lens name never part across a line: `.pz-term` is white-space: nowrap)
    case 'lens': return [{ text: n.s, face: b, nowrap: true }];
    case 'term': return n.stop ? [{ text: n.s + n.stop, face: b, nowrap: true, parts: [{ text: n.s, face: b }, { text: n.stop, face }] }] : [{ text: n.s, face: b, nowrap: true }];
  }
}

/** What the line's readings print on this slide, and how they hold their width (TeachingCard's `still`, `minus`, `raises`). */
export interface Readings {
  read: (key: string, at?: string) => number | null | undefined; still: boolean; minus: boolean; raises: boolean;
  /** the texts a reading takes on the slide where all are known (a time-lapse's days): its box is the widest of them (roll-reserve.ts altsOf) */
  seen?: (key: string, whole: boolean) => readonly string[] | undefined;
  /** a reading's box eases to its own width (compare buttons that move one shared line: roll-reserve.ts readingsEase) */
  eases?: boolean;
}

/** A slide's line as runs, the way Line.tsx sets it: glued, typeset, each reading a box as wide as its reserve. */
export function lineRuns(text: string, face: Face, rich: RichSlide, rd: Readings, pill?: string | null): Run[] {
  const set = typesetter(rich);
  const b = { ...face, weight: BOLD };
  const out: Run[] = [];
  let done = false;
  const words = (t: string) => { for (const n of set.set(t)) out.push(...nodeRuns(n, face)); };
  for (const { p, stop, before } of gluePieces(parseLine(nb(text)))) {
    const lead = before ?? '';
    switch (p.t) {
      case 'text': {
        const at = pill && !done ? p.text.indexOf(pill) : -1;
        if (at < 0) { words(p.text); break; }
        done = true;
        const rest = p.text.slice(at + pill!.length), st = /^[,.;:]/.exec(rest)?.[0] ?? '';
        words(p.text.slice(0, at).replace(/ $/, '\u00a0'));
        const shown = nb(pill!).replace(/\s(?=mmHg|g\/dL|mL|kPa|cm\/s|mm\b|%)/, '\u00a0');
        out.push({ text: shown + st, face: b, nowrap: true, parts: [{ text: shown, face: b }, { text: st, face }] });
        words(rest.slice(st.length));
        break;
      }
      case 'bold': out.push({ text: p.text, face: b }); break;
      case 'term': {
        const n = set.term(p.label, p.term);
        out.push(...(stop && n.t === 'term' ? [{ text: n.s + stop, face: b, nowrap: true, parts: [{ text: n.s, face: b }, { text: stop, face }] }] : nodeRuns(n, face)));
        break;
      }
      case 'cutoff': case 'literal':
        out.push({ text: lead + p.text + stop, face: b, nowrap: true, parts: [{ text: lead, face }, { text: p.text, face: b }, { text: stop, face }] });
        break;
      case 'step': {
        // (the figure's black disc: an inline grid, at least 1.5 em, 0.68 em type at 700)
        const s = Math.max(12, 0.68 * face.size);
        const disc: Run = { text: String(p.n), face: { ...face, weight: 700, size: s, tnum: true }, padL: 0.6 * s, minW: 1.5 * s };
        out.push({ text: lead + p.n + stop, face, nowrap: true, atomic: !lead, parts: [{ text: lead, face }, disc, { text: stop, face }] });
        break;
      }
      case 'value': {
        const v = rd.read(p.key, p.at), still = rd.still || !!p.at;
        const shown = v == null ? VALUE_PENDING : valueText(p.key, { [p.key]: v, sbp: rd.read('sbp', p.at), dbp: rd.read('dbp', p.at) }, p.decimals === 0, 'prose', !!p.mean);
        const seenAll = p.at ? undefined : rd.seen?.(p.key, p.decimals === 0), seen = p.mean ? seenAll?.map(meanPart) : seenAll;
        const eased = rd.eases && !p.at && shown !== VALUE_PENDING;
        const alts = eased ? undefined : altsOf(shown, still, { seen });
        const reserve = eased ? undefined : alts ? alts.map((a) => a + stop) : reserveOf(shown, p.key, p.decimals === 0, still, { seen, minus: rd.minus, raises: rd.raises }) + stop;
        // (Line sets every reading's roll with `fit`: proportional digits, numbers.css .dk-roll[data-fit])
        const val: Run = { text: shown + stop, face: b, ...(reserve ? { reserve } : {}) };
        out.push({ text: lead + shown + stop, face, nowrap: true, atomic: !lead, parts: [...(lead ? [{ text: lead, face }] : []), val] });
        break;
      }
    }
  }
  return out;
}

/** A teaching card's words and rows, as the model sets them. */
export interface WordsIn {
  /** every title the card can show (a compare button brings its own): the card is the tallest's height */
  titles: readonly string[];
  /** every line it can show (each button's own words), already shared out for this part */
  lines: readonly string[];
  caveat?: string | null; cite?: string | null;
  rich: RichSlide; readings: Readings; pill?: string | null;
  /** the name tab's half tab of air (every slide but one whose site tab stands in its place) */
  tab: boolean;
  /** the rows that are not words (time-lapse, slider, answer buttons, rail, equation): each one's height, px */
  rows: readonly number[];
  /** the lens key's rise beside the pill under a stacked card (the planner's --key-rise), px */
  keyRise?: number;
}

/** A title's size and height, as CardFrame decides them before the card lands (markLong, fitTitles; owner, 3 Dec: "One second size, reword the rest"): the card's size, or where that sets in
 *  more than two lines (or a long step, past 2.4 lines on a floating card) ONE second size, the body x the title ratio. The title's own padding below it is in ems of the size it is set at. */
export function titleBlock(text: string, sheet: WordsSheet, vp: Viewport): { px: number; lines: number; h: number } {
  const f = sheet.title, lead = f.lh / f.size, padEm = (f.pb - 2) / f.size, lsEm = (f.ls ?? 0) / f.size;
  const at = (px: number) => ({ ...f, size: px, ls: lsEm * px });
  const linesAt = (px: number) => breakLines([{ text, face: at(px) }], sheet.cw).lines;
  const hOf = (px: number, n: number) => ({ px, lines: n, h: n * lead * px + padEm * px + 2 });
  const full = linesAt(f.size), lay = layoutOf(vp.w, vp.h), stacked = lay === 'stack' || lay === 'tab';
  const long = !stacked && full * f.lh + f.pb > 2.4 * f.lh;
  const second = titleSecondPx(sheet.body, titleRatioFor(vp.w, vp.h));
  // (CardFrame's one-line fit on a narrow line (nearOneLine, pick B 12 Dec) never takes on the page: it measures the title as an inline-block, which a flex column stretches to the card's
  //  width, so the unbroken width it reads is the card's and oneLineSize declines. The model sets what the page sets. Flagged 16 Dec: under "text never shrinks" it should go, not be fixed.)
  if (!long && full <= 2) return hOf(f.size, full);
  const px = Math.min(f.size, second);
  return hOf(px, linesAt(px));
}

/** How tall a teaching card stands on this screen, px, and each block's share. */
export function wordsHeight(inp: WordsIn, vp: Viewport, sheet: WordsSheet = wordsSheet(vp)): { h: number; blocks: { kind: string; h: number }[] } {
  const ems = titleEms(vp);
  const blocks: { kind: string; h: number }[] = [];
  if (inp.tab) blocks.push({ kind: 'tabgap', h: sheet.tabGap });
  const titleH = Math.max(0, ...inp.titles.map((t) => titleBlock(titleText(t, ems), sheet, vp).h));
  if (inp.titles.length) blocks.push({ kind: 'title', h: titleH });
  const lineH = Math.max(0, ...inp.lines.filter(Boolean).map((l) => breakLines(lineRuns(l, sheet.line, inp.rich, inp.readings, inp.pill), sheet.cw).lines * sheet.line.lh));
  if (inp.lines.some(Boolean)) blocks.push({ kind: 'line', h: lineH });
  for (const [kind, text, mt] of [['caveat', inp.caveat, sheet.small.caveatMt], ['cite', inp.cite, sheet.small.citeMt]] as const) {
    if (text) blocks.push({ kind, h: mt + breakLines([{ text: nb(text), face: sheet.small }], sheet.cw).lines * sheet.small.lh });
  }
  for (const r of inp.rows) blocks.push({ kind: 'row', h: r });
  const inner = blocks.reduce((a, x) => a + x.h, 0) + sheet.gap * Math.max(0, blocks.length - 1);
  return { h: sheet.padT + inner + sheet.padB + (inp.keyRise ?? 0) + sheet.border, blocks };
}

/** The movers of a slide's readings (TeachingCard): a compare button that switches the patient moves them (controls-run.ts movesModel). */
const movesModel = (o: { how?: string; gate?: unknown; tool?: unknown }): boolean => o.how !== 'lens' && o.how !== 'unit' && !o.gate && !o.tool;

/** How the slide's readings hold their width (TeachingCard: `still`, `minus`, `raises`). */
export function readingsKind(slide: Slide, variants = 1): Omit<Readings, 'read'> {
  const ctl = slide.controls, moves = !!ctl?.compare?.opts.some(movesModel), slides = movesReadings(ctl?.whatIf);
  const own = { variants, lapse: !!slide.lapse, strain: !!ctl?.strain, slider: slides };
  // (several buttons' words stand apart: each paragraph's readings are its own button's, so they hold only their own width)
  const still = (!slide.lapse && !slides && !ctl?.strain && !moves) || readingsApart(own);
  return { still, minus: slides || !!ctl?.strain, raises: raisesOnly(ctl), eases: readingsEase({ ...own, moves }) };
}

/** One state of a slide as the card reads it (a baked state: decks/hp/numbers.ts StepResult). */
export interface StateLike { fp?: Readonly<Record<string, number | null | undefined>>; start?: { fp?: Readonly<Record<string, number | null | undefined>> }; trail?: unknown }
/** A time-lapse's readings: the texts each takes over its days (TeachingCard `seen`: the slide's state, the one before it, its start, and its chart's rows). Undefined on any other slide
 *  or where the states are not in. */
export function lapseSeen(slide: Slide, here: StateLike | undefined, prev: StateLike | undefined, toolLines?: readonly string[]): Readings['seen'] {
  const ctl = slide.controls;
  if (!slide.lapse || movesReadings(ctl?.whatIf) || ctl?.strain || ctl?.compare?.opts.some(movesModel) || !here?.fp) return undefined;
  const fps = [here.fp, prev?.fp, here.start?.fp].filter(Boolean) as Readonly<Record<string, number | null | undefined>>[];
  const model = toolLines ? modelLines(toolLines) : [], rows = Array.isArray(here.trail) ? (here.trail as readonly (readonly number[])[]) : [];
  return (key, whole) => {
    if (key === 'map' || key === 'plt') return printedEnds(key, fps, whole);
    const vals = fps.map((f) => f[key]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const c = model.indexOf(key);
    if (c >= 0) for (const r of rows) { const v = r[1 + c]; if (typeof v === 'number' && Number.isFinite(v)) vals.push(v); }
    if (!vals.length) return undefined;
    const lo = Math.min(...vals), hi = Math.max(...vals);
    return [lo, hi].map((v) => valueText(key, { [key]: v }, whole)).filter((t) => t !== VALUE_PENDING);
  };
}

/** A teaching card's words as the card shows them (TeachingCard): every button's title and line, the caveat and source, the typesetter's lists, the quiet pill. `rows` and `tab` are the caller's. */
export function wordsInOf(deck: Deck, slide: Slide, read: Readings['read'], seen?: Readings['seen']): Omit<WordsIn, 'rows' | 'tab'> {
  const list = variantsOf(slide, deck);
  const f = cardFields(deck, slide, slide);
  return {
    titles: list.map((w) => w.title),
    lines: list.map((w) => sentences(w.line).join(' ')),
    caveat: f.caveat, cite: f.cite, rich: richOf(slide), pill: f.pill,
    readings: { read, ...readingsKind(slide, list.length), ...(seen ? { seen } : {}) },
  };
}

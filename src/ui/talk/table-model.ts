// The summary table's cells, as the summaryTable works them out (presenter-question.js), kept free of the page so a test can recompute every cell: each row is a patient (a slide's state
// or one of its own), each cell an arrow against normal (or against the row it is compared with), the rating colour that goes with it, and the words a screen reader hears.
// Only the reference row prints its reading (`printsValue`, table-words.ts); a cell's `text` is the hover and the screen reader's.
// The cut-offs, the arrows and the colours are table-marks.js, copied verbatim from the (ui/deck/fromOldLink/); nothing here is a second copy of them.
import type { TableRowSpec, TableSpec } from '../../decks/schema.ts';
import { partRowsOf, rowRefs } from '../../decks/overlay.ts';
import { COLS, CUT, PRESS, TILE, NO_ASC, STEP_REL, atShown, dirAbs, dirRel, rateAbs, effOf, neutralChange, fpv, pressDp, headOf, sameHead, tileOf } from '../deck/kit/table-marks.js';
import { SAAG_PORTAL, TP_HIGH, saagPortal, tpHigh } from '../../engine/hales/portal/ascites-cuts.js';
import { absentWord } from '../cuts.ts';
import { NOT_MEASURABLE } from '../../engine/hales/portal/pressure-cuts.js';
import { readingNotMeasurable, hvpgBesideStent } from '../../engine/hv-flag.ts';
import { lcFirst } from '../../engine/hales/portal/lc-first.js';
import { meanOf } from '../charts/mean.ts';
import { fmt, unitAfter } from '../charts/fmt.ts';
import { paperNumber } from '../text/tokens.ts';
import { gapText, stationText } from '../charts/readings.ts';
import { HEADING as WAVE_HEADING, CUT as WAVE_CUT, waveVessel, waveScale, waveWords, type Trace } from './table-wave.ts';

const TILES = TILE as Record<string, { x?: number; d?: number }>;
const COLNAMES = COLS as Record<string, string>;
const CUTS = CUT as Record<string, string>;
const rateOf = (v: unknown): 'hi' | 'mid' | null => (v === 'hi' || v === 'mid' ? v : null);

export type Fp = Record<string, number | null | undefined>;

/**
 * The share of its baseline a reading must move before a table calls it changed: one rule for every column (design lead, 14 Dec 2026, review F1). Owner, 27 Nov, L6: 16.4 to 15.2 on 07.11 is a drift
 * the words call unchanged, so it shows the level dash. table-marks.js (copied) steps each column at its own small amount (0.5 mmHg for a gradient, 2 for a blood pressure or a
 * heart rate); that is too fine for a table that names a baseline, so the table asks this first, and a mark is an arrow only where the move is 10% or more of the baseline AND past the column's own
 * step. Until 14 Dec the band covered the gradients and liver flow only (liver flow: Mohammad's pick 4 Dec, capture 94f3447, Landmark trials summary: a covered TIPS read "unchanged" in one row
 * and a green up arrow in the next for 71 to 71 and 65 to 70), while the key said "a pressure within 10%" of every table: a blood pressure 2 to 9% off, a heart rate 6% down and a PV 2 to 7% up wore
 * arrows under that key (Carvedilol 11, Tipping 4, Bleed 72h 9, Variceal bleed). The key and the marks now share this one number (`UNCHANGED_KEY` words it).
 */
export const UNCHANGED_UNDER = 0.1;
/** What the key says the level dash means in a table that compares rows: the same words on every table, as the rule is the same on every column. "Too small to read" is the column's own step
 *  (table-marks.js STEP_REL: 0.5 mmHg for a gradient, 2 for a heart rate, 150 mL of ascites): a gradient 2.0 to 2.3 is 15% but 0.3 mmHg, under what a catheter reads. */
export const STEADY = ` (a change under ${Math.round(UNCHANGED_UNDER * 100)}%, or too small to read)`;
/** The arrow of a cell against another row: the (dirRel), and the level dash where the cell moved less than UNCHANGED_UNDER of the baseline it is read against (any column). */
export function dirAgainst(k: string, f: Fp, ref: Fp): number {
  const g = printedFp(k, f), h = printedFp(k, ref), d: number = dirRel(k, g, h);
  if (d === 0) return d;
  const a = atShown(k, fpv(k, g)), b = atShown(k, fpv(k, h));
  if (a == null || b == null) return 0;
  if (Math.abs(a - b) < UNCHANGED_UNDER * Math.max(Math.abs(b), 1e-6)) return 0;
  // (the column's own step is a resolution, so it is asked of the real change: a right atrium of 4.3 to 5.5 prints 4 and 6, a step of 2 by the rounding, where the change is 1.2 mmHg, under what a
  //  catheter reads: Two lesions 1, review T2, 15 Dec. A column with a graded rule of its own (the ascites) keeps it.)
  const x = fpv(k, g), y = fpv(k, h);
  return k !== 'asc' && x != null && y != null && Math.abs(x - y) < ((STEP_REL as Record<string, number>)[k] ?? 1) ? 0 : d;
}
/** The patient's numbers as the table prints them. A mark is judged on the number the reader is shown, never on one behind it. For a blood pressure that is the bedside mean of the printed
 *  systolic and diastolic ("118/68 (85)", charts/mean.ts), not the model's own MAP: 84.5 against 75.6 is 10.5% on the model's, and the printed 85 against 76 is 10.6%, yet the cell judged on the
 *  model's said "unchanged" beside a printed fall of more than a tenth (Variceal bleed, review of 15 Dec). Every other column prints its own number, to its tile's decimals
 *  (table-marks.js atShown), and is judged on that. */
export function printedFp(k: string, f: Fp): Fp {
  return k === 'map' && Number.isFinite(f.sbp) && Number.isFinite(f.dbp) ? { ...f, map: meanOf(f.sbp, f.dbp, f.map as number) } : f;
}
export const DEFAULT_COLS = ['pv', 'whvp', 'fhvp', 'ivc', 'ra', 'hvpg', 'ppg'];

/** A row once its patient is known: `i` is the slide it stands on (its stop's number), -1 for a patient of its own; `f` the model's numbers there, null while they are being worked out. */
/** `trace`: the Doppler column's trace at this row's state (undefined until asked for, null when the model gave none). */
export interface ResolvedRow { spec: TableRowSpec; i: number; f: Fp | null; title: string; kicker: string; trace?: Trace | null }

export interface Cell {
  /** the column (a tile key, or 'saag' / 'tp') */
  k: string;
  kind: 'pend' | 'blank' | 'removed' | 'none' | 'floor' | 'ref' | 'dir' | 'wave';
  /** the number as the column prints it, with its unit for a hint */
  text: string;
  /** -2 to 2: the arrow (0 is the dot: within normal, or unchanged) */
  arrow: number;
  rate: 'mid' | 'hi' | null;
  eff: 'good' | 'bad' | null;
  miss: string;
  /** what a screen reader says */
  sr: string;
  /** a 'ref' cell's own number as the model gives it, so the printed notes round it once (a pressure whole: 9.46 is 9, never 9.46 to 9.5 to 10) */
  v?: number;
  /** the number paper prints for this cell, whole, from the row's own state (tokens.ts paperNumber: a low station is its high one less the gradient, so a row's stations subtract); a pressure only */
  pv?: number;
  /** a 'wave' cell: the vessel, the scale (cm/s to the edge), the trace (null: not in yet) and the hover words */
  wave?: { vessel: string; max: number; trace: Trace | null; pending: boolean; title: string };
}
export interface RowModel { key: string; i: number; head: string; site: string; title: string; vs: string; cont: boolean; focus: boolean; ref: boolean; cells: Cell[]; notes: string[] }
/** `group`: the heading a column stands under when its heads are staggered (the pressure columns, the ascites pair), '' for none.
 *  `unit`: the unit of the numbers the column prints, written under its head ('' where it prints none: no row prints numbers, or a trace). */
export interface ColModel { k: string; label: string; cut: string; group: string; unit: string }
export interface TableModel { cols: ColModel[]; ascCols: boolean; rel: boolean; rows: RowModel[]; legend: string; rowHead: string; noteHeads: string[] }

const WORD: Record<string, string> = { 2: 'well above normal', 1: 'above normal', 0: 'normal', '-1': 'below normal', '-2': 'well below normal' };
const WORDREL: Record<string, string> = { 2: 'much higher', 1: 'higher', 0: 'unchanged', '-1': 'lower', '-2': 'much lower' };
// The units stand under the column heads, one short unit a column, and leave the legend (owner, 5 Dec 2026, his pick "Both": a legend's "Units:" sentence ran four
// summary tables past their card on a Mac). What a unit alone cannot say stays in the legend as a note (the varix's normal caliber, what the HE index is).
export const UNIT_SHORT: Readonly<Record<string, string>> = { press: 'mmHg', varix: 'mm', gv: 'mm', asc: 'L', una: 'mmol/day', liver: '% of normal', shunt: '%', plt: 'K/µL', lsm: 'kPa', ssm: 'kPa',
  hr: '/min',
  pvFlow: 'L/min', pvVel: 'cm/s', res: 'mmHg per L/min', spleen: 'cm', co: 'L/min', bv: 'L', he: 'index', saag: 'g/dL', tp: 'g/dL' };
const UNIT_NOTES: Record<string, string> = { varix: 'Esophageal varix: about 2 mm is the normal vein\'s own caliber, not a varix', gv: 'Fundal varix: about 2 mm is the normal vein\'s own caliber',
  he: 'HE risk is the model\'s own index, 0 to 1, not a probability' };
const UNIT_NOTE_BOTH_VARICES = 'Fundal and esophageal varix: the normal vein is about 2 mm';
export const unitOf = (k: string): string => (k === 'varix' || k === 'gv' ? ' mm' : k === 'asc' ? ' L' : k === 'liver' || k === 'shunt' ? '%' : k === 'hr' ? '/min' : k === 'res' ? ' mmHg per L/min' : PRESS.has(k) ? ' mmHg' : unitAfter(tileOf(k)?.u));

/** A blood pressure as the vitals print it: 117/69 (85), the mean worked from the two numbers as printed. */
export function bpText(sbp: number | null | undefined, dbp: number | null | undefined, map: number): string {
  if (!Number.isFinite(map)) return '—';
  const r = (v: number) => String(Math.round(v));
  return Number.isFinite(sbp) && Number.isFinite(dbp) ? `${r(sbp!)}/${r(dbp!)} (${r(meanOf(sbp, dbp, map))})` : `MAP ${r(map)}`;
}
/** A value as its column prints it (a pressure in whole mmHg, a gradient to one decimal, the rest as their tile prints them). */
export function valueText(k: string, f: Fp): string {
  const v = fpv(k, f);
  if (v == null) return '—';
  if (k === 'map') return bpText(f.sbp, f.dbp, v);
  const floor = absentWord(k, v);
  if (floor) return floor;
  // (a pressure is the one reading formatter's: a station whole, a gradient to a tenth: charts/readings.ts)
  if (PRESS.has(k)) return pressDp(k) ? gapText(v) : stationText(v);
  if (k === 'res') return fmt(v, 1);
  const T = TILES[k];
  return fmt(v * (T?.x ?? 1), T?.d ?? 1);
}

/** After a TIPS the gradient that is read is the PPG; the HVPG the model still prints is its own output, so a table shows it no arrow. */
export const AFTER_TIPS_SR = 'not read after a TIPS: the gradient read is the PPG';
// (the rule is the engine's, hvpgBesideShunt: any shunt, a TIPS or DIPS, a portocaval or mesocaval one, so the key says "a shunt",
//  never "a TIPS" over a table that has none: Meso-Rex 7, review F3; and the gradient that is read is the PSG, the name the notes give the column once a shunt is in)
export const NOT_READ_LEGEND = NOT_MEASURABLE.toLowerCase();
export const AFTER_SHUNT_LEGEND = 'HVPG not read with a shunt in (the PSG is)';
/** The key's words for the ○ cells a table prints: one clause for the one meaning a table's ○ has, one for both where it has two (Doppler 9). '' where no cell is a ○. */
export function circleKey(notMeasurable: boolean, aShunt: boolean): string {
  if (notMeasurable && aShunt) return `○ ${NOT_READ_LEGEND}, or the HVPG with a shunt in (the PSG is read)`;
  return notMeasurable ? `○ ${NOT_READ_LEGEND}` : aShunt ? `○ ${AFTER_SHUNT_LEGEND}` : '';
}

/** The heading a column stands under: the pressures in mmHg together, the two ascitic readings together, any other column alone. */
export const groupOf = (k: string): string => (PRESS.has(k) ? 'Pressures' : k === 'saag' || k === 'tp' ? 'Ascites' : '');

/** The rows a slide of a table shows, each with its place in the whole table: every row, or the slide's share (`window`, decks/overlay.ts) with the rows its rows read
 *  against above them (partRowsOf), so a part never reads an arrow against a row it does not show. The card and the lecture export both read the rows here. */
export function shownRows<R>(spec: TableSpec, rows: readonly R[]): Array<{ r: R; n: number }> {
  const at = spec.window ? partRowsOf(rowRefs(spec.of, spec.vs), spec.window) : rows.map((_, n) => n);
  return at.filter((n) => n < rows.length).map((n) => ({ r: rows[n]!, n }));
}

/** A row's note once it no longer says the row's own name: "Preemptive TIPS: controlled bleed, Child–Pugh C 12" under the row
 *  "Controlled bleed, Child–Pugh C 12" is "Preemptive TIPS", and a note that is
 *  only the name is nothing (TIPS candidacy 10, review F3). The name is found whole and without regard to case; the colon or comma that joined it goes with it. */
export function noteBesideTitle(note: string, title: string): string {
  const t = title.trim();
  if (!note || !t) return note;
  const at = note.toLowerCase().indexOf(t.toLowerCase());
  if (at < 0) return note;
  const rest = `${note.slice(0, at)} ${note.slice(at + t.length)}`.replace(/\s+/g, ' ').replace(/^[\s:;,.–—-]+|[\s:;,–—-]+$/g, '').trim();
  return rest ? rest[0]!.toUpperCase() + rest.slice(1) : '';
}

export function tableModel(spec: TableSpec, rows: ResolvedRow[], fpOfId: (id: string) => Fp | null = () => null): TableModel {
  const cols = spec.cols ?? DEFAULT_COLS, ascCols = spec.asc ?? !spec.cols;
  const notes = spec.note ? [spec.note].flat() : [];
  const perRow = rows.some((r) => r.spec.vs), rel = spec.vs === 'first' || perRow;
  const first = rows[0]?.f ?? null;
  const vsRow = (r: ResolvedRow) => rows.find((x) => x.spec.key === r.spec.vs || (x.spec.id && x.spec.id === r.spec.vs));
  const refOfRow = (r: ResolvedRow): Fp | null => (r.spec.vs ? vsRow(r)?.f ?? fpOfId(r.spec.vs) : first);
  // The row a row's arrows are against, named under it when the legend says "the row named under each" (a table where some row has its own `vs`): a row
  // with none of its own is against the first row, and
  // says so (Ascites 22: "Paracentesis with albumin", "Diuretics, 4 weeks" and "TIPS, 4 weeks" had arrows and no name under them, review 3531bdfa B-D3). A
  // table that compares every row with the first names it once, in the legend.
  const vsLabel = (r: ResolvedRow, n: number): string => {
    const against = r.spec.vs ? vsRow(r) : perRow && !isRef(r, n) ? rows[0] : undefined;
    return against ? `vs ${lcFirst(against.title)}` : '';
  };
  const isRef = (r: ResolvedRow, n: number) => !!r.spec.ref || (rel && !r.spec.vs && n === 0);
  // (beside a stent no row shows an HVPG, the reference row included: hv-flag.ts, F-17)
  const afterTips = (r: ResolvedRow, k: string, _n: number) => k === 'hvpg' && hvpgBesideStent(r.f);
  const paperOf = (k: string, f: Fp): { pv?: number } => { const v = paperNumber(k, f); return v == null ? {} : { pv: v }; };
  // (no number, no mark: an arrow or a colour against a missing value reads as a finding)
  const unread = (k: string): Cell => ({ k, kind: 'blank', text: '', arrow: 0, rate: null, eff: null, miss: '', sr: NOT_MEASURABLE.toLowerCase() });
  const cell = (k: string, r: ResolvedRow, n: number): Cell => {
    const base: Cell = { k, kind: 'dir', text: '', arrow: 0, rate: null, eff: null, miss: '', sr: '' };
    if (r.spec.blank?.includes(k) || readingNotMeasurable(k, r.f)) return { ...base, kind: 'blank', sr: NOT_MEASURABLE.toLowerCase() };
    if (afterTips(r, k, n)) return { ...base, kind: 'blank', sr: AFTER_TIPS_SR };   // (the HVPG after a stent is the model's, not a reading: the gradient that is read is the PPG; reviewer, 24 Nov 2026)
    if (k === 'wave') {
      if (!r.f) return { ...base, kind: 'pend', sr: 'calculating' };
      const vessel = waveVessel(r.spec, spec), trace = r.trace ?? null, max = waveScale(trace, spec), w = waveWords(trace, vessel, max);
      return { ...base, kind: 'wave', sr: w.sr, wave: { vessel, max, trace, pending: r.trace === undefined, title: w.title } };
    }
    if (!r.f || (rel && !isRef(r, n) && !refOfRow(r))) return { ...base, kind: 'pend', sr: 'calculating' };
    if (k === 'spleen' && !(fpv(k, r.f) > 0)) return { ...base, kind: 'removed', text: 'Removed', sr: 'removed' };
    if (!Number.isFinite(fpv(k, r.f))) return unread(k);
    const text = valueText(k, r.f);
    if (isRef(r, n)) return { ...base, kind: 'ref', text, rate: rel ? null : rateOf(rateAbs(k, dirAbs(k, printedFp(k, r.f)))), sr: text + unitOf(k), v: fpv(k, r.f) ?? undefined, ...paperOf(k, r.f) };
    const ref = refOfRow(r), d: number = rel ? (ref ? dirAgainst(k, r.f, ref) : 0) : dirAbs(k, printedFp(k, r.f)), v = text + unitOf(k);
    const calm = (spec.calm ?? []).includes(k) || (r.spec.calm ?? []).includes(k);
    // (a varix that is only the vein's own caliber is the word "None" in EVERY row that has it, the reference row's included:
    //  the reference row printed "None" while a row just like it printed the level dash, two marks for one fact, capture 94f3447,
    //  Varices 14. A word never wears an arrow, even where the row is lower than the reference ("None ↓↓", review 14 Dec F3; owner H2):
    //  the word says it, and the arrow's direction stays in the words a screen reader hears.)
    if (absentWord(k, fpv(k, r.f))) return { ...base, kind: 'floor', text, sr: `${text.toLowerCase()}, ${(rel ? WORDREL : WORD)[d]}` };
    const miss = (r.spec.miss ?? []).includes(k) ? 'Misses' : (r.spec.missPart ?? []).includes(k) ? 'Misses part' : '';
    return { ...base, ...paperOf(k, r.f), text, arrow: d, rate: rel ? null : rateOf(rateAbs(k, d)), eff: rel && !calm ? effOf(k, d) : null, miss,
      sr: `${rel ? WORDREL[d] : WORD[d]}, ${v}${miss ? `, ${miss.toLowerCase()} the resistance` : ''}` };
  };
  const asc = (r: ResolvedRow, n: number): Cell[] => {
    const pend = (k: string): Cell => ({ k, kind: 'pend', text: '', arrow: 0, rate: null, eff: null, miss: '', sr: 'calculating' });
    if (!r.f) return [pend('saag'), pend('tp')];
    if ((r.f.asc ?? 0) < NO_ASC) return [{ k: 'saag', kind: 'none', text: 'No ascites', arrow: 0, rate: null, eff: null, miss: '', sr: 'no ascites' }];
    const hiS = saagPortal(r.f.saag), hiP = tpHigh(r.f.tp);
    // (A SAAG, and likewise the ascitic protein, at or over its cut-off is one arrow, and one arrow wears the colour the legend gives it on every table,
    //  amber (rateAbs), not a red of its own: the arrow, its colour and its legend entry are one rule. Under it: quiet.)
    const rateS = hiS ? rateOf(rateAbs('saag', 1)) : null, rateP = hiP ? rateOf(rateAbs('tp', 1)) : null;
    if (isRef(r, n)) return [{ k: 'saag', kind: 'ref', text: fmt(r.f.saag, 1), arrow: 0, rate: rateS, eff: null, miss: '', sr: `SAAG ${fmt(r.f.saag, 1)} g/dL` }, { k: 'tp', kind: 'ref', text: fmt(r.f.tp, 1), arrow: 0, rate: rateP, eff: null, miss: '', sr: `protein ${fmt(r.f.tp, 1)} g/dL` }];
    return [
      { k: 'saag', kind: 'dir', text: fmt(r.f.saag, 1), arrow: hiS ? 1 : -1, rate: rateS, eff: null, miss: '', sr: `SAAG ${hiS ? `${SAAG_PORTAL} or more` : `under ${SAAG_PORTAL}`}, ${fmt(r.f.saag, 1)}` },
      { k: 'tp', kind: 'dir', text: fmt(r.f.tp, 1), arrow: hiP ? 1 : -1, rate: rateP, eff: null, miss: '', sr: `protein ${hiP ? `${TP_HIGH} or more` : `under ${TP_HIGH}`}, ${fmt(r.f.tp, 1)} g/dL` },
    ];
  };
  const ascRead = (r: ResolvedRow, n: number): Cell[] => asc(r, n).map((c) => (c.kind === 'pend' || c.kind === 'none' || Number.isFinite(r.f?.[c.k]) ? c : unread(c.k)));
  // (a unit names the numbers a row prints: only the reference row prints them, so a table where no row does has no units to give)
  const printsNumbers = rows.some((r, n) => isRef(r, n));
  const unitFor = (k: string) => (printsNumbers ? UNIT_SHORT[PRESS.has(k) ? 'press' : k] ?? '' : '');
  const colModels: ColModel[] = [...cols.map((k) => (k === 'wave'
    ? { k, label: WAVE_HEADING, cut: WAVE_CUT, group: '', unit: '' }
    : { k, label: COLNAMES[k] || k, cut: CUTS[k] ?? '', group: groupOf(k), unit: unitFor(k) })),
    ...(ascCols ? [{ k: 'saag', label: 'SAAG', cut: CUTS.saag ?? '', group: groupOf('saag'), unit: unitFor('saag') }, { k: 'tp', label: 'Prot.', cut: CUTS.tp ?? '', group: groupOf('tp'), unit: unitFor('tp') }] : [])];
  const headRows = rows.map((r) => ({ kicker: r.kicker, site: r.spec.site }));
  const rowModels = rows.map((r, n): RowModel => ({
    key: r.spec.key ?? r.spec.id ?? `r${n}`, i: r.i, head: headOf(headRows[n]), site: r.spec.site ?? 'none', title: r.title,
    vs: vsLabel(r, n),
    cont: n > 0 && sameHead(headRows[n - 1], headRows[n]),
    focus: !!spec.focusRow && (r.spec.key === spec.focusRow || r.spec.id === spec.focusRow),
    ref: isRef(r, n),
    cells: [...cols.map((k) => cell(k, r, n)), ...(ascCols ? ascRead(r, n) : [])],
    notes: notes.map((_, j) => noteBesideTitle([r.spec.note].flat()[j] || '', r.title)),
  }));
  // One legend, built from the table itself: what the arrows compare with, the reference row's units, the ring.
  // A table of both varix columns names their one unit once, the normal caliber said once (the legend stands on every page of a paged table).
  const bothVarix = cols.includes('gv') && cols.includes('varix');
  const unitNotes = printsNumbers ? cols.filter((k: string) => UNIT_NOTES[k] && !(bothVarix && k === 'varix')).map((k: string) => (bothVarix && k === 'gv' ? UNIT_NOTE_BOTH_VARICES : UNIT_NOTES[k]!)) : [];
  const refTitle = first ? lcFirst(rows[0].title) : 'the baseline';
  // (the baseline is named in the legend, or under each row where rows compare with rows of their own; a cell within UNCHANGED_UNDER of it, in any column, is the dash, and the key says so: L6, F1)
  // The marks the key explains are the marks the table uses, read from the cells, so a mark nobody sees is never explained
  // and a mark in a cell is never left out, on every table of every talk (capture 94f3447, Varices 14: a key listing
  // "↓ lower", "↑↑ ↓↓" and the level dash over a table of one-arrow cells and "None").
  // (While a cell's number is not in yet its mark is not known: the key then names them all, the most it can need, so the card
  //  is measured at its tallest and never grows when the numbers arrive.)
  const waiting = rowModels.some((r) => r.cells.some((c) => c.kind === 'pend'));
  const used = new Set<number>(waiting ? [-1, 0, 1] : []);
  // (the colours a comparison table's arrows wear are the colours its key names: "Green better" over a table with no green arrow, and a dark arrow nothing explained, were the Day 8 faults
  //  of the 13 Dec review. While the numbers are not in, the key names every colour a column can wear, the most it can need, so the card never grows when they arrive.)
  const eff = new Set<string>(waiting && cols.some((k) => k !== 'pvFlow') ? ['good', 'bad'] : []);
  let neutral = waiting && cols.some((k) => neutralChange(k));
  for (const r of rowModels) for (const c of r.cells) if (c.kind === 'dir') { used.add(Math.sign(c.arrow)); if (c.eff) eff.add(c.eff); else if (rel && c.arrow !== 0) neutral = true; }
  const dir = (n: number) => used.has(n);
  // (single arrows since d8cbed254: how far past normal a reading is shows in the cell's colour, amber then red, so the key says what red is.
  //  Wording as the double arrow had it, "past the red cut-off".
  //  A table against normal names it when a cell is red; while numbers are not in it names it anyway, the most the key can need, so the card never grows.)
  const red = !rel && (waiting || rowModels.some((r) => r.cells.some((c) => c.rate === 'hi')));
  const against = perRow ? 'the row named under each' : refTitle;
  const upDown = (up: string, down: string) => [dir(1) ? up : '', dir(-1) ? down : ''].filter(Boolean).join(', ');
  // (the baseline is named once, after the first mark the key explains)
  const clauses = rel
    ? [[upDown('↑ higher', '↓ lower'), ' than'], [dir(0) ? '• unchanged' : '', ' from']] as const
    : [[upDown('↑ above normal', '↓ below'), ''], [red ? 'a red ↑ is past the red cut-off' : '', ''], [dir(0) ? '• within normal' : '', '']] as const;
  let named = false;
  const parts = clauses.map(([text, join]) => {
    if (!text) return '';
    const t = rel && !named ? `${text}${join} ${against}` : text;
    named = true;
    return rel && text.startsWith('•') ? `${t}${STEADY}` : t;
  });   // (the level dash is a cell's reading too: a legend that did not name it left the "–" in a row undefined)
  const colours = [eff.has('good') ? 'green better' : '', eff.has('bad') ? 'red worse' : '', eff.size && neutral ? 'plain ink neither better nor worse' : ''].filter(Boolean).join(', ');
  const key = parts.filter(Boolean).join('; ') + (rel && colours ? `. ${colours[0]!.toUpperCase()}${colours.slice(1)}` : '');
  // (the ○ is explained from the cells the table prints, not from what the rows could blank: a row's blank list may name a column this table does not have, and a table that prints no ○ then explained
  //  one, Budd-Chiari 8, NCPH, Lobule 10; and where a table's ○ means two things the key says both, Doppler 9: review F2)
  const circles = rowModels.flatMap((r) => r.cells.filter((c) => c.kind === 'blank'));
  const circle = circleKey(circles.some((c) => c.sr !== AFTER_TIPS_SR), circles.some((c) => c.sr === AFTER_TIPS_SR));
  const legend = [key, circle, ...unitNotes, spec.foot || '']
    .filter(Boolean).map((x) => x.replace(/\.$/, '')).join('. ') + '.';
  return { cols: colModels, ascCols, rel, rows: rowModels, legend, rowHead: spec.rowHead || 'Level', noteHeads: notes };
}

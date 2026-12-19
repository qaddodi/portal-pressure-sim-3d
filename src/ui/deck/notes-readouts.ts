// The data readouts of the printed Lecture notes (owner, 14 Dec 2026: "data readouts ... to be included in notes"). A slide's data card shows a few readings of the patient it
// ends on (pressures, flows, volumes, the vital signs); on paper they are one small aligned block under the slide's key line, as a textbook sets a patient's values: the name at the
// left, the number with its unit after it, and where the value started ("from 9.5") in a column of its own, so the numbers of a block and of every block read down one grid.
// Everything comes from the card's own tile model (cards/tile-model.ts tileView: name, number, unit, the state it counts from), at the slide's end state; nothing is typed here.
// A number is said once on the page: a reading the slide's words or its chart already print is left out (readoutsOf `printed`), and the HVPG fall a response slide shows is one row
// that also says what it fell from, so the HVPG row does not say it again. The lab results are the lab table's (LAB_READINGS).
import type { Slide } from '../../decks/schema.ts';
import { LAB_KEYS, splitNumber } from './notes-labs.ts';
import type { Fp } from '../talk/slide-states.ts';
import { tileView, type TileView, type Fp as TileFp } from '../cards/tile-model.ts';
import { withResponse } from '../../decks/hp/derived-tiles.ts';
import { NOT_MEASURABLE } from '../cuts.ts';
import { readingName } from '../../decks/say/prose.ts';
import { paperWholeKey, paperWhole, paperNumber, TENTHS_PAIR } from '../text/tokens.ts';
import { fmt } from '../charts/fmt.ts';
import { hvpgBesideStent, PSG } from '../cuts.ts';

/** The readings the lab table prints instead (notes-labs.ts LAB_KEYS: ascitic fluid, serum albumin, kidney, blood count and chemistry,
 *  the encephalopathy index), so no reading is printed twice and none is lost. */
export const LAB_READINGS: ReadonlySet<string> = LAB_KEYS;

/** One row of a block: the reading's name, its number, its unit (set tight after the number for a percent or a count in thousands), and what stands beside it. */
export interface Readout {
  key: string; name: string; value: string; unit: string; tight: boolean;
  /** the unit as the card sets it, which the page's words may use instead ("65 /min") */
  card: string;
  /** what the number says besides itself: the mean of a blood pressure, where the reading started ("from 9.5"), "unchanged" */
  notes: string[];
  /** the slide's key readings, set a weight heavier */
  strong: boolean;
}

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (s: string): string => s.replace(/\s/g, ' ');
/** Whether `text` says `what` as a whole number ("5.0 kPa" is not in "15.0 kPa", "from 9.5" is not in "from 19.5"). */
function says(text: string, what: string): boolean {
  for (let i = text.indexOf(what); i >= 0; i = text.indexOf(what, i + 1)) {
    const before = text[i - 1] ?? ' ', after = text[i + what.length] ?? ' ';
    if (!/[\d.]/.test(before) && !/\d/.test(after) && !(after === '.' && /\d/.test(text[i + what.length + 1] ?? ''))) return true;
  }
  return false;
}
/** Whether two states read alike for one tile's key (the same number, to the last digit the model keeps). */
const sameReading = (a: Fp, b: Fp, k: string): boolean => {
  const x = (a as Record<string, unknown>)[k], y = (b as Record<string, unknown>)[k];
  return x === y || (typeof x === 'number' && typeof y === 'number' && Math.abs(x - y) < 1e-9);
};
/** "129/70 (90)": the pressure and, in brackets, its mean. */
const BP = /^(\d+\/\d+) \((\d+)\)$/;

/** The text the slide's charts print (their `<text>` labels): a reading a chart already labels with its unit is not printed a second time under it. */
export function chartText(svgs: string): string {
  return [...svgs.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, '')).join(' ').replace(/&nbsp;/g, ' ');
}

/** The labels a picture (a chart, the figure) prints, one per text it draws (a name, a number, a number with its unit; a text drawn twice, with its halo, once). */
export function labelsOf(svgs: string): string[] {
  const seen = new Set<string>(), out: string[] = [];
  for (const m of svgs.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
    const at = `${/\bx="([^"]*)"/.exec(m[1]!)?.[1]},${/\by="([^"]*)"/.exec(m[1]!)?.[1]}`, t = m[2]!.replace(/<[^>]+>/g, '').replace(/&nbsp;|\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t || seen.has(`${at}|${t}`)) continue;
    seen.add(`${at}|${t}`);
    out.push(t);
  }
  return out;
}

/** The change a tile says ("from 9.5", "No change") as the notes word it. */
const changeOf = (delta: string): string => (/^no change$/i.test(delta) ? 'unchanged' : delta);

/** A reading's name as the notes print it (the prose's own table of names: no mention of a model), and a unit a textbook spells out (the heart rate in beats a minute). */
const nameOf = (t: TileView): string => readingName(t.name);
const unitOf = (t: TileView): string => (t.k === 'hr' ? 'beats/min' : t.unit);

/** Whether the page already prints this reading's number: with its unit in a sentence or a label, or, for a pressure,
 *  as a label of its own (a picture labels its pressures bare, its key naming mmHg). */
function printedBy(r: Readout, printed: string, labels: readonly string[]): boolean {
  if (!/\d/.test(r.value)) return false;
  const w = (u: string): string => plain(`${r.value}${r.tight ? '' : ' '}${u}`).trim();
  if ([r.unit, r.card].some((u) => says(plain(printed), w(u)))) return true;
  // (a pressure prints whole on paper while a chart may print it with its unit and a tenth, "14.3 mmHg": the same reading when that rounds to it)
  const tenths = (t: string): string[] => [...plain(t).matchAll(/(?<![\d.])(\d+\.\d+) ?mmHg/g)].map((m) => String(Math.round(Number(m[1]))));
  if (paperWholeKey(r.key) && [printed, ...labels].some((t) => tenths(t).includes(r.value))) return true;
  const own = new Set([r.unit, r.card].map(w));
  // (a pressure's readout is whole on paper while a picture may label it bare with its decimal: the same reading when it rounds to it; a bare whole number is never taken for a pressure,
  // a figure's step markers being bare whole numbers too)
  const bare = (t: string): boolean => /^\d+\.\d+$/.test(t) && (t === r.value || (paperWholeKey(r.key) && String(Math.round(Number(t))) === r.value));
  return labels.some((t) => own.has(plain(t)) || (r.unit === 'mmHg' && bare(plain(t))));
}

/** A pressure's readout and its change on paper, whole, each rounded once from the model's own number (`f` the state, `ref` the one it counts from): never from the tenth the tile prints,
 *  which made 9.46 read 9.5 and then 10 beside a figure's 9 (design lead, 14 Dec: "Round once, from the raw value"). Null where the tile prints no number. */
function wholeOf(t: TileView, f: TileFp, ref: TileFp | null): { value: string; delta: string } | null {
  const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
  if (t.k === 'hvpgFall') return { value: t.text, delta: num(f.respFrom) ? `from ${fmt(f.respFrom, 0)} mmHg` : t.delta };
  const v = (f as Record<string, unknown>)[t.k], r0 = ref ? (ref as Record<string, unknown>)[t.k] : undefined;
  // (the number paper prints, as the words and the tables print it: tokens.ts paperNumber, the MAP as its brackets say it, the APP as the printed MAP minus the printed IAP;
  // where it started, the same way: a blood pressure "from 84" beside a table's "118/68 (85)" was the model's MAP, not the bracket's, design lead 15 Dec, NUMBERS)
  const now = paperNumber(t.k, f), was = ref ? paperNumber(t.k, ref) : null;
  if (t.k === 'map') {
    const bp = BP.exec(t.text);
    return !bp || now == null || !t.delta || was == null ? null : { value: bp[1]!, delta: now === was ? 'No change' : `from ${was}` };
  }
  if (!paperWholeKey(t.k) || !num(v) || now == null || !/\d/.test(t.text) || BP.test(t.text)) return null;
  const delta = !t.delta ? '' : num(r0) && was != null ? (now === was ? 'No change' : `from ${was}`) : paperWhole(t.delta);
  return { value: fmt(now, 0), delta };
}

function rowOf(t: TileView, whole: { value: string; delta: string } | null = null): Readout | null {
  if (t.none && t.word !== NOT_MEASURABLE) return null;
  if (t.none) return { key: t.k, name: nameOf(t), value: 'not measurable', unit: '', card: '', tight: false, notes: [], strong: t.key };
  const bp = BP.exec(t.text);
  // (a pressure or a gradient prints whole on paper, its change too, and so does the HVPG response's "from 16.5 mmHg": tokens.ts paperWholeKey, his rulings of 14 Dec; wholeOf rounds once)
  const delta = whole ? whole.delta : t.delta;
  const notes = [...(bp ? [`mean ${bp[2]}`] : []), ...(delta ? [changeOf(delta)] : [])];
  return { key: t.k, name: nameOf(t), value: whole ? whole.value : bp ? bp[1]! : t.text, unit: unitOf(t), card: t.unit, tight: t.pct, notes, strong: t.key };
}

/** What a slide's end state says as readouts: the slide's tiles in the card's order, each with the state it counts from. `before` is the state of the slide before the block
 *  (the change a slide counts from when it names none), `at` a slide's state by id. `said` holds the readings the block's own line prints, `printed` the words the page
 *  already holds, `labels` the labels its pictures print (labelsOf). */
export function readoutsOf(
  s: Slide, fp: Fp | null, before: Fp | null, at: (id: string) => Fp | null, said: ReadonlySet<string> = new Set(), printed = '', labels: readonly string[] = [], newCase = false,
): Readout[] {
  const spec = s.tiles;
  // (a hold-to-strain slide shows the maneuver live; its settled state is the patient at rest, which printed "19 mmHg" under words that say the pressure climbs: Day 6)
  if (!spec || !fp || s.controls?.strain) return [];
  // (a rule card with no case of its own that stands on a state the slide before did not show prints no patient: Stiffness 15's rule list printed case 1's LSM 12.4 under the heart-failure case)
  if (s.tool?.kind === 'criteria' && !s.vignette && before && !spec.keys.every((k) => sameReading(before, fp, k))) return [];
  const from = (d: string | boolean | null | undefined): Fp | null => (d === true ? before : typeof d === 'string' ? at(d) : null);
  // (a block that opens a new case (its own vignette) counts from nothing: "56% from 97%" set the fourth man against the first, design lead ruling A7, 14 Dec. A "from" is this patient's own)
  // (a slide that does nothing after the one that changed state counts from the block's start: Albumin 12 said "unchanged" under 11's "falls to 25")
  const ref0 = from(spec.delta);
  const ref = (newCase || s.vignette ? null : ref0 && ref0 !== before && spec.keys.every((k) => sameReading(ref0, fp, k)) ? before : ref0) as TileFp | null;
  // (the HVPG response: the fall from the slide the response counts from, a row of its own that also says what it fell from)
  const resp = spec.resp ? withResponse(fp, from(spec.resp)) : fp;
  const keys = [...spec.keys, ...(spec.resp && !spec.keys.includes('hvpgFall') ? ['hvpgFall'] : [])].filter((k) => !LAB_READINGS.has(k) && !said.has(k));
  const rows: Readout[] = [];
  // (the wedged and the sinusoidal pressure side by side keep their tenths: tokens.ts TENTHS_PAIR)
  const pair = TENTHS_PAIR.every((k) => keys.includes(k));
  for (const k of keys) {
    const t = tileView(k, (resp ?? fp) as TileFp, { ref, key: spec.key.includes(k) });
    const r = rowOf(t, pair && TENTHS_PAIR.includes(k) ? null : wholeOf(t, (resp ?? fp) as TileFp, ref));
    if (!r) continue;
    // (with a stent in, the gradient is named the PSG on paper, as the words and the table name it: his pick, 14 Dec, "PSG once a stent is in")
    if (k === 'ppg' && hvpgBesideStent(resp ?? fp)) r.name = PSG.short;
    // (a number the page already prints, in the slide's words, on its chart or in its figure, is not said again)
    if (printedBy(r, printed, labels)) continue;
    rows.push(r);
  }
  // (a start the page already says, "the HVPG from 16.6 mmHg to 14.5 mmHg", is not said again beside the number)
  for (const r of rows) r.notes = r.notes.filter((n) => !n.startsWith('from ') || !says(plain(printed), n) && !printedBy({ ...r, value: n.slice(5) }, printed, labels));
  // (the fall row says what the HVPG fell from: the HVPG row beside it does not say it again)
  const fall = rows.find((r) => r.key === 'hvpgFall');
  if (fall) {
    const from0 = /^from ([\d.]+)/.exec(fall.notes.find((n) => n.startsWith('from ')) ?? '')?.[1];
    const h = rows.find((r) => r.key === 'hvpg');
    if (h && from0) h.notes = h.notes.filter((n) => n !== `from ${from0}`);
  }
  return rows;
}

/** The block's readouts as the page prints them: one paragraph of rows (`.rd`), each row's name, number, unit and notes in a cell of their own, so the grid in the paper's stylesheet
 *  (READOUT_CSS) aligns them; saved to a file with no sheets the rows run on in a line, a middle dot between them. */
export function readoutsHTML(rows: readonly Readout[]): string {
  if (!rows.length) return '';
  const noted = rows.some((r) => r.notes.length);
  const cells = rows.map((r) => {
    // (a value that is words, "not measurable", is set as words, the label's size and soft ink, never at the number's display size: Sites 7, 14 Dec)
    const said = !/\d/.test(r.value);
    // (a number is cut at its decimal point into two cells, the whole part right-aligned and the fraction left-aligned, so every block's numbers stand on their points: splitNumber, notes-labs.ts)
    const tag = r.strong ? 'b' : 'span', { whole, frac } = splitNumber(r.value);
    const num = said ? `<span class="said">${esc(r.value)}</span><span class="nf"></span>` : `<${tag} class="n">${esc(whole)}</${tag}><${tag} class="nf">${esc(frac)}</${tag}>`;
    const unit = `<span class="u${r.tight ? ' t' : ''}">${esc(r.unit)}</span>`;
    const note = r.notes.length ? ` <span class="was">${esc(r.notes.join(', '))}</span>` : ' <span class="was"></span>';
    return `<span class="st"><span class="sl">${esc(r.name)}</span> ${num}${r.tight ? '' : ' '}${unit}${note}<span class="rule"></span></span>`;
  });
  return `<p class="rd${noted ? ' noted' : ''}">${cells.join('<span class="sep"> &nbsp;·&nbsp; </span>')}</p>`;
}

/** The readouts' look on a sheet: a grid of four columns (name, number, unit, note) shared by the rows, a hairline under each row, the number set large and right-aligned in tabular
 *  figures so the last digits stand over each other, its unit small after it, the note small and quiet at the right. */
export const READOUT_CSS = `
.rd .rule { display: none; }
/* (min-width: a readout grid beside the floats of a plate is set only where its columns fit; at its auto width it took the 0 mm left beside a
   full-width figure and printed its words past the sheet's edge, Doppler 3 on the iPhone sheet, 15 Dec 2026) */
/* (five columns in every block, the same in all: the name, the number's whole part, its fraction, the unit, the note, empty where a block has none. Each of the four has a least width that holds
   the longest value, unit and note of the notes in a block of a column's width, so the decimal points, the units and the notes of every block stand in one place down the sheet; in a narrower
   block the least width shrinks with it, and a column may still grow to its content (never a collision). It was the content that set the widths, each block its own: "121/60" and "144/80" stood
   a hand apart, and "1.7 L/min" and "2.0 L" put their points three places, 15 Dec) */
.full.paged .screen .rd { --rd-w: minmax(min(17.5mm, 20%), auto); --rd-f: minmax(min(6mm, 7%), auto); --rd-u: minmax(min(16mm, 18%), auto); --rd-n: minmax(min(27mm, 30%), auto);
  min-width: min-content; display: grid; grid-template-columns: 1fr var(--rd-w) var(--rd-f) var(--rd-u) var(--rd-n); align-items: baseline; margin-top: 4mm; border-top: .5pt solid var(--rule); }
.full.paged .screen .rd:first-child { margin-top: 0; }
.full.paged .rd .sep { display: none; }
.full.paged .rd .st { display: contents; }
.full.paged .rd .st > * { padding: 2.2mm 0 2.4mm; }
.full.paged .rd .rule { grid-column: 1 / -1; display: block; height: 0; padding: 0; border-bottom: .5pt solid var(--rule); }
.full.paged .rd .sl { padding-right: 4mm; font-size: 6.4pt; line-height: 1.2; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--ink-3); }
.full.paged .rd :is(.n, .nf) { font-size: 14pt; line-height: 1; font-weight: 600; letter-spacing: -.01em; color: var(--ink); white-space: nowrap; font-variant-numeric: tabular-nums; }
.full.paged .rd .n { text-align: right; } .full.paged .rd .nf { text-align: left; }
.full.paged .rd .said { text-align: right; font-size: 9pt; line-height: 1.2; font-weight: 500; color: var(--ink-2); white-space: nowrap; }
.full.paged .rd .u { text-align: left; padding-left: 1.2mm; font-size: 9pt; line-height: 1; font-weight: 500; color: var(--ink-2); white-space: nowrap; }
.full.paged .rd .u.t { padding-left: 0; }
.full.paged .rd .was { text-align: right; padding-left: 4mm; font-size: 7.6pt; line-height: 1.2; font-weight: 500; color: var(--ink-3); font-variant-numeric: tabular-nums; white-space: nowrap; }
`;

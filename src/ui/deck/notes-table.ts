// A talk's summary table (`visual: 'table'`) printed in the notes where the slide shows it (owner, 14 Dec 2026, his pick on the card "Should the notes print each talk's summary comparison
// table?": "Print the tables"). The notes printed nothing for it, so a talk whose cover says "Ends with a comparison table" ended without one (Sites 12, and about 40 talks).
// The cells are the card's own (talk/table-model.ts tableModel: the reference row's numbers, an arrow on every other row against it, the same cut-offs, the same legend), so paper and screen
// never disagree.
// A row other than the reference prints its arrows alone, as the card does (owner, 14 Dec, 9:54 AM ET: "arrows only in tables no numbers");
// the reference row and the normal ranges carry the numbers. The table is set across both columns
// (`figure.pic.wide`, notes-pages.ts wideStep), numbered in a sequence of its own ("Table 1"), its legend as its caption. A table whose numbers are not all known prints nothing: never a stand-in.
// The trial tables keep their own form (notes-trials.ts); the Doppler column is a trace the paper has no picture of, so it is left off.
import { paperWords } from '../charts/svg.ts';
import type { Deck, Slide, TableRowSpec, TableSpec } from '../../decks/schema.ts';
import { tableModel, type Cell, type Fp, type ResolvedRow } from '../talk/table-model.ts';
import { bakedById } from '../charts/baked/store.ts';
import { fact, type Fact } from '../../clinical/facts.ts';
import { GAPS } from './notes-type.ts';
import { hvpgBesideStent, PSG } from '../cuts.ts';
import { paperWholeKey } from '../text/tokens.ts';
import { fmt } from '../charts/fmt.ts';

const esc = (t: unknown): string => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** The measure, mm, and one of its two columns (notes-wrap.ts colOf: a 6 mm gutter). */
export const MEASURE_MM = 186, COLUMN_MM = (MEASURE_MM - 6) / 2;
/** The widest the row names stand before they wrap, mm; the most of a column its widest row may leave empty (design lead's A10 ruling, 14 Dec pm). */
export const LABEL_MAX_MM = 45, EMPTY_MAX = 0.4;
/** A column's room past its widest row: its widest row fills 1 / ROOM of it, so no column is more than EMPTY_MAX empty. */
const ROOM = 1.25;
/** Each cell's padding to the right, mm (summaryTableCSS): the row names', the numbers'. */
export const LABEL_PAD_MM = 3, NUM_PAD_MM = 2.4;
export { textMm } from './notes-advance.ts';
import { textMm } from './notes-advance.ts';
/** The sizes the table's words print at, pt (notes-labs.ts labsCSS, summaryTableCSS): a cell and a row's name, its heads in spaced capitals, a site over its rows. */
/** (owner, 16 Dec, on Variceal bleed Table 9: "MUCH BIGGER font and bigger bolder arrows in these tables": the table's words were 7.6 pt and its arrows a hair larger, set across the page's whole
 *  measure with the room beside them empty. A summary table is the page's one quick-read comparison, so its words are the notes' body size and its arrows and dots are nearly twice that,
 *  in the heaviest weight the PDF's symbols face has (the heavier stroke is the size). One source: the stylesheet below and the tests read these.) */
/** How wide a mark prints, mm: its arrows (PT.arrow tall) side by side, or a dot. */
const markMm = (n: number | string | null | undefined): number => {
  const k = Math.min(1, Math.abs(Number(n)));
  return k === 0 || !Number.isFinite(k) ? textMm('•', PT.cell * 1.7) : PT.arrow * ARROW_RATIO * (25.4 / 72);
};
export const PT = { cell: 10.6, head: 7.6, site: 6.8, note: 7.6, arrow: ARROW_PT, ref: 10.6 } as const;
/** A summary table's columns, mm: the row names as wide as the longest (LABEL_MAX_MM at most, where they wrap), each column of numbers as wide as its widest row leaves at most
 *  EMPTY_MAX of it empty, and the table as wide as they add up to, never past the measure (design lead's A10 ruling, 14 Dec pm: tables at the width their content needs; set at the full
 *  measure, a table of three columns of arrows left each 90% empty). */
export function tableCols(m: { rowHead: string; cols: readonly { k: string; label: string; unit?: string | null }[]; rows: readonly { title: string; head?: string | null; cells: readonly Cell[] }[] },
  label: (c: { k: string; label: string }) => string = (c) => c.label, numbers: ReadonlySet<string> = new Set()): { label: number; cols: number[]; total: number } {
  const lab = Math.max(textMm(m.rowHead, PT.head, 0.12, true), ...m.rows.map((r) => Math.max(textMm(r.title, PT.cell), r.head ? textMm(r.head, PT.site, 0.12, true) : 0)));
  const cell = (c: Cell | undefined, k: string): number => {
    if (!c || c.kind === 'none') return 0;
    // (the arrows and dots stand at their own, larger size)
    if (c.kind === 'ref') return textMm(refText(c), PT.ref);
    if (c.kind === 'blank') return textMm('○', PT.arrow);
    if (c.kind === 'removed' || c.kind === 'floor') return textMm(c.kind === 'floor' ? c.text : 'Removed', PT.cell);
    return (numbers.has(k) && c.text ? textMm(`${paperNumber(k, c.text)} `, PT.cell) : 0) + markMm(c.arrow);
  };
  const body = (c: { k: string; unit?: string | null }, j: number): number => Math.max(c.unit ? textMm(c.unit, PT.head) : 0, ...m.rows.map((r) => cell(r.cells[j], c.k)));
  // (a head wraps between its words, so a column needs only its longest word; it is planned at its whole head while the table fits the measure)
  const word = (t: string): number => Math.max(...t.split(/\s+/).map((w) => textMm(w, PT.head, 0.12, true)));
  const ideal = m.cols.map((c, j) => Math.max(textMm(label(c), PT.head, 0.12, true), body(c, j)) * ROOM + NUM_PAD_MM);
  const least = m.cols.map((c, j) => Math.max(word(label(c)), body(c, j)) + NUM_PAD_MM);
  const sum = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0);
  const wantLab = Math.max(20, Math.min(LABEL_MAX_MM, lab * ROOM)) + LABEL_PAD_MM, floorLab = Math.max(20, Math.min(LABEL_MAX_MM, lab)) + LABEL_PAD_MM;
  // (the row names keep their room first: with it squeezed, the notes under a name wrapped a word a line and the rows stood taller than the sheet, Gastric varices p13)
  if (sum(ideal) + wantLab <= MEASURE_MM) return { label: wantLab, cols: ideal, total: wantLab + sum(ideal) };
  const room = MEASURE_MM - floorLab, over = sum(ideal) - sum(least), t = over > 0 ? Math.max(0, Math.min(1, (room - sum(least)) / over)) : 1;
  const cols = ideal.map((x, j) => least[j]! + t * (x - least[j]!));
  return { label: Math.min(wantLab, MEASURE_MM - sum(cols)), cols, total: MEASURE_MM };
}

/** A row's patient: a slide's numbers (`fpAt`), or a patient of its own as the build worked it out (the baked file's `tables`; `own` in a test). */
export function tableRows(d: Deck, s: Slide, fpAt: (id: string) => Fp | null, own?: (slide: string, j: number) => Fp | null): ResolvedRow[] | null {
  const spec = s.table;
  if (!spec?.of.length) return null;
  const baked = own ? null : bakedById(d.id);
  const ownOf = own ?? ((slide: string, j: number): Fp | null => (baked?.tables?.[slide]?.[j] as Fp | null | undefined) ?? null);
  const rows = spec.of.map((sp, j): ResolvedRow => {
    const r: TableRowSpec = typeof sp === 'string' ? { id: sp } : sp;
    const at = r.id ? d.slides.findIndex((x) => x.id === r.id) : -1, sl = at >= 0 ? d.slides[at] : null;
    const f = r.id ? fpAt(r.id) : ownOf(s.id, j);
    return { spec: r, i: at >= 0 ? at + 1 : -1, f, title: r.title ?? sl?.title ?? '', kicker: r.kicker ?? sl?.kicker ?? '' };
  });
  return rows.every((r) => r.f) ? rows : null;
}

/** The normal range of a column, the table's first row (owner, 14 Dec 2026: "normal ranges ... first line", "Ranges", "one row"; his pick: "Use these, dash WHVP/FHVP"). Each is a fact with its
 *  source (src/clinical/facts.ts); a column with none prints a dash (the WHVP and FHVP have no normal range of their own in the sources read), and the ascites columns read "No ascites". */
const NORMAL: Readonly<Record<string, () => Fact>> = {
  pv: () => fact('pv.normal'), ra: () => fact('ra.normal'), hvpg: () => fact('hvpg.range-1-dash-5-mmhg'), ppg: () => fact('ppg.le-5-mmhg'),
};
/** A range as its cell prints it: the fact's text without the unit, which the unit row carries. */
export const normalCell = (k: string): string => {
  const f = NORMAL[k]?.() ?? null;
  return f ? f.text.replace(new RegExp(`\\s*${f.unit}$`), '') : '';
};
/** The first row: the normal ranges, or '' where fewer than two columns have one (a table of other readings: a row of dashes says nothing). */
function normalRow(cols: readonly { k: string }[], asc: boolean): string {
  // (the ascites columns, at the end of the model's columns, are one cell: no ascites is normal)
  const cells = cols.filter((c) => !(asc && (c.k === 'saag' || c.k === 'tp'))).map((c) => normalCell(c.k));
  if (cells.filter(Boolean).length < 2) return '';
  const tds = cells.map((t) => (t ? `<td class="tr"><span class="n">${esc(t)}</span></td>` : '<td class="tr tz">–</td>')).join('');
  return `<tr class="nr"><th scope="row">Normal range</th>${tds}${asc ? '<td class="tr tw" colspan="2">No ascites</td>' : ''}</tr>`;
}

/** A line of the table's words never ends on a word alone: the last two stay together ("congestion of zone 3", not "…zone" over a stranded "3"; Lobule 11, review T3, 15 Dec). */
export const noOrphan = (t: string): string => t.replace(/ (?=[^ ]+$)/, '\u00a0');

export { ARROW_GAP_MM, ARROW_PATH, ARROW_PT, ARROW_RATIO, markHTML, marksAsText } from './notes-arrows.ts';
import { ARROW_GAP_MM, ARROW_PT, ARROW_RATIO, markHTML, oneArrow } from './notes-arrows.ts';
/** The card's own notes in the words of a textbook: "HE risk is the model's own index, 0 to 1" is "HE risk is an index from 0 to 1" (no "model" in print, owner 14 Dec). */
export const paperLegend = (t: string): string => paperWords(t).replace(/\bthe model['’]s own index, 0 to 1,/g, 'an index from 0 to 1,').replace(/\bthe model['’]s (?:own )?(?=\w)/g, '');

/** The card's legend as paper says it: each of its arrows (↑ ↓) is the table's own, small. */
export const legendHTML = (t: string): string => esc(t).replace(/(a red )([↑↓])/g, (_m, w: string, a: string) => w + oneArrow(a === '↑' ? 'up' : 'down', ' ar-s ar-red'))
  .replace(/↑/g, oneArrow('up', ' ar-s')).replace(/↓/g, oneArrow('down', ' ar-s'));

// (the row's own paper number, c.pv: a low station is its high one less the gradient, so the row's stations subtract; the cell's raw value alone where it has none)
const refText = (c: Cell): string => (paperWholeKey(c.k) && c.k !== 'map' && c.pv != null && /\d/.test(c.text) ? String(c.pv)
  : paperWholeKey(c.k) && c.k !== 'map' && typeof c.v === 'number' && Number.isFinite(c.v) && /\d/.test(c.text) ? fmt(c.v, 0) : c.text);
/** A pressure prints whole on paper (tokens.ts paperWholeKey, owner 14 Dec): the cell's tile decimals are the screen's. */
const paperNumber = (k: string, text: string, pv?: number): string => (pv != null && paperWholeKey(k) && k !== 'map' ? String(pv)
  : paperWholeKey(k) && Number.isFinite(parseFloat(text)) ? String(Math.round(parseFloat(text))) : text);
function cellHTML(c: Cell, numbers: ReadonlySet<string> = new Set()): string {
  switch (c.kind) {
    // (a pressure or a gradient prints whole on paper, as in the words: tokens.ts paperWholeKey, "Round gradients whole too", 14 Dec; rounded once, from the model's own number, never
    // from the tenth the card prints: 9.46 went 9.5 then 10 beside a figure's 9, design lead, 14 Dec)
    case 'ref': return `<td class="tr"${c.rate ? ` data-rate="${c.rate}"` : ''}><span class="n">${esc(refText(c))}</span></td>`;
    case 'blank': return '<td class="tr tz">○</td>';
    case 'removed': return '<td class="tr tw">Removed</td>';
    case 'floor': return `<td class="tr tw">${esc(c.text)}</td>`;
    case 'none': return `<td class="tr tw" colspan="2">${esc(c.text)}</td>`;
    default: {
      const tone = c.eff ? ` data-eff="${c.eff}"` : c.rate ? ` data-rate="${c.rate}"` : '';
      // (the arrow alone: "arrows only in tables no numbers", owner, 14 Dec 9:54 AM ET; "↑ 9" beside a reference row's 9 read as a fault. The number is the reference row's to carry)
      // (a column the deck names in `numbers` prints the patient's number, then its arrow, where arrows alone cannot tell rows apart: TIPS complete's 8, 10 and 12 mm stents, owner, 15 Dec)
      const num = numbers.has(c.k) && c.text ? `<span class="n">${esc(paperNumber(c.k, c.text, c.pv))}</span> ` : '';
      return `<td class="tr${c.arrow === 0 ? ' tz' : ''}"${tone}>${num}<span class="ta">${markHTML(c.arrow)}</span>${c.miss ? `<span class="ls">${esc(c.miss)}</span>` : ''}</td>`;
    }
  }
}

/** The table of the block's first summary table slide (the whole table, once, where a slide's share of it was cut over several slides), or '' where there is none, it is a table of trials
 *  (notes-trials.ts prints those), or a number is not known. `no` is the table's number. */
export function summaryTableHTML(d: Deck, parts: readonly Slide[], fpAt: (id: string) => Fp | null, no: number, own?: (slide: string, j: number) => Fp | null): string {
  const s = parts.find((p) => p.table?.of?.length);
  if (!s?.table) return '';
  const spec: TableSpec = { ...s.table, cols: (s.table.cols ?? undefined)?.filter((k) => k !== 'wave') };
  delete spec.window;
  const rows = tableRows(d, { ...s, table: spec }, fpAt, own);
  if (!rows) return '';
  const m = tableModel(spec, rows, fpAt), numbers = new Set(spec.numbers ?? []);
  if (m.rows.some((r) => r.cells.some((c) => c.kind === 'pend'))) return '';
  const units = m.cols.some((c) => c.unit);
  // (once a stent is in, the gradient is the PSG (his pick, 14 Dec 9:18 AM ET: "PSG once a stent is in"): the column is named for what its rows read, both where a row before the stent
  // stands with those after it)
  const stented = rows.filter((r) => hvpgBesideStent(r.f)).length, label = (c: { k: string; label: string }): string =>
    paperWords(c.k !== 'ppg' || !stented ? c.label : stented === rows.length ? PSG.short : `${c.label} · ${PSG.short}`);
  const head = `<thead><tr><th scope="col">${esc(m.rowHead)}</th>${m.cols.map((c) => `<th scope="col" class="tr">${esc(label(c))}</th>`).join('')}</tr>`
    // (each unit under its own heading, set like it: one "mmHg" centred over six columns stood between two headings and belonged to neither (Ascites 6, Table 1, review item 33, 14 Dec))
    + (units ? `<tr class="tu"><th></th>${m.cols.map((c) => `<th class="tr">${esc(c.unit)}</th>`).join('')}</tr>` : '')
    + '</thead>';
  const body = m.rows.map((r) => {
    const under = [r.vs, ...r.notes].filter(Boolean).map((t) => `<span class="ls">${esc(noOrphan(t))}</span>`).join('');
    const site = r.head && !r.cont ? `<span class="th-site">${esc(r.head)}</span>` : '';
    return `<tr${r.ref ? ' class="ref"' : ''}><th scope="row">${site}${esc(noOrphan(r.title))}${under}</th>${r.cells.map((c) => cellHTML(c, numbers)).join('')}</tr>`;
  }).join('');
  const normal = normalRow(m.cols, m.ascCols);
  const both = stented > 0 && stented < rows.length && m.cols.some((c) => c.k === 'ppg');
  const legend = legendHTML(paperLegend(both ? `${m.legend} ${PSG.short}: the gradient with a shunt in.` : m.legend));
  const cap = `<p class="pic-cap"><b class="tk-no">Table ${no}</b><span class="fk-name"> ${legend}</span></p>`;
  // (one that fits a column is set in the column, the other column left to the words (A10 ruling); at its measure, flush left, its columns as its content plans them, each its share of
  // the measure (design lead, 15 Dec, L8: tables at 50 to 75% of the width left the rest of the measure blank in about every talk). `data-mm`: each column's planned width)
  const w = tableCols(m, label, numbers), mm = (x: number): string => `${x.toFixed(1)}mm`, sum = w.label + w.cols.reduce((a, x) => a + x, 0);
  const col = (x: number): string => `<col style="width:${((100 * x) / sum).toFixed(2)}%" data-mm="${x.toFixed(1)}">`;
  const cg = `<colgroup>${col(w.label)}${w.cols.map(col).join('')}</colgroup>`;
  return `<figure class="pic${w.total > COLUMN_MM ? ' wide' : ''} tbl" style="--tw:${mm(w.total)}"><table class="labs tsum" style="width:100%" data-mm="${w.total.toFixed(1)}">${cg}${head}`
    + `<tbody>${normal}${body}</tbody></table>${cap}</figure>`;
}

/** The summary table's type on paper: the labs table's ruling (notes-labs.ts labsCSS), the numbers right-aligned in tabular figures, a site over its rows in small capitals, an arrow in the
 *  card's tones (red past the red cut-off or worse, green better), alone in its cell. */
export const summaryTableCSS = (S: string): string => `
  ${S} figure.tbl { margin: 0; }
  /* (under its heading's key line, a line's room before the table's top rule: it stood 1 mm under it, TIPS complete, 14 Dec) */
  ${S} .top > figure.tbl { margin-top: ${GAPS.line}; }
  /* (a table is at its measure, a column's or the page's, flush left, its caption on its left edge (design lead, 15 Dec, L8: tables at half to three quarters of the width); one that fits a
     column is set in a column (A10 ruling, 14 Dec pm: across the page its columns stood up to 90% empty). Its columns keep the shares its content plans (table-layout fixed) */
  ${S} figure.pic.tbl, ${S} .wide-band figure.pic.tbl { width: 100%; max-width: 100%; margin-left: 0; margin-right: 0; }
  ${S} figure.pic.tbl > .pic-cap { contain: inline-size; }
  /* (the type of a summary table, PT above: the words at the body's size, the heads larger, the marks and dots at 1.5 times the words in the heaviest weight the PDF's symbols face carries) */
  ${S} .labs.tsum { table-layout: fixed; max-width: 100%; font-size: ${PT.cell}pt; line-height: ${(PT.cell * 1.25).toFixed(1)}pt; }
  ${S} .labs.tsum thead th { font-size: ${PT.head}pt; }
  ${S} .labs.tsum .ls { font-size: ${PT.note}pt; line-height: ${(PT.note * 1.25).toFixed(1)}pt; }
  ${S} .labs.tsum tr.ref td .n { font-size: ${PT.ref}pt; }
  ${S} figure.pic.tbl.trials-tbl { width: 100%; }
  ${S} figure.tbl .labs { margin-top: 0; }
  ${S} .labs.tsum th[scope="row"] { vertical-align: top; padding-right: 3mm; }
  ${S} .labs.tsum .th-site { display: block; margin-bottom: .3mm; font-size: ${PT.site}pt; line-height: 1.2; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--ink-3); }
  ${S} .labs.tsum .tr { text-align: center; white-space: nowrap; padding-left: 1.2mm; padding-right: 1.2mm; font-variant-numeric: tabular-nums; }
  ${S} .labs.tsum thead tr.tu th { padding-top: 0; border-bottom: .5pt solid var(--ink); font-weight: 400; letter-spacing: 0; text-transform: none; }
  ${S} .labs.tsum thead tr:first-child th { border-bottom: 0; padding-bottom: .4mm; }
  /* (a head wraps between its words when the table is tight (tableCols plans a column at its longest word then), its lines standing on the bottom) */
  ${S} .labs.tsum thead tr:first-child th.tr { white-space: normal; vertical-align: bottom; }
  ${S} .labs.tsum thead tr:only-child th { border-bottom: .5pt solid var(--ink); padding-bottom: 1.2mm; }
  ${S} .labs.tsum tr.ref td .n { font-weight: 600; }
  /* (the normal ranges: the first row, in the label's soft ink, set apart from the patients by the table's ink rule under it) */
  ${S} .labs.tsum tr.nr :is(th, td) { color: var(--ink-2); }
  ${S} .labs.tsum tbody tr.nr + tr :is(th, td) { border-top: .5pt solid var(--ink); }
  /* (the arrows are SVG shapes, PT.arrow tall, filled in the cell's colour (the tone is the .ta's); a dot is a text mark, larger than the words) */
  ${S} figure.tbl .ar { display: inline-block; height: ${PT.arrow}pt; width: ${(PT.arrow * ARROW_RATIO).toFixed(2)}pt; fill: currentColor; vertical-align: middle; }
  ${S} figure.tbl.pic .ar.ar + .ar { margin: 0 0 0 ${ARROW_GAP_MM}mm; }
  /* (a row of arrows is read across its middle: its name and its marks stand on the row's centre line, the reference row and the ranges on their top as before) */
  ${S} .labs.tsum tbody tr:not(.ref):not(.nr) th[scope="row"], ${S} .labs.tsum tbody tr:not(.ref):not(.nr) td.tr { vertical-align: middle; }
  ${S} .labs.tsum .ta { line-height: 1; }
  ${S} .labs.tsum .tz .ta { font-size: 1.7em; font-weight: 600; }
  /* (the legend's arrows, in the caption's line: the same size as the cells' they key, never a smaller stand-in; only their gaps and the line they stand on are the caption's) */
  ${S} figure.tbl .ar.ar-s { margin: 0 .1em; vertical-align: middle; }
  /* (the legend's "a red" arrow is red, as the cells it keys are) */
  ${S} figure.tbl .ar.ar-red { color: var(--accent); }
  ${S} figure.tbl.pic .ar.ar-s.ar-s + .ar-s { margin: 0 .1em 0 .3em; }
  ${S} .labs.tsum .tz { color: var(--ink-3); }
  ${S} .labs.tsum .tw { color: var(--ink-2); }
  /* (the tone is the arrow's: the number stays in the text's ink) */
  ${S} .labs.tsum [data-rate="hi"] .ta, ${S} .labs.tsum [data-eff="bad"] .ta, ${S} .labs.tsum tr.ref [data-rate="hi"] { color: var(--accent); }
  ${S} .labs.tsum [data-eff="good"] .ta { color: var(--ok); }
  ${S} .labs.tsum [data-eff="good"] .ta .ar { fill: none; }
  ${S} .labs.tsum [data-eff="good"] .ta .ar path { stroke-width: 1.35; }
  ${S} .labs.tsum td .ls { text-align: center; }
  ${S} figure.tbl .pic-cap { margin-top: 1.6mm; }
`;

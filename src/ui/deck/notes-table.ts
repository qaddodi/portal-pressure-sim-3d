// A talk's summary table (`visual: 'table'`) printed in the notes where the slide shows it (owner, 14 Dec 2026, his pick on the card "Should the notes print each talk's summary comparison
// table?": "Print the tables"). The notes printed nothing for it, so a talk whose cover says "Ends with a comparison table" ended without one (Sites 12, and about 40 talks).
// The cells are the card's own (talk/table-model.ts tableModel: the reference row's numbers, an arrow on every other row against it, the same cut-offs, the same legend), so paper and screen
// never disagree. Paper has no hover, so a row's arrow carries its number after it in the soft ink (the card keeps the number in its hover). The table is set across both columns
// (`figure.pic.wide`, notes-pages.ts wideStep), numbered in a sequence of its own ("Table 1"), its legend as its caption. A table whose numbers are not all known prints nothing: never a stand-in.
// The trial tables keep their own form (notes-trials.ts); the Doppler column is a trace the paper has no picture of, so it is left off.
import type { Deck, Slide, TableRowSpec, TableSpec } from '../../decks/schema.ts';
import { tableModel, type Cell, type Fp, type ResolvedRow } from '../talk/table-model.ts';
import { bakedById } from '../charts/baked/store.ts';
import { fact, type Fact } from '../../clinical/facts.ts';
import { GAPS } from './notes-type.ts';
import { hvpgBesideStent, PSG } from '../../engine/hv-flag.ts';

const esc = (t: unknown): string => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** The measure the table is set across, CSS px (both columns of a Letter or A4 sheet, and of the iPhone's sheet: 186 mm). */
export const TABLE_W = 703;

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

/** The columns' units as runs: one unit over the columns that share it ("mmHg" once over the six pressures), as the card's unit row spans them. */
export function unitRuns(units: readonly string[]): { unit: string; span: number }[] {
  const out: { unit: string; span: number }[] = [];
  for (const u of units) { const last = out.at(-1); if (last && last.unit === u) last.span++; else out.push({ unit: u, span: 1 }); }
  return out;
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

const ARROW: Readonly<Record<string, string>> = { 2: '↑↑', 1: '↑', 0: '•', '-1': '↓', '-2': '↓↓' };

function cellHTML(c: Cell): string {
  const n = (t: string): string => (t ? `<span class="tv">${esc(t)}</span>` : '');
  switch (c.kind) {
    case 'ref': return `<td class="tr"${c.rate ? ` data-rate="${c.rate}"` : ''}><span class="n">${esc(c.text)}</span></td>`;
    case 'blank': return '<td class="tr tz">○</td>';
    case 'removed': return '<td class="tr tw">Removed</td>';
    case 'floor': return `<td class="tr tw">${esc(c.text)}</td>`;
    case 'none': return `<td class="tr tw" colspan="2">${esc(c.text)}</td>`;
    default: {
      const tone = c.eff ? ` data-eff="${c.eff}"` : c.rate ? ` data-rate="${c.rate}"` : '';
      // (the number, then its arrow small after it, as the approved table set a value in every cell: docs/approved/comparison-table.md, 27 Nov update item 2)
      return `<td class="tr${c.arrow === 0 ? ' tz' : ''}"${tone}>${n(c.text)}<span class="ta">${ARROW[String(c.arrow)] ?? ''}</span>${c.miss ? `<span class="ls">${esc(c.miss)}</span>` : ''}</td>`;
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
  const m = tableModel(spec, rows, fpAt);
  if (m.rows.some((r) => r.cells.some((c) => c.kind === 'pend'))) return '';
  const units = m.cols.some((c) => c.unit);
  // (once a stent is in, the gradient is the PSG (his pick, 14 Dec 9:18 AM ET: "PSG once a stent is in"): the column is named for what its rows read, both where a row before the stent
  // stands with those after it)
  const stented = rows.filter((r) => hvpgBesideStent(r.f)).length, label = (c: { k: string; label: string }): string =>
    (c.k !== 'ppg' || !stented ? c.label : stented === rows.length ? PSG.short : `${c.label} · ${PSG.short}`);
  const head = `<thead><tr><th scope="col">${esc(m.rowHead)}</th>${m.cols.map((c) => `<th scope="col" class="tr">${esc(label(c))}</th>`).join('')}</tr>`
    + (units ? `<tr class="tu"><th></th>${unitRuns(m.cols.map((c) => c.unit)).map((u) => `<th class="tu1"${u.span > 1 ? ` colspan="${u.span}"` : ''}>${esc(u.unit)}</th>`).join('')}</tr>` : '')
    + '</thead>';
  const body = m.rows.map((r) => {
    const under = [r.vs, ...r.notes].filter(Boolean).map((t) => `<span class="ls">${esc(t)}</span>`).join('');
    const site = r.head && !r.cont ? `<span class="th-site">${esc(r.head)}</span>` : '';
    return `<tr${r.ref ? ' class="ref"' : ''}><th scope="row">${site}${esc(r.title)}${under}</th>${r.cells.map(cellHTML).join('')}</tr>`;
  }).join('');
  const normal = normalRow(m.cols, m.ascCols);
  const both = stented > 0 && stented < rows.length && m.cols.some((c) => c.k === 'ppg');
  const legend = both ? `${m.legend} ${PSG.short}: the gradient with a stent in.` : m.legend;
  const cap = `<p class="pic-cap"><b class="tk-no">Table ${no}</b><span class="fk-name"> ${esc(legend)}</span></p>`;
  return `<figure class="pic wide tbl" style="--wide:${TABLE_W}"><table class="labs tsum">${head}<tbody>${normal}${body}</tbody></table>${cap}</figure>`;
}

/** The summary table's type on paper: the labs table's ruling (notes-labs.ts labsCSS), the numbers right-aligned in tabular figures, a site over its rows in small capitals, an arrow in the
 *  card's tones (red past the red cut-off or worse, green better), its number after it in the soft ink. */
export const summaryTableCSS = (S: string): string => `
  ${S} figure.tbl { margin: 0; }
  /* (under its heading's key line, a line's room before the table's top rule: it stood 1 mm under it, TIPS complete, 14 Dec) */
  ${S} .top > figure.tbl { margin-top: ${GAPS.line}; }
  /* (a table spans the measure, as a journal sets one: shrunk to its numbers it stopped a fifth short of the right margin, under the page's rule (Sites 10, 14 Dec)) */
  ${S} figure.pic.tbl { width: 100%; max-width: none; }
  ${S} figure.tbl .labs { margin-top: 0; }
  ${S} .labs.tsum th[scope="row"] { vertical-align: top; padding-right: 3mm; }
  ${S} .labs.tsum .th-site { display: block; margin-bottom: .3mm; font-size: 6pt; line-height: 1.2; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--ink-3); }
  ${S} .labs.tsum .tr { text-align: right; white-space: nowrap; padding-right: 2.4mm; font-variant-numeric: tabular-nums; }
  ${S} .labs.tsum thead tr.tu th { padding-top: 0; border-bottom: .5pt solid var(--ink); font-weight: 400; letter-spacing: 0; text-transform: none; }
  ${S} .labs.tsum thead tr.tu th.tu1 { text-align: center; }
  ${S} .labs.tsum thead tr:first-child th { border-bottom: 0; padding-bottom: .4mm; }
  ${S} .labs.tsum thead tr:only-child th { border-bottom: .5pt solid var(--ink); padding-bottom: 1.2mm; }
  ${S} .labs.tsum tr.ref td .n { font-weight: 600; }
  /* (the normal ranges: the first row, in the label's soft ink, set apart from the patients by the table's ink rule under it) */
  ${S} .labs.tsum tr.nr :is(th, td) { color: var(--ink-2); }
  ${S} .labs.tsum tbody tr.nr + tr :is(th, td) { border-top: .5pt solid var(--ink); }
  ${S} .labs.tsum .ta { display: inline-block; min-width: 1.5em; margin-left: .8mm; text-align: left; font-size: .78em; font-weight: 600; }
  ${S} .labs.tsum .tv { color: var(--ink); }
  ${S} .labs.tsum .tz { color: var(--ink-3); }
  ${S} .labs.tsum .tw { color: var(--ink-2); }
  /* (the tone is the arrow's: the number stays in the text's ink) */
  ${S} .labs.tsum [data-rate="hi"] .ta, ${S} .labs.tsum [data-eff="bad"] .ta, ${S} .labs.tsum tr.ref [data-rate="hi"] { color: var(--accent); }
  ${S} .labs.tsum [data-eff="good"] .ta { color: var(--ok); }
  ${S} .labs.tsum td .ls { text-align: right; }
  ${S} figure.tbl .pic-cap { margin-top: 1.6mm; }
`;

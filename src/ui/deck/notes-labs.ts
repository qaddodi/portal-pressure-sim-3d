// The Tests cards' readings in the printed Lecture notes, set as a textbook sets laboratory results (owner, 14 Dec 2026: "the test cards ... kidney tests, liver and blood tests, ascitic fluid ...
// printed as a textbook lab table or panel with values, units, reference ranges and flags as the app shows them, from the slide's end state, with no card boxes, pills or sharp corners").
// A slide whose cards show a laboratory reading (the ascitic fluid's SAAG, protein and albumin, the serum albumin, the kidney's urine sodium, renin and pressures, the blood count) prints one
// panel per test card with a title over it: a hairline table of Test, Result, Reference and Flag, as a journal's table is ruled (a rule above and below, hairlines between rows, nothing boxed).
// The numbers are the slide's own state (the fingerprint the tiles read), written as the tile writes them (text/tokens.ts valueText); the flag is the tile's word (cards/ratings.ts
// rateShown), its arrow the way the number lies from its cut-off; the reference is the cut-off the tile's bar draws (table-marks.js SCALE and the engine's cuts), never a number typed here:
// tests/notes-labs.test.ts holds every one of them to the app. Pure: the page writes it, the sheets lay it out (notes-pages.ts).
import type { Slide } from '../../decks/schema.ts';
import type { Fp } from '../text/tokens.ts';
import { valueText } from '../text/tokens.ts';
import { rateShown, scaleOf } from '../cards/ratings.ts';
import { NO_ASC, TILE } from './from2d/table-marks.js';
import { IAP_BANDS, iapSev } from '../tests/copied/abdomen-slice.copied.js';
import { factValue } from '../../clinical/facts.ts';
import type { Sex } from '../../decks/case-sex.ts';
import { ARROW_RATIO, oneArrow } from './notes-arrows.ts';

const esc = (t: unknown): string => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** A reading the labs table prints: its test's name, the line under it (what it is made of), where its reference comes from, and which way a flagged result lies. */
interface Test {
  name: string;
  /** a small line under the name: what the reading is made of (the tile's own subtitle) */
  sub?: string;
  /** the cut-offs as the tile's bar draws them, in lines of at most a few words; `sex` the case's, where the reference differs by sex */
  ref(fp: Fp, sex?: Sex | null): string[];
  /** the way a flagged result lies from its cut-off */
  dir(fp: Fp, word: string): '↑' | '↓' | '';
  /** the tile's word for a result that is not flagged is an interpretation worth printing (the SAAG's "Not portal hypertension"), where for every other test it is only "Normal" or "Low risk" */
  keepWord?: boolean;
}
/** The cut-offs of a reading's bar, as its tile draws them (the engine's, through cards/ratings.ts scaleOf). */
const cuts = (k: string): number[] => [...(scaleOf(k)?.[2] ?? [])];
const num = (v: number, d: number): string => v.toFixed(d);
const none = (): string[] => ['—'];
/** The lower limit of a normal hemoglobin, by the case's sex (facts hb.normal.man and hb.normal.woman, WHO 2024; H5 item 18): a man's 13, a woman's 12, and both, named,
 *  for a slide whose case has no recorded sex, so the reference is never silently a man's or a woman's. */
const HB_LOW = { man: factValue('hb.normal.man'), woman: factValue('hb.normal.woman') } as const;
const hbRef = (sex: Sex | null | undefined): string[] => (sex ? [`≥${HB_LOW[sex]}`] : [`≥${HB_LOW.woman} (women)`, `≥${HB_LOW.man} (men)`]);

/** Every reading of the printed labs, by the tile's key: the Tests cards' own (Ascites, Kidney, the blood). The order is the order a panel prints. */
const TESTS: Record<string, Test> = {
  // ascitic fluid (Tests > Ascites: the tap's three numbers)
  saag: { name: 'SAAG', sub: TILE.saag?.s, ref: () => [`≥${cuts('saag')[0]}`], dir: () => '↑', keepWord: true },
  tp: { name: 'Ascitic fluid protein', sub: TILE.tp?.s, ref: () => [`<${cuts('tp')[0]} SBP risk`, `≥${cuts('tp')[1]} high`], dir: (_f, w) => (w === 'High' ? '↑' : '↓') },
  aalb: { name: 'Ascitic fluid albumin', ref: none, dir: () => '' },
  salb: { name: 'Serum albumin', ref: () => [`≥${num(cuts('salb')[0] ?? 0, 1)}`], dir: () => '↓' },
  // kidney (Tests > Kidney)
  una: { name: 'Urine sodium', ref: () => [`≥${cuts('una')[0]}`], dir: () => '↓' },
  renin: { name: 'Renin', ref: () => [`${cuts('renin')[0]}–${cuts('renin')[1]}`], dir: (_f, w) => (w === 'Raised' ? '↑' : '↓') },
  renalPerf: { name: 'Renal perfusion pressure', sub: TILE.renalPerf?.s, ref: none, dir: () => '' },
  rbf: { name: 'Renal blood flow', sub: TILE.rbf?.s, ref: none, dir: () => '' },
  rpp: { name: 'Abdominal perfusion pressure', sub: TILE.rpp?.s, ref: none, dir: () => '' },
  iap: { name: 'Intra-abdominal pressure', ref: () => [`<${IAP_BANDS[1]?.[0]}`], dir: () => '↑' },
  // blood
  hb: { name: 'Hemoglobin', ref: (_f, sex) => hbRef(sex), dir: () => '↓' },
  hbTo: { name: 'Hemoglobin after re-equilibration', ref: (_f, sex) => hbRef(sex), dir: () => '↓' },
  plt: { name: 'Platelets', ref: () => [`≥${cuts('plt')[0]}`], dir: () => '↓' },
  // (the encephalopathy index is a 0 to 1 score of the notes' own, no blood test: no reference, no flag, its own title)
  he: { name: 'Encephalopathy risk index', sub: '0 to 1', ref: none, dir: () => '' },
};

/** The test cards a reading belongs to, in the order their panels print, each with the title over its table. A reading in no panel is not a laboratory result. */
const PANELS: readonly { id: string; title: string; keys: readonly string[] }[] = [
  { id: 'fluid', title: 'Ascitic fluid', keys: ['salb', 'aalb', 'saag', 'tp'] },
  { id: 'kidney', title: 'Kidney', keys: ['una', 'renin', 'renalPerf', 'rbf', 'rpp', 'iap'] },
  { id: 'blood', title: 'Blood', keys: ['hb', 'hbTo', 'plt', 'salb'] },
  { id: 'risk', title: 'Risk index', keys: ['he'] },
];
/** The readings the labs table prints (the readings table of handout.ts leaves these out: one place for each number). */
export const LAB_KEYS: ReadonlySet<string> = new Set(PANELS.flatMap((p) => p.keys));
/** The serum albumin stands with the ascitic fluid's numbers when the slide shows any of them (the SAAG is the one less the other), and with the blood otherwise. */
const FLUID_OWN = ['saag', 'tp', 'aalb'];

/** The abdominal pressure's flag, in words (the Ascites card's: IAH at the first cut-off, compartment syndrome at the second). */
const IAP_FLAG: Record<string, string> = { ok: 'Normal', caution: 'Intra-abdominal hypertension', danger: 'Abdominal compartment syndrome' };
/** The tile's words, in a textbook's: the tile says "Portal HTN". */
const TEXTBOOK_FLAG: Record<string, string> = { 'Portal HTN': 'Portal hypertension', 'Not portal': 'Not portal hypertension' };

interface Cell { number: string; unit: string; word: string; arrow: string; flagged: boolean; ref: string[]; test: Test }

/** The result as the tile prints it, split in its number and its unit ("2.2 g/dL" into "2.2" and "g/dL"). */
function resultOf(k: string, fp: Fp): { number: string; unit: string } | null {
  const v = fp[k];
  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
  if (k === 'plt') return { number: String(Math.round(v)), unit: 'K/µL' };
  const t = valueText(k, fp, false, 'paper').replace(/ /g, ' ');
  const m = /^(\S+)(?: (.+))?$/.exec(t);
  return m ? { number: m[1]!, unit: m[2] ?? '' } : null;
}

function cellOf(k: string, fp: Fp, sex: Sex | null = null): Cell | null {
  const test = TESTS[k], at = resultOf(k, fp);
  if (!test || !at) return null;
  const f = fp as Record<string, number | null | undefined>;
  // (no fluid to sample: the tap's numbers are no readings, as the card says "No ascites to sample")
  const nofluid = FLUID_OWN.includes(k) && (f.asc ?? 0) < NO_ASC;
  if (nofluid) return { number: '—', unit: '', word: 'No ascites to sample', arrow: '', flagged: false, ref: test.ref(fp, sex), test };
  // (the index is a score of the notes' own: no rating, no flag)
  if (k === 'he') return { number: at.number, unit: at.unit, word: '', arrow: '', flagged: false, ref: test.ref(fp, sex), test };
  const [cls, said] = rateShown(k, f) as readonly [string | null, string];
  const sev = k === 'iap' ? iapSev(f.iap ?? 0) : '';
  const word = k === 'iap' ? IAP_FLAG[sev]! : TEXTBOOK_FLAG[said] ?? said;
  // (a result is flagged where the tile colours it: amber or red, or the gray High / Low of the protein and renin, the platelets' "<150")
  // (a hemoglobin under the case's own lower limit is low though the tile's bar, drawn at a woman's 12, calls it normal: a man at 12.5 g/dL is anemic)
  const lowForSex = (k === 'hb' || k === 'hbTo') && !!sex && (f[k] ?? Infinity) < HB_LOW[sex];
  const flagged = lowForSex || (k === 'iap' ? sev !== 'ok' : cls === 'mid' || cls === 'hi' || ((k === 'tp' || k === 'renin' || k === 'plt') && cls === 'info'));
  const arrow = flagged ? test.dir(fp, said) : '';
  // (the FLAG column is for an abnormal result only, as a laboratory prints it: an in-range 0.00 was flagged "Low", the tile's word for a low RISK, which a lab table reads as below range:
  //  Encephalopathy 2, review F5; a result in range prints no word, bar an interpretation the test keeps)
  const shownWord = lowForSex && cls === 'ok' ? 'Low' : word;
  return { number: at.number, unit: at.unit, word: flagged || test.keepWord ? shownWord : '', arrow, flagged, ref: test.ref(fp, sex), test };
}

/** Which of the two optional columns a table prints: the reference where any row has one, the flag where any row has a word to put in it. A column with nothing in any row is not printed
 *  (Carvedilol 5 and 6: the Reference and Flag columns stood empty, review F5). */
const columnsOf = (cells: readonly Cell[]): { ref: boolean; flag: boolean; n: number } => {
  const ref = cells.some((c) => c.ref.some((r) => r !== '—')), flag = cells.some((c) => c.word || c.arrow);
  return { ref, flag, n: 2 + (ref ? 1 : 0) + (flag ? 1 : 0) };
};

/** A result's number cut at its decimal point, so every row of a table puts its point in one place: the whole part (and the sign) stands right-aligned, the fraction left-aligned after it,
 *  the unit in a column of its own after both (owner, 15 Dec 2026: numbers aligned on the decimals and the units; "76 mmol/day" over "2.3 × normal" set the 76 and the 2.3 two characters apart). */
export function splitNumber(n: string): { whole: string; frac: string } {
  const m = /^(.*\d)(\.\d+)$/.exec(n);
  return m ? { whole: m[1]!, frac: m[2]! } : { whole: n, frac: '' };
}

function rowHTML(c: Cell, cols: { ref: boolean; flag: boolean }): string {
  const name = `<th scope="row">${esc(c.test.name)}${c.test.sub ? `<span class="ls">${esc(c.test.sub)}</span>` : ''}</th>`;
  const { whole, frac } = splitNumber(c.number), tone = c.flagged ? ' lf' : '';
  const unit = c.unit ? `<small>${esc(c.unit)}</small>` : '';
  const res = `<td class="lr lw${tone}"><span class="n">${esc(whole)}</span></td><td class="lr ld${tone}"><span class="n">${esc(frac)}</span></td><td class="lr lu">${unit}</td>`;
  const ref = cols.ref ? `<td class="lc">${c.ref.map(esc).join('<br>')}</td>` : '';
  const flag = cols.flag ? `<td class="lg${c.flagged ? ' lf' : ''}">${c.arrow ? `<span class="la">${oneArrow(c.arrow === '↑' ? 'up' : 'down', ' ar-f')}</span> ` : ''}${esc(c.word)}</td>` : '';
  return `<tr>${name}${res}${ref}${flag}</tr>`;
}

/** Where each column of a lab table stands, % of its width, by the optional columns it prints: the same in every lab table of a talk, so the results of one table sit under the results of the
 *  last (the browser keeps a column no narrower than its longest word, so a long flag still gets its room). The result is three cells: whole part, fraction, unit. */
export const LAB_SHARES: Readonly<Record<string, readonly number[]>> = {
  'ref+flag': [31, 8, 6, 14, 21, 20], ref: [38, 10, 7, 17, 28], flag: [40, 10, 7, 17, 26], none: [52, 12, 8, 28],
};
const colsOf = (cols: { ref: boolean; flag: boolean }): string => `<colgroup>${LAB_SHARES[cols.ref && cols.flag ? 'ref+flag' : cols.ref ? 'ref' : cols.flag ? 'flag' : 'none']!
  .map((w) => `<col style="width:${w}%">`).join('')}</colgroup>`;

/** Where a table's number goes in the markup of a table the page numbers itself
 *  (handout.ts numbers every table of a talk in the order it prints, summary tables, trial tables and lab tables alike). */
export const TABLE_SLOT = '@@table@@';
/** A table's caption, journal style: its number and its words, in the table's own `<caption>` so it travels with the table wherever the page sets it. */
export const tableCaption = (words: string): string => `<caption><b class="tk-no">Table ${TABLE_SLOT}</b><span class="fk-name"> ${esc(words)}</span></caption>`;

/** The labs of a slide as one printed table, a group of rows for each test card the slide shows (its title in small capitals over its rows), or '' when it shows none: `s` the slide (its
 *  tiles say which readings its cards show), `fp` its state. One head and one set of columns serve every group, so the results line up down the table. A reading the block's words already print
 *  (`said`: braced in its line; `printed`: the words as they stand) is left out, as the notes say each number once (owner, 1 Dec 2026). */
export function labsHTML(s: Slide, fp: Fp | null, said: ReadonlySet<string> = new Set(), printed = '', sex: Sex | null = null): string {
  const keys = new Set(s.tiles?.keys ?? []);
  if (!fp || !keys.size) return '';
  const fluid = FLUID_OWN.some((k) => keys.has(k));
  const panels: { p: (typeof PANELS)[number]; cells: Cell[] }[] = [];
  for (const p of PANELS) {
    // (the serum albumin has one home: with the fluid where the slide shows the fluid's numbers, else with the blood)
    const own = p.keys.filter((k) => keys.has(k) && (k !== 'salb' || (p.id === 'fluid') === fluid));
    const cells = own.filter((k) => !said.has(k)).flatMap((k) => {
      const c = cellOf(k, fp, sex);
      return c && !(c.unit && printed.includes(`${c.number} ${c.unit}`.replace(/\s/g, ' '))) ? [c] : [];
    });
    if (cells.length) panels.push({ p, cells });
  }
  if (!panels.length) return '';
  // (one head and one set of columns serve every group, so the results line up down the table; a column no row uses is left out of all of them)
  const cols = columnsOf(panels.flatMap((x) => x.cells));
  const title = (p: (typeof PANELS)[number]): string => `<tr class="lt"><th scope="colgroup" colspan="${cols.n + 2}">${esc(p.title)}</th></tr>`;
  const groups = panels.map(({ p, cells }) => `<tbody data-labs="${p.id}">${title(p)}${cells.map((c) => rowHTML(c, cols)).join('')}</tbody>`);
  const th = (t: string, a = ''): string => `<th scope="col"${a}>${t}</th>`;
  const head = [th('Test'), th('Result', ' class="lr" colspan="3"'), cols.ref ? th('Reference') : '', cols.flag ? th('Flag') : ''].join('');
  const names = panels.filter((x) => x.p.id !== 'risk').map((x) => x.p.title.toLowerCase()), risk = panels.some((x) => x.p.id === 'risk');
  // (the index is the notes' own score, no laboratory result: the caption says so)
  const caption = tableCaption(names.length
    ? `Laboratory results of the patient shown: ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}${risk ? ', with the encephalopathy risk index' : ''}.`
    : 'Encephalopathy risk index of the patient shown.');
  return `<table class="labs">${caption}${colsOf(cols)}<thead><tr>${head}</tr></thead>${groups.join('')}</table>`;
}

/** The labs table's type, pt (owner, 16 Dec: "MUCH BIGGER font" in the tables; the summary tables' sizes are PT in notes-table.ts):
 *  the words, the result's number, the heads in spaced capitals, a line under a name. */
export const LABS_PT = { cell: 9, result: 10.6, head: 6.8, sub: 7.6 } as const;
/** The labs' ruling and type on paper, under a scope: a rule above and below the table and a hairline under its head and each row (as a journal rules a table), the title in small spaced capitals
 *  over it, the test in the reading face's sans at the notes' small size, the result's number tabular and bold where it is flagged. No fill, no border box, no round or sharp corner. */
export const labsCSS = (S: string): string => `
  ${S} .labs > caption { caption-side: bottom; display: table-caption; padding: 1.4mm 0 0; text-align: left;
    font-family: Inter, system-ui, sans-serif; font-size: 8pt; line-height: 10.4pt; color: var(--ink-2); }
  ${S} .labs > caption .tk-no { margin-right: 2mm; font-weight: 600; color: var(--accent); letter-spacing: .01em; font-variant-numeric: tabular-nums; }
  ${S} .labs { display: table; width: 100%; margin: 3.2mm 0 0; border-collapse: collapse;
    border-top: .75pt solid var(--ink); border-bottom: .75pt solid var(--ink); font-size: ${LABS_PT.cell}pt; line-height: ${(LABS_PT.cell * 1.25).toFixed(1)}pt; color: var(--ink); }
  ${S} .screen .labs:first-child { margin-top: 0; } ${S} .screen > * + .labs { margin-top: 4mm; }
  ${S} .labs :is(th, td) { padding: 1.5mm 2mm 1.5mm 0; text-align: left; vertical-align: baseline; font-weight: 400; font-family: Inter, system-ui, sans-serif; }
  ${S} .labs thead th { padding-top: 1.4mm; padding-bottom: 1.2mm; border-bottom: .5pt solid var(--ink);
    font-size: ${LABS_PT.head}pt; line-height: 1.2; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--ink-3); }
  ${S} .labs tbody tr + tr :is(th, td) { border-top: .5pt solid var(--rule); }
  ${S} .labs tbody + tbody tr.lt th { border-top: .5pt solid var(--ink); }
  ${S} .labs tr.lt th { padding: 2mm 0 .6mm; font-size: ${LABS_PT.head}pt; line-height: 1.2; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--ink-2); }
  ${S} .labs tr.lt + tr :is(th, td) { border-top: 0; padding-top: .8mm; }
  ${S} .labs tbody th { font-weight: 500; }
  ${S} .labs .ls { display: block; margin-top: .3mm; font-size: ${LABS_PT.sub}pt; line-height: ${(LABS_PT.sub * 1.25).toFixed(1)}pt; font-weight: 400; color: var(--ink-3); }
  /* (the result is three cells, the whole part right-aligned, the fraction and the unit left-aligned: every number of a column stands on its decimal point, every unit in one line) */
  ${S} .labs .lr { text-align: right; white-space: nowrap; padding-right: 3mm; font-variant-numeric: tabular-nums; }
  ${S} .labs td.lw { padding-right: 0; } ${S} .labs td.ld { padding-left: 0; padding-right: .8mm; text-align: left; } ${S} .labs td.lu { padding-left: .6mm; text-align: left; }
  ${S} .labs td.lr .n { font-size: ${LABS_PT.result}pt; font-weight: 500; letter-spacing: -.005em; }
  ${S} .labs td.lr small { font-size: ${LABS_PT.sub}pt; font-weight: 400; color: var(--ink-2); }
  ${S} .labs .lc { white-space: nowrap; color: var(--ink-2); font-variant-numeric: tabular-nums; } ${S} .labs td.lg { color: var(--ink-3); }
  ${S} .labs td.lf .n { font-weight: 600; } ${S} .labs td.lg.lf { font-weight: 600; color: var(--ink); }
  ${S} .labs .la { display: inline-block; margin-right: .3mm; font-weight: 600; }
  /* (a flag's arrow is the tables' own shape, notes-arrows.ts, a little taller than the words) */
  ${S} .labs .ar.ar-f { display: inline-block; height: 1.25em; width: ${(1.25 * ARROW_RATIO).toFixed(3)}em; fill: currentColor; vertical-align: -.2em; }
`;

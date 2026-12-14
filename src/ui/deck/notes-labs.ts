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
import { rateShown } from '../cards/ratings.ts';
import { NO_ASC, SCALE, TILE, RENIN_LO, RENIN_HI, UNA_TARGET, UNA_TOL } from './from2d/table-marks.js';
import { SAAG_PORTAL, TP_HIGH, TP_SBP } from '../../engine/hales/portal/ascites-cuts.js';
import { IAP_BANDS, iapSev } from '../tests/copied/abdomen-slice.copied.js';

const esc = (t: unknown): string => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** A reading the labs table prints: its test's name, the line under it (what it is made of), where its reference comes from, and which way a flagged result lies. */
interface Test {
  name: string;
  /** a small line under the name: what the reading is made of (the tile's own subtitle) */
  sub?: string;
  /** the cut-offs as the tile's bar draws them, in lines of at most a few words */
  ref(fp: Fp): string[];
  /** the way a flagged result lies from its cut-off */
  dir(fp: Fp, word: string): '↑' | '↓' | '';
}
const cuts = (k: string): number[] => ((SCALE as unknown as Record<string, [number, number, number[]] | undefined>)[k]?.[2] ?? []);
const num = (v: number, d: number): string => v.toFixed(d);
const none = (): string[] => ['—'];

/** Every reading of the printed labs, by the tile's key: the Tests cards' own (Ascites, Kidney, the blood). The order is the order a panel prints. */
const TESTS: Record<string, Test> = {
  // ascitic fluid (Tests > Ascites: the tap's three numbers)
  saag: { name: 'SAAG', sub: TILE.saag?.s, ref: () => [`≥${SAAG_PORTAL}`], dir: () => '↑' },
  tp: { name: 'Ascitic fluid protein', sub: TILE.tp?.s, ref: () => [`<${TP_SBP} SBP risk`, `≥${TP_HIGH} high`], dir: (_f, w) => (w === 'High' ? '↑' : '↓') },
  aalb: { name: 'Ascitic fluid albumin', ref: none, dir: () => '' },
  salb: { name: 'Serum albumin', ref: () => [`≥${num(cuts('salb')[0] ?? 0, 1)}`], dir: () => '↓' },
  // kidney (Tests > Kidney)
  una: { name: 'Urine sodium', ref: () => [`≥${UNA_TARGET - UNA_TOL}`], dir: () => '↓' },
  renin: { name: 'Renin', ref: () => [`${RENIN_LO}–${RENIN_HI}`], dir: (_f, w) => (w === 'Raised' ? '↑' : '↓') },
  renalPerf: { name: 'Renal perfusion pressure', sub: TILE.renalPerf?.s, ref: none, dir: () => '' },
  rbf: { name: 'Renal blood flow', sub: TILE.rbf?.s, ref: none, dir: () => '' },
  rpp: { name: 'Abdominal perfusion pressure', sub: TILE.rpp?.s, ref: none, dir: () => '' },
  iap: { name: 'Intra-abdominal pressure', ref: () => [`<${IAP_BANDS[1]?.[0]}`], dir: () => '↑' },
  // blood
  hb: { name: 'Hemoglobin', ref: () => [`≥${cuts('hb')[1]}`], dir: () => '↓' },
  hbTo: { name: 'Hemoglobin after re-equilibration', ref: () => [`≥${cuts('hb')[1]}`], dir: () => '↓' },
  plt: { name: 'Platelets', ref: () => [`≥${cuts('plt')[1]}`], dir: () => '↓' },
  he: { name: 'Encephalopathy risk index', sub: '0 to 1', ref: () => [`<${num(cuts('he')[0] ?? 0, 2)}`], dir: () => '↑' },
};

/** The test cards a reading belongs to, in the order their panels print, each with the title over its table. A reading in no panel is not a laboratory result. */
const PANELS: readonly { id: string; title: string; keys: readonly string[] }[] = [
  { id: 'fluid', title: 'Ascitic fluid', keys: ['salb', 'aalb', 'saag', 'tp'] },
  { id: 'kidney', title: 'Kidney', keys: ['una', 'renin', 'renalPerf', 'rbf', 'rpp', 'iap'] },
  { id: 'blood', title: 'Blood', keys: ['hb', 'hbTo', 'plt', 'salb', 'he'] },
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
  const t = valueText(k, fp, false, 'prose').replace(/ /g, ' ');
  const m = /^(\S+)(?: (.+))?$/.exec(t);
  return m ? { number: m[1]!, unit: m[2] ?? '' } : null;
}

function cellOf(k: string, fp: Fp): Cell | null {
  const test = TESTS[k], at = resultOf(k, fp);
  if (!test || !at) return null;
  const f = fp as Record<string, number | null | undefined>;
  // (no fluid to sample: the tap's numbers are no readings, as the card says "No ascites to sample")
  const nofluid = FLUID_OWN.includes(k) && (f.asc ?? 0) < NO_ASC;
  if (nofluid) return { number: '—', unit: '', word: 'No ascites to sample', arrow: '', flagged: false, ref: test.ref(fp), test };
  const [cls, said] = rateShown(k, f) as readonly [string | null, string];
  const sev = k === 'iap' ? iapSev(f.iap ?? 0) : '';
  const word = k === 'iap' ? IAP_FLAG[sev]! : TEXTBOOK_FLAG[said] ?? said;
  // (a result is flagged where the tile colours it: amber or red, or the gray High / Low of the protein and renin, the platelets' "<150")
  const flagged = k === 'iap' ? sev !== 'ok' : cls === 'mid' || cls === 'hi' || ((k === 'tp' || k === 'renin' || k === 'plt') && cls === 'info');
  const arrow = flagged ? test.dir(fp, said) : '';
  return { number: at.number, unit: at.unit, word: k === 'iap' && sev === 'ok' ? '' : word, arrow, flagged, ref: test.ref(fp), test };
}

function rowHTML(c: Cell): string {
  const name = `<th scope="row">${esc(c.test.name)}${c.test.sub ? `<span class="ls">${esc(c.test.sub)}</span>` : ''}</th>`;
  const res = `<td class="lr${c.flagged ? ' lf' : ''}"><span class="n">${esc(c.number)}</span>${c.unit ? ` <small>${esc(c.unit)}</small>` : ''}</td>`;
  const ref = `<td class="lc">${c.ref.map(esc).join('<br>')}</td>`;
  const flag = `<td class="lg${c.flagged ? ' lf' : ''}">${c.arrow ? `<span class="la">${c.arrow}</span> ` : ''}${esc(c.word)}</td>`;
  return `<tr>${name}${res}${ref}${flag}</tr>`;
}

/** The labs of a slide as one printed table, a group of rows for each test card the slide shows (its title in small capitals over its rows), or '' when it shows none: `s` the slide (its
 *  tiles say which readings its cards show), `fp` its state. One head and one set of columns serve every group, so the results line up down the table. A reading the block's words already print
 *  (`said`: braced in its line; `printed`: the words as they stand) is left out, as the notes say each number once (owner, 1 Dec 2026). */
export function labsHTML(s: Slide, fp: Fp | null, said: ReadonlySet<string> = new Set(), printed = ''): string {
  const keys = new Set(s.tiles?.keys ?? []);
  if (!fp || !keys.size) return '';
  const fluid = FLUID_OWN.some((k) => keys.has(k));
  const groups: string[] = [];
  for (const p of PANELS) {
    // (the serum albumin has one home: with the fluid where the slide shows the fluid's numbers, else with the blood)
    const own = p.keys.filter((k) => keys.has(k) && (k !== 'salb' || (p.id === 'fluid') === fluid));
    const cells = own.filter((k) => !said.has(k)).flatMap((k) => {
      const c = cellOf(k, fp);
      return c && !(c.unit && printed.includes(`${c.number} ${c.unit}`.replace(/\s/g, ' '))) ? [c] : [];
    });
    if (!cells.length) continue;
    groups.push(`<tbody data-labs="${p.id}"><tr class="lt"><th scope="colgroup" colspan="4">${esc(p.title)}</th></tr>${cells.map(rowHTML).join('')}</tbody>`);
  }
  return groups.length
    ? `<table class="labs"><thead><tr><th scope="col">Test</th><th scope="col" class="lr">Result</th><th scope="col">Reference</th><th scope="col">Flag</th></tr></thead>${groups.join('')}</table>` : '';
}

/** The labs' ruling and type on paper, under a scope: a rule above and below the table and a hairline under its head and each row (as a journal rules a table), the title in small spaced capitals
 *  over it, the test in the reading face's sans at the notes' small size, the result's number tabular and bold where it is flagged. No fill, no border box, no round or sharp corner. */
export const labsCSS = (S: string): string => `
  ${S} .labs { display: table; width: 100%; margin: 3.2mm 0 0; border-collapse: collapse; border-top: .75pt solid var(--ink); border-bottom: .75pt solid var(--ink); font-size: 7.6pt; line-height: 9.6pt; color: var(--ink); }
  ${S} .screen .labs:first-child { margin-top: 0; } ${S} .screen > * + .labs { margin-top: 4mm; }
  ${S} .labs :is(th, td) { padding: 1.5mm 2mm 1.5mm 0; text-align: left; vertical-align: baseline; font-weight: 400; font-family: Inter, system-ui, sans-serif; }
  ${S} .labs thead th { padding-top: 1.4mm; padding-bottom: 1.2mm; border-bottom: .5pt solid var(--ink); font-size: 5.8pt; line-height: 1.2; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--ink-3); }
  ${S} .labs tbody tr + tr :is(th, td) { border-top: .5pt solid var(--rule); }
  ${S} .labs tbody + tbody tr.lt th { border-top: .5pt solid var(--ink); }
  ${S} .labs tr.lt th { padding: 2mm 0 .6mm; font-size: 5.8pt; line-height: 1.2; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--ink-2); }
  ${S} .labs tr.lt + tr :is(th, td) { border-top: 0; padding-top: .8mm; }
  ${S} .labs tbody th { font-weight: 500; }
  ${S} .labs .ls { display: block; margin-top: .3mm; font-size: 6.4pt; line-height: 8pt; font-weight: 400; color: var(--ink-3); }
  ${S} .labs .lr { text-align: right; white-space: nowrap; padding-right: 3mm; } ${S} .labs td.lr .n { font-size: 9pt; font-weight: 500; letter-spacing: -.005em; }
  ${S} .labs td.lr small { font-size: 6.4pt; font-weight: 400; color: var(--ink-2); }
  ${S} .labs .lc { white-space: nowrap; color: var(--ink-2); font-variant-numeric: tabular-nums; } ${S} .labs td.lg { color: var(--ink-3); }
  ${S} .labs td.lf .n { font-weight: 700; } ${S} .labs td.lg.lf { font-weight: 700; color: var(--ink); }
  ${S} .labs .la { display: inline-block; margin-right: .3mm; font-weight: 700; }
`;

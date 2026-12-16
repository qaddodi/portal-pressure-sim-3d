// The comparison table of a talk's trials, printed in the notes where the talk's summary table stands (reviewer, 14 Dec 2026: "the summary describes a table the reader cannot see").
// A summary table (`visual: 'table'`) whose rows pair a control with a treatment, each treatment a slide that stands on a trial, prints one row a trial: the trial, what was given against
// what, how the patient shown changed between the two, and what the trial counted for how long. Every word comes from the trial's own record (charts/trial/trials.generated.ts, each read
// against its abstract) and every number from the two slides' states, written as the slides' tiles write them; nothing is typed here. A follow-up the abstract does not state says so.
// Pure: the page writes it (handout.ts screenHTML), the sheets lay it out. The ruling is the labs table's (notes-labs.ts labsCSS).
import { lcFirst } from '../shell/words.ts';
import { LABS_PT, tableCaption } from './notes-labs.ts';
import type { Deck, Slide } from '../../decks/schema.ts';
import type { Fp } from '../talk/slide-states.ts';
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { TRIALS, type Trial } from '../charts/trial/trials.generated.ts';
import { sameTime } from '../charts/trial/model.ts';
import { TILE } from './from2d/table-marks.js';
import { reading } from './line-text.ts';
import { hvpgBesideStent, PSG } from '../cuts.ts';

const esc = (t: unknown): string => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** What a reading is called in a table of changes: the tile's own title, except where the tile's is an abbreviation a textbook spells out. */
const NAMES: Readonly<Record<string, string>> = { ppg: 'Portal pressure gradient', shunt: 'Blood shunted past the liver', pv: 'Portal vein pressure' };
export const nameOf = (k: string): string => NAMES[k] ?? (TILE as Record<string, { t?: string }>)[k]?.t ?? k;
/** The readings that are an index of the engine and never a measurement of a trial or a patient: they stay out of the table. */
const NOT_MEASURED: ReadonlySet<string> = new Set(['he']);

/** The words printed where the abstract states no follow-up: the table says so rather than leave the cell blank. */
export const NO_FOLLOW_UP = 'Not stated in the abstract';

interface Row { trial: Trial; treat: Slide; ref: string; from: string; to: string }

/** The rows of the talk's trial comparison: each treatment row of the first summary table among `parts` that has a reference row, whose slide's card is a trial. */
function rowsOf(d: Deck, parts: readonly Slide[]): Row[] {
  const table = parts.find((p) => p.table?.of?.length)?.table;
  const copied = copiedOf(d.id);
  if (!table || !copied) return [];
  const rows: Row[] = [];
  for (const r of table.of) {
    if (typeof r === 'string' || !r.id || !r.vs) continue;
    const at = d.slides.findIndex((s) => s.id === r.id);
    const tool = (copied.slides[at] as { tool?: { kind?: unknown; id?: unknown } } | undefined)?.tool;
    const trial = tool?.kind === 'trial' && typeof tool.id === 'string' && Object.hasOwn(TRIALS, tool.id) ? TRIALS[tool.id] : undefined;
    const ref = table.of.find((x) => typeof x !== 'string' && x.id === r.vs);
    const from = typeof ref === 'object' ? ref.title : undefined;
    if (trial && at >= 0) rows.push({ trial, treat: d.slides[at]!, ref: r.vs, from: from ?? '', to: r.title ?? '' });
  }
  return rows;
}

/** One reading's change between the two slides' states, as the tiles write the two ends; empty where either end is not known. */
function changeOf(k: string, from: string, to: string, fpAt: (id: string) => Fp | null): string {
  const a = reading(k, from, false, null, fpAt, false, 'paper'), b = reading(k, to, false, null, fpAt, false, 'paper');
  if (a === '—' || b === '—') return '';
  // (with a stent in, the gradient is the PSG, as the words and the summary tables name it: his pick, 14 Dec, "PSG once a stent is in"; "Portal pressure gradient from 18 to 8" was a PSG's 8)
  const sa = hvpgBesideStent(fpAt(from)), sb = hvpgBesideStent(fpAt(to));
  if (k === 'ppg' && sb && !sa) return `Gradient from a PPG of ${a} to a PSG of ${b}`;
  if (k === 'ppg' && sb && sa) return `${PSG.name} from ${a} to ${b}`;
  return `${nameOf(k)} from ${a} to ${b}`;
}


const rowHTML = (r: Row, fpAt: (id: string) => Fp | null): string => {
  const t = r.trial, treat = t.arms.find((a) => a.side === 'treat'), control = t.arms.find((a) => a.side === 'control');
  const changes = (r.treat.tiles?.keys ?? []).filter((k) => !NOT_MEASURED.has(k)).map((k) => changeOf(k, r.ref, r.treat.id, fpAt)).filter(Boolean);
  // (a follow-up the endpoint already names, "Alive at 6 weeks", is not said twice)
  const follow = t.followUp && sameTime(t.endpoint, t.followUp) ? '' : t.followUp ?? NO_FOLLOW_UP;
  const arms = [treat?.label, control ? `versus ${lcFirst(control.label)}` : ''].filter(Boolean).map(esc).join('<br>');
  return `<tr><th scope="row">${esc(t.short.replace(/\s+\d{4}$/, ''))}<span class="ls">${esc(`${t.journal} ${t.year}`)}</span></th><td>${arms}</td>`
    + `<td>${r.from && r.to ? `<span class="ls">${esc(`${r.from} to ${lcFirst(r.to)}`)}</span>` : ''}${changes.map(esc).join('<br>')}</td>`
    + `<td>${esc(t.endpoint)}${follow ? `<span class="ls">${esc(follow)}</span>` : ''}</td></tr>`;
};

/** The comparison table of the block's trials, or '' where the block is no summary table of trials. `fpAt` reads a slide's state by its id. */
export function trialsTableHTML(d: Deck, parts: readonly Slide[], fpAt: (id: string) => Fp | null): string {
  const rows = rowsOf(d, parts);
  if (rows.length < 2) return '';
  const words = 'The trials of this section. Each change compares the patient shown without the treatment and with it; the trials counted the outcome in the last column, not these readings.';
  return `<table class="labs trials">${tableCaption(words)}<thead><tr><th scope="col">Trial</th><th scope="col">Given against</th><th scope="col">Change in the patient shown</th>`
    + `<th scope="col">Counted, and follow-up</th></tr></thead><tbody>${rows.map((r) => rowHTML(r, fpAt)).join('')}</tbody></table>`;
}

/** The trials table's type on paper: the labs table's ruling (labsCSS), left-aligned cells, the line under a name small and grey, the note under it in the notes' small size. */
export const trialsCSS = (S: string): string => `
  ${S} .labs.trials td { text-align: left; white-space: normal; vertical-align: top; padding-right: 2.2mm; font-variant-numeric: tabular-nums; }
  ${S} .labs.trials th[scope="row"] { vertical-align: top; padding-right: 2.2mm; }
  ${S} .labs.trials td .ls { display: block; margin-top: .3mm; font-size: ${LABS_PT.sub}pt; line-height: ${(LABS_PT.sub * 1.25).toFixed(1)}pt; color: var(--ink-3); }
`;

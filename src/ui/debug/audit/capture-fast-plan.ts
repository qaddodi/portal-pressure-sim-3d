// ?audit's fast capture (capture-fast.ts), the parts that need no page: which pictures a request takes, what each is called, the loop that takes them through the snapshot host's
// prepare, verify and release (src/debug/snapshot, docs/snapshot.md), and the per-slide millisecond log that goes in the zip. Pure of the page (the page hands in `deps`), so a Node test
// drives all of it (tests/capture-fast.test.ts).
import type { AnyTarget, SlideTarget, Stats, Ticket, Verdict } from '../../../debug/snapshot/types.ts';
import type { Ledger } from '../../../clock/ledger.ts';
import type { Phase } from './capture-progress.ts';

/** A stop of a talk as the plan reads it (presenter-machine `stopsOf`): the title and the check are stops too, but no slide. */
export interface FastStop { kind: 'title' | 'slide' | 'check'; slideId?: string; title: string; /** the beats the slide has (its case card, its slide, its added beats) */ beats: number }
export interface FastDeck { id: string; title: string; stops: readonly FastStop[] }

/** One picture the run takes. */
export interface FastItem {
  deck: string; deckTitle: string;
  /** the stop in the talk (0 the title: the first slide is 1), the name a pick uses (`deck:stop`) */
  stop: number;
  beat: number; beats: number; slideId: string; title: string;
  /** the picture's number in the talk's folder and contact sheet: `3`, or `3.2` for the second beat of slide 3 */
  n: string;
  /** the folder, number and name the files carry, without an extension: `07-ascites/04-02-the-first-tap` */
  base: string;
  /** the target's output id (a plain lower-case name, targets.ts SAFE_ID) */
  id: string;
  /** a stop that is no slide: the talk's title or its check (`slideId` is then the same word) */
  edge?: 'title' | 'check';
  /** the phone's second view of this slide (the card column slid, or the instrument tucked): taken after the slide's first view, named for it (`view`, capture-model.ts captureViews) */
  dock?: boolean;
  view?: string;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');
/** A file-name piece: lower-case words joined by dashes (the capture's own `slug`, capture-model.ts, without its import). */
const fileSlug = (s: string): string => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || 'slide';
/** The target id of a picture: a letter, then the stop and the beat, then the talk, within targets.ts' 64 plain characters. */
export const targetId = (deck: string, stop: number, beat: number): string => `s${stop}b${beat}-${deck.toLowerCase().replace(/[^a-z0-9_-]+/g, '-')}`.slice(0, 63);

/** The pictures a request takes. With a `pick` (Random 5, ticked slides, a request) each picked slide is taken once, on its LAST beat (the end state a person is left on, as the walk's
 *  jump does: capture-jump.ts); with none, every slide of the talks is taken on every beat, and so are the talk's title and check stops (the walk took those too: a picked
 *  one only when the pick names it). `folder(deck)` is the talk's folder name (capture-pick.ts deckFolder). */
export function planFast(decks: readonly FastDeck[], pick: ReadonlySet<string> | null, folder: (deck: string) => string): FastItem[] {
  const out: FastItem[] = [];
  for (const d of decks) {
    d.stops.forEach((s0, stop) => {
      // (a title or a check stop has no slide: its id is its kind, and it is asked for as an `edge` of the talk)
      const edge = s0.kind === 'slide' ? undefined : s0.kind;
      const s: FastStop = edge ? { ...s0, slideId: edge, beats: 1 } : s0;
      if (!s.slideId) return;
      if (pick && !pick.has(`${d.id}:${stop}`)) return;
      const first = pick ? s.beats - 1 : 0;
      for (let beat = first; beat < s.beats; beat++) {
        const sub = pick ? 0 : beat;
        out.push({
          deck: d.id, deckTitle: d.title, stop, beat, beats: s.beats, slideId: s.slideId, title: s.title,
          n: sub ? `${stop + 1}.${sub + 1}` : `${stop + 1}`, base: `${folder(d.id)}/${pad2(stop + 1)}-${pad2(sub + 1)}-${fileSlug(s.title)}`, id: targetId(d.id, stop, beat),
          ...(edge ? { edge } : {}),
        });
      }
    });
  }
  return out;
}

export const slideTargetOf = (it: FastItem, look: string): SlideTarget =>
  ({ kind: 'slide', id: it.id, deck: it.deck, slide: it.slideId, beat: it.beat, hides: [], look, chevrons: false, ...(it.dock ? { dock: true } : {}), ...(it.edge ? { edge: it.edge } : {}) });

/** The phone's second view of a picture: the same slide and beat with the cards docked, its own output id and its file named for the view (`04-02-the-first-tap-tucked`). */
export const dockItemOf = (it: FastItem, view: string): FastItem => ({
  ...it, dock: true, view, id: `${it.id.slice(0, 63 - 5)}-dock`, base: `${it.base}-${view}`,
});

/** The snapshot host cannot run on this page (no figure drawn in time, the host would not start): the caller takes the old walk instead and says so. */
export class FastUnavailable extends Error { constructor(why: string) { super(why); this.name = 'FastUnavailable'; } }

/** Why a picture was not taken at all, as the tool names it: no still of these is a true picture (docs/snapshot.md), so they are listed, never photographed. */
export const NOT_A_STILL: readonly string[] = ['unsupported-moving', 'perpetual-motion'];

export interface FastRow {
  file: string; deck: string; stop: number; beat: number; id: string;
  status: 'taken' | 'skipped' | 'failed'; code: string; note: string;
  /** real ms: the snapshot request (reset to the last quiet wait), the screen drawn into the picture, the check after it, and the whole item with its retake */
  prepareMs: number; drawMs: number; verifyMs: number; totalMs: number;
  /** figure draws this item cost, and the request's phases (real ms) */
  draws: number; phases: Record<string, number>; tries: number;
  /** the page's own work while the request ran, real ms by part (the clock's frames: engine, tween, camera, tags, and the labels' layer and solve; `frames` counts them) */
  frames: Record<string, number>;
  /** the picture's own parts, real ms: state record, GPU draw, read back, the cards' layout read, pictures loaded, 2D paint, thumbnail, encode (filled in when the encoder ends) */
  shot: Record<string, number>;
  /** the host's own log of the last try, a line each with the ms since the request began: what it waited on and for how long (log.txt in the zip) */
  log: string[];
}

export interface FastApi {
  prepare(target: AnyTarget): Promise<Ticket>;
  verify(ticket: Ticket): Verdict;
  release(ticket: Ticket): void;
  stats(): Stats;
  trace(): string[];
}
export interface FastDeps<S> {
  api: FastApi;
  /** real milliseconds (clock.nowReal) */
  now(): number;
  /** the screen drawn and its encoding started, while the page stands still; null when it could not be drawn */
  shoot(item: FastItem): Promise<S | null>;
  stop(): boolean;
  status(s: string): void;
  progress(done: number, total: number): void;
  /** a picture the page vouched for before and after it was drawn */
  taken(item: FastItem, shot: S, ticket: Ticket, row: FastRow): void;
  look: string;
  /** retakes of a picture that failed (default 1) */
  retakes?: number;
  /** the page's own work by clock part, summed over the item (createCostMeter): begin at its start, end at its finish */
  meter?: { begin(): void; end(): Record<string, number> };
  /** the picture's parts in real ms (the draw's own timing) */
  shotMs?(shot: S): Record<string, number>;
  /** what the picture is waiting on now (the progress panel, capture-progress-ui.ts): told as each step begins, never waited for; `i` counts in this list */
  phase?(phase: Phase, item: FastItem, i: number, of: number): void;
  /** the item ended, taken or not, with its row (the progress panel's counts and per-slide time) */
  row?(row: FastRow, item: FastItem, i: number, of: number): void;
  /** called for a picture taken and checked, while its ticket is still held: more pictures of the same slide to take right after it (the phone's second view). Each is run as an item of its own
   *  (its own request, check and retake) and may itself be asked about; the progress total grows by them. */
  extra?(item: FastItem, shot: S): readonly FastItem[];
}

const codeOf = (e: unknown): string => (e && typeof e === 'object' && typeof (e as { code?: unknown }).code === 'string' ? (e as { code: string }).code : 'failed');
const messageOf = (e: unknown): string => String((e as Error)?.message ?? e);
const r1 = (v: number): number => Math.round(v * 10) / 10;

/** Each item through the snapshot host: prepare (the page reaches the slide and draws the figure once), the screen drawn into the picture, then verify (no figure draw, no move since). A picture
 *  that did not pass is taken again, at most `retakes` times; a slide that is no still is listed as skipped. A stop ends the run between items. */
export async function runFast<S>(items: readonly FastItem[], d: FastDeps<S>): Promise<{ rows: FastRow[]; stopped: boolean }> {
  const rows: FastRow[] = [], retakes = d.retakes ?? 1;
  // (the items to take; a picture's follow-ups, `extra`, are put in right after it, so the slide is still the one the page holds)
  const queue: FastItem[] = [...items];
  let stopped = false;
  for (let i = 0; i < queue.length; i++) {
    if (d.stop()) { stopped = true; break; }
    const it = queue[i]!;
    let later: readonly FastItem[] = [];
    d.status(`${i + 1} of ${queue.length}: ${it.deckTitle} ${it.n}${it.view ? ` ${it.view}` : ''} “${it.title}”`);
    const t0 = d.now(), draws0 = d.api.stats().draws;
    const row: FastRow = {
      file: it.base, deck: it.deck, stop: it.stop, beat: it.beat, id: it.id, status: 'failed', code: '', note: '',
      prepareMs: 0, drawMs: 0, verifyMs: 0, totalMs: 0, draws: 0, phases: {}, tries: 0, frames: {}, shot: {}, log: [],
    };
    d.meter?.begin();
    // (a try that failed and was taken again: what it was, how long it took and its own log, kept in the row;
    //  Albumin 9.1 read 13.3 s on the 12 Dec iPhone run with 1.9 s in its phases, and the log held only the last try)
    const failed: string[] = [];
    let lastStart = d.now();
    for (let tries = 1; tries <= 1 + retakes && row.status !== 'taken' && row.status !== 'skipped'; tries++) {
      row.tries = tries;
      let ticket: Ticket;
      const p0 = d.now();
      if (tries > 1) { failed.push(`try ${tries - 1} failed after ${r1(p0 - lastStart)} ms (${row.code}): ${row.note.split(' | ')[0]}`, ...row.log.map((l) => `    ${l}`)); }
      lastStart = p0;
      d.phase?.('model', it, i, queue.length);
      try { ticket = await d.api.prepare(slideTargetOf(it, d.look)); } catch (e) {
        row.log = d.api.trace();
        row.prepareMs = r1(d.now() - p0); row.code = codeOf(e); row.note = messageOf(e);
        if (NOT_A_STILL.includes(row.code)) row.status = 'skipped';
        else row.note += ` | ${d.api.trace().slice(-4).join(' | ')}`;
        continue;
      }
      row.log = d.api.trace();
      row.prepareMs = r1(d.now() - p0); row.phases = { ...d.api.stats().phases };
      try {
        const w0 = d.now();
        d.phase?.('picture', it, i, queue.length);
        const shot = await d.shoot(it);
        row.drawMs = r1(d.now() - w0);
        if (shot) row.shot = d.shotMs?.(shot) ?? {};
        if (!shot) { row.code = 'not-drawn'; row.note = 'the page could not be drawn'; continue; }
        d.phase?.('check', it, i, queue.length);
        const v0 = d.now(), v = d.api.verify(ticket);
        row.verifyMs = r1(d.now() - v0);
        if (!v.valid) { row.code = 'changed-while-drawn'; row.note = v.reasons.join('; '); continue; }
        row.status = 'taken'; row.code = ''; row.note = failed.length ? `taken again after: ${failed[0]}` : '';
        if (failed.length) row.log = [...failed, '--- the try that was taken ---', ...row.log];
        row.totalMs = r1(d.now() - t0); row.draws = d.api.stats().draws - draws0;
        d.taken(it, shot, ticket, row);
        // (read while the page still stands on the slide: what else this slide shows, such as the phone's other view)
        try { later = d.extra?.(it, shot) ?? []; } catch { later = []; }
      } finally { d.api.release(ticket); }
    }
    // (both tries failed: the first try's log is kept whole in front of the last one's, the full history of the slide)
    if (row.status === 'failed' && failed.length) row.log = [...failed, '--- the last try ---', ...row.log];
    row.totalMs = r1(d.now() - t0); row.draws = d.api.stats().draws - draws0;
    row.frames = d.meter?.end() ?? {};
    rows.push(row);
    if (later.length && row.status === 'taken') queue.splice(i + 1, 0, ...later);
    d.row?.(row, it, i, queue.length);
    d.progress(i + 1, queue.length);
  }
  return { rows, stopped };
}

const median = (v: number[]): number => { if (!v.length) return 0; const s2 = [...v].sort((a, b) => a - b), m = s2.length >> 1; return s2.length % 2 ? s2[m]! : (s2[m - 1]! + s2[m]!) / 2; };
const pct = (v: number[], p: number): number => { if (!v.length) return 0; const s2 = [...v].sort((a, b) => a - b); return s2[Math.min(s2.length - 1, Math.ceil(p * s2.length) - 1)]!; };

/** The cost meter the page plugs into the clock as its ledger (clock.setLedger): every frame's own work by part, summed between `begin` and `end`, in REAL ms (a frame's system times are page
 *  time, which runs at the clock's scale during a request; the labels' own laps are real already). Pure: the clock's numbers in, totals out. */
export function createCostMeter(scale: () => number): Ledger & { begin(): void; end(): Record<string, number> } {
  let on = false, acc: Record<string, number> = {};
  const add = (k: string, v: number): void => { acc[k] = (acc[k] ?? 0) + v; };
  return {
    frame(_n, _at, _ms, phases, cost) {
      if (!on) return;
      const k = Math.max(1, scale());
      for (const p of ['engine', 'tween', 'camera', 'render', 'tags']) add(p, (phases[p] ?? 0) / k);
      add('label_layer', (cost.get('tags: LabelLayer') ?? 0) / k);
      add('label_solve', cost.get('tags: LabelLayer solve') ?? 0);
      add('frames', 1);
    },
    rows: () => [],
    get counted() { return 0; },
    get overOwn() { return 0; },
    reset() { acc = {}; },
    begin() { acc = {}; on = true; },
    end() { on = false; const out: Record<string, number> = {}; for (const [k, v] of Object.entries(acc)) out[k] = Math.round(v * 10) / 10; acc = {}; return out; },
  };
}

/** The log's columns, in order: one place for the CSV's header and the summary's rows. `ms` ones are summarised; the rest are labels. */
const PH = (p: string) => (r: FastRow): number | string => r.phases[p] ?? '';
const FR = (p: string) => (r: FastRow): number | string => r.frames[p] ?? '';
const SH = (p: string) => (r: FastRow): number | string => r.shot[p] ?? '';
const NAMED = ['state', 'read', 'masks', 'paint', 'draw', 'readback', 'thumb', 'pre', 'alloc', 'take_other', 'enc_start'];
export const COLUMNS: readonly { name: string; get: (r: FastRow) => number | string; ms: boolean }[] = [
  { name: 'file', get: (r) => r.file, ms: false }, { name: 'deck', get: (r) => r.deck, ms: false }, { name: 'stop', get: (r) => r.stop, ms: false }, { name: 'beat', get: (r) => r.beat, ms: false },
  { name: 'status', get: (r) => r.status, ms: false }, { name: 'code', get: (r) => r.code, ms: false },
  { name: 'total_ms', get: (r) => r.totalMs, ms: true },
  // the state set up: the request (reset, model, ui, settle, commit, quiet), and the page's own frames in it
  { name: 'setup_ms', get: (r) => r.prepareMs, ms: true },
  { name: 'reset_ms', get: PH('reset'), ms: true }, { name: 'model_ms', get: PH('model'), ms: true }, { name: 'ui_ms', get: PH('ui'), ms: true },
  { name: 'settle_ms', get: PH('settle'), ms: true }, { name: 'commit_ms', get: PH('commit'), ms: true }, { name: 'quiet_ms', get: PH('quiet'), ms: true },
  { name: 'label_solve_ms', get: FR('label_solve'), ms: true }, { name: 'label_layer_ms', get: FR('label_layer'), ms: true },
  { name: 'engine_ms', get: FR('engine'), ms: true }, { name: 'tween_ms', get: FR('tween'), ms: true },
  { name: 'camera_ms', get: FR('camera'), ms: true }, { name: 'tags_ms', get: FR('tags'), ms: true },
  { name: 'frames', get: FR('frames'), ms: false },
  // the picture: the card layout read, pictures loaded, the 2D paint, the figure's GPU draw and its read back, the thumbnail, the encoder
  { name: 'picture_ms', get: (r) => r.drawMs, ms: true },
  { name: 'state_ms', get: SH('state'), ms: true }, { name: 'card_read_ms', get: SH('read'), ms: true },
  { name: 'masks_ms', get: SH('masks'), ms: true }, { name: 'paint_ms', get: SH('paint'), ms: true },
  { name: 'gpu_draw_ms', get: SH('draw'), ms: true }, { name: 'readback_ms', get: SH('readback'), ms: true },
  { name: 'pre_ms', get: SH('pre'), ms: true }, { name: 'alloc_ms', get: SH('alloc'), ms: true }, { name: 'take_other_ms', get: SH('take_other'), ms: true },
  { name: 'enc_start_ms', get: SH('enc_start'), ms: true },
  { name: 'thumb_ms', get: SH('thumb'), ms: true }, { name: 'encode_ms', get: SH('encode'), ms: true },
  // (picture_ms less every part above: what no lap names, the shot's own call overhead, the awaits between laps)
  {
    name: 'unnamed_ms', ms: true,
    get: (r) => Math.round((r.drawMs - NAMED.reduce((a, k) => a + (r.shot[k] ?? 0), 0)) * 10) / 10,
  },
  { name: 'verify_ms', get: (r) => r.verifyMs, ms: true },
  { name: 'figure_draws', get: (r) => r.draws, ms: false }, { name: 'tries', get: (r) => r.tries, ms: false }, { name: 'note', get: (r) => r.note, ms: false },
];

const cell = (s2: string): string => (/[",\n]/.test(s2) ? `"${s2.replace(/"/g, '""')}"` : s2);
/** The per-slide log, one line a picture: what was asked, how it ended, and the real milliseconds of each step. */
export function timingCsv(rows: readonly FastRow[]): string {
  const lines = rows.map((r) => COLUMNS.map((c) => cell(String(c.get(r)))).join(','));
  return [COLUMNS.map((c) => c.name).join(','), ...lines].join('\n') + '\n';
}

/** The numbers the README and the report state: counts, and the timed milliseconds per picture taken. */
export interface TimingSummary { taken: number; skipped: number; failed: number; totalMs: number; medianMs: number; p90Ms: number; meanPrepareMs: number; meanDrawMs: number }
export function timingSummary(rows: readonly FastRow[]): TimingSummary {
  const ok = rows.filter((r) => r.status === 'taken'), t = ok.map((r) => r.totalMs);
  const mean = (f: (r: FastRow) => number): number => (ok.length ? Math.round(ok.reduce((a, r) => a + f(r), 0) / ok.length) : 0);
  return {
    taken: ok.length, skipped: rows.filter((r) => r.status === 'skipped').length, failed: rows.filter((r) => r.status === 'failed').length,
    totalMs: Math.round(rows.reduce((a, r) => a + r.totalMs, 0)), medianMs: Math.round(median(t)), p90Ms: Math.round(pct(t, 0.9)),
    meanPrepareMs: mean((r) => r.prepareMs), meanDrawMs: mean((r) => r.drawMs),
  };
}

/** The run's own steps, real ms (the page, not a slide): the talks read in, the snapshot host started, the first talk opened and fetched (`warm`), the slides, the contact sheets and files written. */
export type RunSteps = Record<string, number>;
/** The per-run summary: the run's steps, then for every timed column the sum, mean, median, 90th percentile and worst over the pictures taken, then the five slowest and what each spent most on. */
export function timingSummaryText(rows: readonly FastRow[], run: RunSteps, wallMs: number): string {
  const ok = rows.filter((r) => r.status === 'taken'), sum = timingSummary(rows), f1 = (v: number): string => (Math.round(v * 10) / 10).toFixed(1);
  const out = [
    `Timing summary (real ms; every number was measured on this page in this run)`,
    `Pictures: ${sum.taken} taken, ${sum.skipped} not taken (no still of them), ${sum.failed} failed. Wall time ${f1(wallMs)} ms.`, '',
    'Run steps:', ...Object.entries(run).map(([k, v]) => `  ${k.padEnd(22)} ${f1(v).padStart(10)}`), '',
    `Per picture taken (${ok.length}):`, `  ${'step'.padEnd(18)} ${'sum'.padStart(10)} ${'mean'.padStart(9)} ${'median'.padStart(9)} ${'p90'.padStart(9)} ${'worst'.padStart(9)}`,
  ];
  for (const c of COLUMNS.filter((x) => x.ms)) {
    const v = ok.map((r) => c.get(r)).filter((x): x is number => typeof x === 'number');
    if (!v.length) continue;
    const total = v.reduce((a, b) => a + b, 0);
    out.push(`  ${c.name.padEnd(18)} ${f1(total).padStart(10)} ${f1(total / v.length).padStart(9)} ${f1(median(v)).padStart(9)} ${f1(pct(v, 0.9)).padStart(9)} ${f1(Math.max(...v)).padStart(9)}`);
  }
  out.push('', 'Reading it: total = setup (reset, model, ui, settle, commit, quiet) + picture (state, GPU draw, read back, card read, masks, paint, thumbnail) + verify.',
    'The page\'s frames (engine, tween, camera, tags, label layer and solve) happen inside setup.',
    'encode_ms runs off the main thread while the next slide is reached, so it is not part of total.', '');
  const parts = ['reset_ms', 'model_ms', 'ui_ms', 'settle_ms', 'commit_ms', 'quiet_ms', 'card_read_ms', 'masks_ms', 'paint_ms', 'gpu_draw_ms', 'readback_ms'];
  out.push('Slowest pictures:');
  for (const r of [...ok].sort((a, b) => b.totalMs - a.totalMs).slice(0, 5)) {
    const nums = parts.map((p) => [p, COLUMNS.find((c) => c.name === p)!.get(r)] as const);
    const top = nums.filter((x): x is readonly [string, number] => typeof x[1] === 'number').sort((a, b) => b[1] - a[1]).slice(0, 3);
    out.push(`  ${f1(r.totalMs).padStart(9)} ms  ${r.file}  (most in ${top.map(([n, v]) => `${n.replace(/_ms$/, '')} ${f1(v)}`).join(', ')})`);
  }
  return out.join('\n') + '\n';
}

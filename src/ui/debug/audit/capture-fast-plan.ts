// ?audit's fast capture (capture-fast.ts), the parts that need no page: which pictures a request takes, what each is called, the loop that takes them through the snapshot host's
// prepare, verify and release (src/debug/snapshot, docs/snapshot.md), and the per-slide millisecond log that goes in the zip. Pure of the page (the page hands in `deps`), so a Node test
// drives all of it (tests/capture-fast.test.ts).
import type { AnyTarget, SlideTarget, Stats, Ticket, Verdict } from '../../../debug/snapshot/types.ts';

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
}

const pad2 = (n: number): string => String(n).padStart(2, '0');
/** A file-name piece: lower-case words joined by dashes (the capture's own `slug`, capture-model.ts, without its import). */
const fileSlug = (s: string): string => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || 'slide';
/** The target id of a picture: a letter, then the stop and the beat, then the talk, within targets.ts' 64 plain characters. */
export const targetId = (deck: string, stop: number, beat: number): string => `s${stop}b${beat}-${deck.toLowerCase().replace(/[^a-z0-9_-]+/g, '-')}`.slice(0, 63);

/** The pictures a request takes. With a `pick` (Random 5, ticked slides, a request) each picked slide is taken once, on its LAST beat (the end state a person is left on, as the walk's
 *  jump does: capture-jump.ts); with none, every slide of the talks is taken on every beat. `folder(deck)` is the talk's folder name (capture-pick.ts deckFolder). */
export function planFast(decks: readonly FastDeck[], pick: ReadonlySet<string> | null, folder: (deck: string) => string): FastItem[] {
  const out: FastItem[] = [];
  for (const d of decks) {
    d.stops.forEach((s, stop) => {
      if (s.kind !== 'slide' || !s.slideId) return;
      if (pick && !pick.has(`${d.id}:${stop}`)) return;
      const first = pick ? s.beats - 1 : 0;
      for (let beat = first; beat < s.beats; beat++) {
        const sub = pick ? 0 : beat;
        out.push({
          deck: d.id, deckTitle: d.title, stop, beat, beats: s.beats, slideId: s.slideId, title: s.title,
          n: sub ? `${stop + 1}.${sub + 1}` : `${stop + 1}`, base: `${folder(d.id)}/${pad2(stop + 1)}-${pad2(sub + 1)}-${fileSlug(s.title)}`, id: targetId(d.id, stop, beat),
        });
      }
    });
  }
  return out;
}

export const slideTargetOf = (it: FastItem, look: string): SlideTarget =>
  ({ kind: 'slide', id: it.id, deck: it.deck, slide: it.slideId, beat: it.beat, hides: [], look, chevrons: false });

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
}

const codeOf = (e: unknown): string => (e && typeof e === 'object' && typeof (e as { code?: unknown }).code === 'string' ? (e as { code: string }).code : 'failed');
const messageOf = (e: unknown): string => String((e as Error)?.message ?? e);
const r1 = (v: number): number => Math.round(v * 10) / 10;

/** Each item through the snapshot host: prepare (the page reaches the slide and draws the figure once), the screen drawn into the picture, then verify (no figure draw, no move since). A picture
 *  that did not pass is taken again, at most `retakes` times; a slide that is no still is listed as skipped. A stop ends the run between items. */
export async function runFast<S>(items: readonly FastItem[], d: FastDeps<S>): Promise<{ rows: FastRow[]; stopped: boolean }> {
  const rows: FastRow[] = [], retakes = d.retakes ?? 1;
  let stopped = false;
  for (let i = 0; i < items.length; i++) {
    if (d.stop()) { stopped = true; break; }
    const it = items[i]!;
    d.status(`${i + 1} of ${items.length}: ${it.deckTitle} ${it.n} “${it.title}”`);
    const t0 = d.now(), draws0 = d.api.stats().draws;
    const row: FastRow = {
      file: it.base, deck: it.deck, stop: it.stop, beat: it.beat, id: it.id, status: 'failed', code: '', note: '',
      prepareMs: 0, drawMs: 0, verifyMs: 0, totalMs: 0, draws: 0, phases: {}, tries: 0,
    };
    for (let tries = 1; tries <= 1 + retakes && row.status !== 'taken' && row.status !== 'skipped'; tries++) {
      row.tries = tries;
      let ticket: Ticket;
      const p0 = d.now();
      try { ticket = await d.api.prepare(slideTargetOf(it, d.look)); } catch (e) {
        row.prepareMs = r1(d.now() - p0); row.code = codeOf(e); row.note = messageOf(e);
        if (NOT_A_STILL.includes(row.code)) row.status = 'skipped';
        else row.note += ` | ${d.api.trace().slice(-4).join(' | ')}`;
        continue;
      }
      row.prepareMs = r1(d.now() - p0); row.phases = { ...d.api.stats().phases };
      try {
        const w0 = d.now();
        const shot = await d.shoot(it);
        row.drawMs = r1(d.now() - w0);
        if (!shot) { row.code = 'not-drawn'; row.note = 'the page could not be drawn'; continue; }
        const v0 = d.now(), v = d.api.verify(ticket);
        row.verifyMs = r1(d.now() - v0);
        if (!v.valid) { row.code = 'changed-while-drawn'; row.note = v.reasons.join('; '); continue; }
        row.status = 'taken'; row.code = ''; row.note = '';
        row.totalMs = r1(d.now() - t0); row.draws = d.api.stats().draws - draws0;
        d.taken(it, shot, ticket, row);
      } finally { d.api.release(ticket); }
    }
    row.totalMs = r1(d.now() - t0); row.draws = d.api.stats().draws - draws0;
    rows.push(row);
    d.progress(i + 1, items.length);
  }
  return { rows, stopped };
}

const median = (v: number[]): number => { if (!v.length) return 0; const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2; };
const pct = (v: number[], p: number): number => { if (!v.length) return 0; const s = [...v].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]!; };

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

const PHASE_COLS = ['reset', 'model', 'ui', 'settle', 'commit', 'quiet'] as const;
const cell = (s: string): string => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
/** The per-slide log, one line a picture: what was asked, how it ended, and the real milliseconds of each part. */
export function timingCsv(rows: readonly FastRow[]): string {
  const head = ['file', 'deck', 'stop', 'beat', 'status', 'code', 'total_ms', 'prepare_ms', 'draw_ms', 'verify_ms', ...PHASE_COLS.map((p) => `${p}_ms`), 'figure_draws', 'tries', 'note'];
  const lines = rows.map((r) => {
    const cols = [r.file, r.deck, r.stop, r.beat, r.status, r.code, r.totalMs, r.prepareMs, r.drawMs, r.verifyMs, ...PHASE_COLS.map((p) => r.phases[p] ?? ''), r.draws, r.tries, r.note];
    return cols.map((v) => cell(String(v))).join(',');
  });
  return [head.join(','), ...lines].join('\n') + '\n';
}

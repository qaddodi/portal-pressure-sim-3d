// ?audit's capture progress, the pure part (no page, no DOM): what each size is doing, how far along it is, how long a slide takes, and when the run will end. The Mac's outer page
// (capture-outer.ts) keeps one track a size from the frames' messages; the self-test panel (`?audit=here`) keeps one for itself; capture-progress-ui.ts draws them. A Node test reads
// all of it (tests/capture-progress.test.ts).
//
// Where the numbers come from: the capture's own `progress(n, total)` (slides done of all) gives the pace; the snapshot method's per-slide events (`CaptureDetail`: the phase a slide is in,
// and its row when it ends: taken, retaken, skipped, failed) give the name, the phase and the counts. The older walk (`&fast=0`) sends only the first, so it shows the pace and its status text.
// The ETA is the median seconds a slide has taken so far (a cold first slide of a talk is slow and a median is not pulled by it) times the slides left.

/** What a slide is waiting on: the model answering, the page and the cards settling, the picture being drawn and read back, the check after it, the files being written. */
export type Phase = 'model' | 'settle' | 'picture' | 'check' | 'files';
export const PHASE_WORDS: Readonly<Record<Phase, string>> = { model: 'Setting the model', settle: 'Settling', picture: 'Drawing the picture', check: 'Checking it', files: 'Writing the files' };

/** What a picture cost to reach (12 Dec, his reviewer: one "warm median" mixed two things that differ by 2x): opening another talk, moving to another slide of the same talk, and changing the
 *  panel on the same slide (a later beat, a choice, the phone's second view). Each is timed and told apart. */
export type Op = 'talk' | 'slide' | 'panel';
export const OPS: readonly Op[] = ['talk', 'slide', 'panel'];
export const OP_WORDS: Readonly<Record<Op, string>> = { talk: 'Opening another talk', slide: 'Moving to another slide', panel: 'Changing the panel on the same slide' };
/** Which of the three a row is, from the row before it in the run's order (null for the first). */
export const opOf = (prev: { deck: string; stop: number } | null, row: { deck: string; stop: number; choice?: string }): Op =>
  !prev || prev.deck !== row.deck ? 'talk' : row.choice || prev.stop === row.stop ? 'panel' : 'slide';

/** One slide's event from the capture loop (the snapshot method's shared loop, capture-fast-plan.ts). `i` and `of` count in the talk. */
export type CaptureDetail =
  | { kind: 'phase'; phase: Phase; i: number; of: number; deck: string; n: string; title: string }
  | {
    kind: 'slide'; i: number; of: number; deck: string; n: string; title: string; status: 'taken' | 'skipped' | 'failed'; code: string; tries: number; ms: number; setupMs: number; pictureMs: number;
    /** what the picture cost to reach: another talk, another slide, another panel */
    op?: Op;
  };

export type Stage = 'waiting' | 'loading' | 'running' | 'done' | 'failed';
export interface Track {
  id: string; label: string; stage: Stage;
  /** real ms the run began for this size (its frame was made) */
  beganAt: number;
  /** a plain line about the stage (loading the app, trying again, why it failed) */
  note: string;
  n: number; total: number;
  /** real ms (clock.nowReal) of the last time `n` moved; null until the first slide ends */
  lastAt: number | null;
  /** real ms one slide took, the last 40: the gap between the capture's own progress steps */
  gaps: number[];
  /** the slide it is on, by the phase events; `text` is the capture's own status line (the only words the older walk gives) */
  slide: { deck: string; n: string; title: string } | null; phase: Phase | null; text: string;
  taken: number; retaken: number; skipped: number; failed: number;
  slowest: { name: string; ms: number } | null;
  /** real ms of each picture taken, by what it cost to reach (all of them: they are few) */
  ops: Record<Op, number[]>;
  problems: string[];
  /** real ms the run's frame ended, and why when it did not finish */
  endedAt: number | null; why: string;
}

export const newTrack = (id: string, label: string, beganAt = 0): Track => ({
  id, label, beganAt, stage: 'waiting', note: '', n: 0, total: 0, lastAt: null, gaps: [], slide: null, phase: null, text: '',
  taken: 0, retaken: 0, skipped: 0, failed: 0, slowest: null, ops: { talk: [], slide: [], panel: [] }, problems: [], endedAt: null, why: '',
});

const GAPS = 40;
/** The slide's name as a person reads it: "Ascites 5 “The first tap”". */
export const slideName = (s: { deck: string; n: string; title: string }): string => `${s.deck} ${s.n}${s.title ? ` “${s.title}”` : ''}`;

export function onLoading(t: Track, note: string): void { if (t.stage === 'waiting' || t.stage === 'loading') t.stage = 'loading'; t.note = note; }

/** The capture's own step count. A step that moved `n` forward by k slides took (now - last) / k each.
 *  The first step has no start to measure from (it pays for the app's start), so it gives no gap. */
export function onProgress(t: Track, n: number, total: number, text: string, now: number): void {
  if (t.stage === 'done' || t.stage === 'failed') return;
  t.stage = 'running'; t.note = ''; t.total = Math.max(total, n); t.text = text;
  if (n > t.n) {
    if (t.lastAt !== null) { const each = (now - t.lastAt) / (n - t.n); for (let k = 0; k < n - t.n; k++) t.gaps.push(each); if (t.gaps.length > GAPS) t.gaps.splice(0, t.gaps.length - GAPS); }
    t.lastAt = now;
  }
  t.n = n;
}

export function onDetail(t: Track, d: CaptureDetail): void {
  if (t.stage === 'done' || t.stage === 'failed') return;
  if (d.kind === 'phase' && d.phase === 'files') { t.slide = null; t.phase = 'files'; return; }
  t.slide = { deck: d.deck, n: d.n, title: d.title };
  if (d.kind === 'phase') { t.phase = d.phase; return; }
  t.phase = null;
  const name = slideName(d);
  if (d.status === 'taken') { t.taken++; if (d.tries > 1) { t.retaken++; t.problems.push(`${name}: taken again (${d.tries} tries)`); } }
  else if (d.status === 'skipped') { t.skipped++; t.problems.push(`${name}: not taken (${d.code})`); }
  else { t.failed++; t.problems.push(`${name}: failed (${d.code})`); }
  if (d.status === 'taken' && (!t.slowest || d.ms > t.slowest.ms)) t.slowest = { name, ms: d.ms };
  if (d.status === 'taken' && d.op) t.ops[d.op].push(d.ms);
}

/** The three kinds over every size: how many pictures and their median ms (null median when there were none). */
export function opsView(tracks: readonly Track[]): { op: Op; n: number; medianMs: number | null }[] {
  return OPS.map((op) => { const v = tracks.flatMap((t) => t.ops[op]); return { op, n: v.length, medianMs: v.length ? median(v) : null }; });
}

/** The frame ended: `why` set means it did not finish its slides (a stop is not a failure: its pictures are kept). */
export function onEnd(t: Track, now: number, why = '', stopped = false): void {
  t.endedAt = now; t.why = why; t.phase = null; t.note = '';
  t.stage = why && !stopped ? 'failed' : 'done';
}

const median = (v: readonly number[]): number => { if (!v.length) return 0; const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2; };

export interface TrackView {
  pct: number; ofText: string; medianMs: number | null; lastMs: number | null;
  /** real ms left by the median, null while it is too early to say (fewer than three slides timed) or the frame has ended */
  etaMs: number | null; finished: boolean;
}
/** A run is judged after this many slides have been timed: one slide says nothing about the next. */
export const MIN_TIMED = 3;
export function viewOf(t: Track): TrackView {
  const finished = t.stage === 'done' || t.stage === 'failed';
  const timed = t.gaps.length >= MIN_TIMED, med = t.gaps.length ? median(t.gaps) : null;
  const left = Math.max(0, t.total - t.n);
  return {
    pct: t.total > 0 ? Math.min(100, Math.floor((t.n / t.total) * 100)) : 0, ofText: t.total > 0 ? `${t.n} of ${t.total}` : '',
    medianMs: med, lastMs: t.gaps.length ? t.gaps[t.gaps.length - 1]! : null,
    etaMs: finished ? null : timed && med !== null ? med * left : null, finished,
  };
}

export interface Overall { n: number; total: number; pct: number; elapsedMs: number; etaMs: number | null; endsAt: number | null; medianMs: number | null; running: number; finished: number }
/** The whole run: the slides done in every size over all of them (a size that has not said its count yet is assumed as long as the ones that have), the time since the start, and the
 *  end of the slowest size (the sizes run side by side, so the run ends with its slowest). `null` while any size still running has too few slides timed to say. */
export function overallOf(tracks: readonly Track[], startedAt: number, now: number): Overall {
  const known = tracks.filter((t) => t.total > 0), avg = known.length ? known.reduce((s, t) => s + t.total, 0) / known.length : 0;
  const total = Math.round(known.reduce((s, t) => s + t.total, 0) + avg * (tracks.length - known.length)), n = tracks.reduce((s, t) => s + t.n, 0);
  const live = tracks.filter((t) => t.stage !== 'done' && t.stage !== 'failed'), views = live.map(viewOf);
  const etas = views.map((v) => v.etaMs), ready = live.length > 0 && etas.every((e) => e !== null);
  const eta = !live.length ? 0 : ready ? Math.max(...(etas as number[])) : null;
  const meds = tracks.filter((t) => t.gaps.length >= MIN_TIMED).map((t) => median(t.gaps));
  return {
    n, total, pct: total > 0 ? Math.min(100, Math.floor((n / total) * 100)) : 0, elapsedMs: Math.max(0, now - startedAt), etaMs: eta, endsAt: eta === null ? null : now + eta,
    medianMs: meds.length ? median(meds) : null, running: live.length, finished: tracks.length - live.length,
  };
}

/** "42 s", "4 min 12 s", "1 h 05 min". */
export function durationText(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
  return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')} min`;
}
/** A slide's time: "240 ms" under a second, "2.9 s" above. */
export const slideTimeText = (ms: number): string => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);
/** The time left as a person plans with it: the nearest 5 s under a minute, the nearest 10 s under ten minutes, the minute after. */
export function leftText(ms: number): string {
  if (ms < 3000) return 'under 3 s';
  if (ms < 60000) return `${Math.max(5, Math.round(ms / 5000) * 5)} s`;
  if (ms < 600000) return durationText(Math.round(ms / 10000) * 10000);
  return durationText(Math.round(ms / 60000) * 60000);
}
/** "about 5 min left", or "estimating" while fewer than three slides are timed. */
export const etaText = (ms: number | null): string => (ms === null ? 'estimating' : ms < 3000 ? 'almost done' : `about ${leftText(ms)} left`);
/** The words under a size's bar: the slide and what it waits on, or the stage's own words. */
export function nowText(t: Track): string {
  if (t.stage === 'waiting') return 'Waiting to start';
  if (t.stage === 'loading') return t.note || 'Loading the app';
  if (t.stage === 'done') return t.why ? `Stopped: ${t.why}` : 'Finished';
  if (t.stage === 'failed') return `Did not finish: ${t.why || 'no reason given'}`;
  if (t.phase === 'files') return `${PHASE_WORDS.files}`;
  if (t.slide) return `${t.phase ? `${PHASE_WORDS[t.phase]}: ` : ''}${slideName(t.slide)}`;
  return t.text;
}
/** What went wrong or was done twice so far in a size, in the fixed slot beside the slide. */
export const countsText = (t: Track): string => (t.failed || t.retaken || t.skipped
  ? [t.failed ? `${t.failed} failed` : '', t.retaken ? `${t.retaken} retaken` : '', t.skipped ? `${t.skipped} skipped` : ''].filter(Boolean).join(', ')
  : t.taken || t.n ? 'no problems' : '');

/** The finished summary, line by line: the headline and one line a size, then every slide that failed, was skipped or was taken again (the first `max`). */
export function summaryOf(tracks: readonly Track[], runMs: number, o: { stopped?: boolean; max?: number } = {}): { headline: string; sizes: string[]; ops: string[]; problems: string[] } {
  const pictures = tracks.reduce((s, t) => s + (t.taken || (t.stage === 'done' ? t.n : 0)), 0);
  const failedSizes = tracks.filter((t) => t.stage === 'failed').length;
  const plural = (n: number, w: string): string => `${n} ${w}${n === 1 ? '' : 's'}`;
  const did = failedSizes ? `, ${failedSizes} did not finish` : '';
  const headline = `${o.stopped ? 'Stopped after' : 'Finished in'} ${durationText(runMs)}. ${plural(pictures, 'picture')} in ${plural(tracks.length, 'size')}${did}.`;
  const sizes = tracks.map((t) => {
    const v = viewOf(t), bits = [t.stage === 'failed' ? `did not finish (${t.why || 'no reason given'})` : `${t.taken || t.n} of ${t.total || t.n} taken`];
    if (t.endedAt !== null) bits.push(`in ${durationText(t.endedAt - t.beganAt)}`);
    if (v.medianMs !== null) bits.push(`median ${slideTimeText(v.medianMs)} a slide`);
    if (t.slowest) bits.push(`slowest ${t.slowest.name} ${slideTimeText(t.slowest.ms)}`);
    bits.push(t.failed || t.retaken || t.skipped ? countsText(t) : 'none failed');
    return `${t.label}: ${bits.join(' · ')}`;
  });
  const all = tracks.flatMap((t) => t.problems.map((p) => `${t.label}: ${p}`)), max = o.max ?? 6;
  const ops = opsView(tracks).filter((v) => v.n).map((v) => `${OP_WORDS[v.op]}: median ${slideTimeText(v.medianMs!)} (${plural(v.n, 'picture')})`);
  return { headline, sizes, ops, problems: all.length > max ? [...all.slice(0, max), `and ${all.length - max} more (every one is in the zip's report)`] : all };
}

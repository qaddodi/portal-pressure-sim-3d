// ?audit's capture progress, drawn: the one panel both capture screens use (the Mac's outer page, capture-outer.ts, one row a size; the self-test panel `?audit=here`, page.ts, one size).
// What the numbers mean is capture-progress.ts. This file only builds the rows once and writes their text.
//
// It never makes the capture slower: the rows are built when a run starts and never again; a message from a frame only sets a number in a track (no DOM); the page is written four times
// a second at most, by a real-time timer, and a text is written only when it differs from what is there. Every number sits in a slot of fixed width in tabular figures, so nothing reflows
// (the owner's standing rule for live cards, 10 Dec). No layout is read.
import { clock, type TimerId } from '../../../clock/frame.ts';
import { ensureCaptureStyle } from './capture-style.ts';
import {
  newTrack, onLoading, onProgress, onDetail, onEnd, viewOf, overallOf, summaryOf, opsView, OP_WORDS, nowText, countsText, etaText, leftText, durationText, slideTimeText,
  type Track, type CaptureDetail,
} from './capture-progress.ts';

const mk = (doc: Document, tag: string, cls = '', text = ''): HTMLElement => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const put = (e: HTMLElement, s: string): void => { if (e.textContent !== s) e.textContent = s; };
const wall = (offsetMs: number): string => new Date(new Date().getTime() + offsetMs).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

interface Row {
  t: Track; box: HTMLElement; name: HTMLElement; of: HTMLElement; eta: HTMLElement; fill: HTMLElement; now: HTMLElement; counts: HTMLElement; rail: HTMLElement; head: HTMLElement;
}
export interface ProgressUi {
  el: HTMLElement;
  /** a run begins: one row a size, in this order; every number from zero */
  start(sizes: readonly { id: string; label: string }[]): void;
  loading(id: string, note: string): void;
  /** a size's frame is started again (a part of the app would not load): its count and pace start over, its row stays */
  restart(id: string, note: string): void;
  progress(id: string, n: number, total: number, text: string): void;
  detail(id: string, d: CaptureDetail): void;
  /** a size's frame ended: `why` says what stopped it, `stopped` that the person did (its pictures are kept) */
  ended(id: string, why?: string, stopped?: boolean): void;
  /** every size ended: the finished summary */
  finish(stopped: boolean): void;
  /** the tracks, as the summary reads them */
  tracks(): readonly Track[];
  /** write the page now (the timer does it four times a second; a test calls it) */
  render(): void;
  stop(): void;
}

/** `time` is the page's real-time clock by default; a test hands in its own (`every` returns what `cancel` takes). */
export interface Timing { now(): number; every(fn: () => void, ms: number): TimerId; cancel(id: TimerId): void }
const PAGE_TIME: Timing = { now: () => clock.nowReal(), every: (fn, ms) => clock.every(fn, ms, 'capture-progress'), cancel: (id) => clock.cancel(id) };
export function progressUi(doc: Document, time: Timing = PAGE_TIME): ProgressUi {
  const now = (): number => time.now();
  ensureCaptureStyle(doc);
  const el = mk(doc, 'div', 'cap-prog'); el.hidden = true; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'off');
  let rows: Row[] = [], startedAt = 0, timer: TimerId | null = null, finished: { stopped: boolean; at: number; clock: string } | null = null;
  let title: HTMLElement, big: HTMLElement, fill: HTMLElement, stats: HTMLElement[] = [], caps: HTMLElement[] = [], sum: HTMLElement;
  let opRows: { label: HTMLElement; ms: HTMLElement; n: HTMLElement }[] = [];

  const build = (sizes: readonly { id: string; label: string }[]): void => {
    el.textContent = ''; rows = [];
    const head = mk(doc, 'div', 'cap-row');
    title = mk(doc, 'span', 'cap-grow cap-title', 'Capturing'); big = mk(doc, 'span', 'cap-num cap-big', ''); head.append(title, big);
    const rail = mk(doc, 'div', 'cap-rail'); fill = mk(doc, 'div', 'cap-fill'); rail.append(fill);
    const grid = mk(doc, 'div', 'cap-stats'); stats = []; caps = [];
    for (const c of ['Elapsed', 'Left', 'Ends about', 'A slide']) {
      const cell = mk(doc, 'div'), cap = mk(doc, 'span', 'cap-dim', c), v = mk(doc, 'b', '', ' ');
      cell.append(cap, v); grid.append(cell); caps.push(cap); stats.push(v);
    }
    el.append(head, rail, grid);
    // (what a picture cost to reach, in three fixed rows: the median of each kind so far)
    const ops = mk(doc, 'div', 'cap-ops'); opRows = [];
    for (const v of opsView([])) {
      const line = mk(doc, 'div', 'cap-row cap-dim'), label = mk(doc, 'span', 'cap-grow', OP_WORDS[v.op]);
      const ms = mk(doc, 'span', 'cap-num cap-w-eta', ''), n = mk(doc, 'span', 'cap-num cap-w-count', '');
      line.append(label, ms, n); ops.append(line); opRows.push({ label, ms, n });
    }
    el.append(ops);
    for (const s of sizes) {
      const box = mk(doc, 'div', 'cap-size'), top = mk(doc, 'div', 'cap-row'), name = mk(doc, 'span', 'cap-grow cap-name', s.label);
      const of = mk(doc, 'span', 'cap-num cap-w-of', ''), eta = mk(doc, 'span', 'cap-num cap-dim cap-w-eta', '');
      top.append(name, of, eta);
      const r = mk(doc, 'div', 'cap-rail cap-thin'), f = mk(doc, 'div', 'cap-fill'); r.append(f);
      const line = mk(doc, 'div', 'cap-row cap-dim'), nowEl = mk(doc, 'span', 'cap-grow', ''), counts = mk(doc, 'span', 'cap-num cap-w-count', '');
      line.append(nowEl, counts);
      box.append(top, r, line); el.append(box);
      // (one size alone has no row of its own: the figures above are its figures; only the line of what it is doing stays)
      if (sizes.length === 1) { top.hidden = true; r.hidden = true; }
      rows.push({ t: newTrack(s.id, s.label, startedAt), box, name, of, eta, fill: f, now: nowEl, counts, rail: r, head: top });
    }
    sum = mk(doc, 'div', 'cap-sum'); sum.hidden = true; el.append(sum);
  };

  const render = (): void => {
    if (!rows.length) return;
    const t = now(), tracks = rows.map((r) => r.t), all = overallOf(tracks, startedAt, finished?.at ?? t);
    const live = finished === null;
    put(title, live ? 'Capturing' : finished!.stopped ? 'Stopped' : 'Finished');
    put(big, all.total > 0 ? `${all.n} of ${all.total}` : '');
    fill.style.transform = `scaleX(${all.total > 0 ? Math.min(1, all.n / all.total) : 0})`;
    put(caps[2]!, live ? 'Ends about' : 'Finished at');
    put(stats[0]!, durationText(all.elapsedMs));
    put(stats[1]!, live ? (all.etaMs === null ? 'estimating' : leftText(all.etaMs)) : 'none');
    put(stats[2]!, live ? (all.endsAt === null ? 'estimating' : wall(all.endsAt - t)) : finished!.clock);
    put(stats[3]!, all.medianMs === null ? 'estimating' : slideTimeText(all.medianMs));
    opsView(tracks).forEach((v, i) => { put(opRows[i]!.ms, v.medianMs === null ? '' : `median ${slideTimeText(v.medianMs)}`); put(opRows[i]!.n, v.n ? `${v.n} pictures` : ''); });
    for (const r of rows) {
      const v = viewOf(r.t);
      put(r.name, r.t.label); put(r.of, v.ofText);
      put(r.eta, r.t.stage === 'done' ? (r.t.why ? 'stopped' : 'done') : r.t.stage === 'failed' ? 'did not finish' : r.t.stage === 'running' ? etaText(v.etaMs) : '');
      r.fill.style.transform = `scaleX(${v.pct / 100})`;
      put(r.now, nowText(r.t));
      const counts = countsText(r.t);
      put(r.counts, counts);
      r.counts.className = `cap-num cap-w-count${r.t.failed || r.t.stage === 'failed' ? ' cap-bad' : ''}`;
    }
    if (finished) {
      const s = summaryOf(tracks, finished.at - startedAt, { stopped: finished.stopped });
      sum.textContent = '';
      sum.append(mk(doc, 'div', 'cap-head', s.headline));
      for (const l of s.sizes) sum.append(mk(doc, 'div', '', l));
      for (const l of s.ops) sum.append(mk(doc, 'div', '', l));
      for (const p of s.problems) sum.append(mk(doc, 'div', 'cap-bad', p));
      sum.hidden = false;
    }
  };
  const stopTimer = (): void => { if (timer !== null) { time.cancel(timer); timer = null; } };
  const byId = (id: string): Track | undefined => rows.find((r) => r.t.id === id)?.t;
  return {
    el,
    start(sizes) {
      stopTimer(); finished = null; startedAt = now(); build(sizes); el.hidden = false; render();
      // (real time, never the page's scaled clock: a speed mode must not make the panel write a thousand times a second)
      timer = time.every(render, 250);
    },
    loading(id, note) { const t = byId(id); if (t) onLoading(t, note); },
    restart(id, note) { const t = byId(id); if (t) { Object.assign(t, newTrack(t.id, t.label, t.beganAt)); onLoading(t, note); } },
    progress(id, n, total, text) { const t = byId(id); if (t) onProgress(t, n, total, text, now()); },
    detail(id, d) { const t = byId(id); if (t) onDetail(t, d); },
    ended(id, why = '', stopped = false) { const t = byId(id); if (t) onEnd(t, now(), why, stopped); },
    finish(stopped) { finished = { stopped, at: now(), clock: wall(0) }; stopTimer(); render(); },
    tracks: () => rows.map((r) => r.t),
    render, stop: stopTimer,
  };
}

/** What a run shows, in the order it reads: the status line, the older bar and its words (the self-test's, hidden in a capture), the progress panel, and Stop BELOW the progress. The self-test panel
 *  (page.ts) puts this one block alone in the middle of the screen while a run goes (`.au-run`); nothing in it is positioned, so the order here is the order on screen. */
export function runStage(doc: Document, p: { status: HTMLElement; bar: HTMLElement; words: HTMLElement; prog: ProgressUi; stop: HTMLElement }): HTMLElement {
  const stage = mk(doc, 'div', 'au-stage');
  stage.append(p.status, p.bar, p.words, p.prog.el, p.stop);
  return stage;
}

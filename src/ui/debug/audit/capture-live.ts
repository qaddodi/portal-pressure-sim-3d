// What a capture writes to storage WHILE it runs besides its pictures: the timing and the log of every slide so far, and a short README that says where the run is. A page that ends mid-run
// (the browser dropped it, the phone reloaded it) leaves these in the session beside the pictures, so "Recover last capture" and "Save brief export" give the same report a finished run does, up to
// the last slide. At the end of a run the whole versions are written under the same names and replace these (capture-fast.ts; the frame hands both up, capture-child.ts).
// Pure: tests/capture-live.test.ts.
import type { ZipFile } from '../../capture/zip.ts';
import { opLines, timingCsv, timingSummaryText, type FastRow, type RunSteps } from './capture-fast-plan.ts';

/** The files a run writes as it goes and writes whole at its end. The frame's final message sends these even though a part already carried them. */
export const LIVE_FILES: readonly string[] = ['README.txt', 'timing.csv', 'timing-summary.txt', 'log.txt'];
export const isLiveFile = (name: string): boolean => LIVE_FILES.includes(name);

/** log.txt: for every picture, what the page waited on and for how long (ms since its request began). */
export function logText(rows: readonly FastRow[]): string {
  return rows.map((r) => `${r.file} (${r.status}${r.code ? ` ${r.code}` : ''}, ${r.totalMs} ms)\n${r.log.map((l) => `  ${l}`).join('\n')}`).join('\n\n');
}

/** One thing the page itself did that the OS or the person can cause: hidden, shown, frozen, left. A run that ends with no such line was not backgrounded. */
export interface PageEvent { atMs: number; what: string; slide: number }
export const eventLine = (e: PageEvent, of: number): string => `${(Math.round(e.atMs / 100) / 10).toFixed(1)} s into the run, after slide ${e.slide} of ${of}: ${e.what}`;

export interface LiveState {
  rows: readonly FastRow[];
  steps: RunSteps;
  wallMs: number;
  total: number;
  build: string;
  /** "16:37:27 on 440x736 at 3x" and the time of this write, in words */
  startedWords: string;
  writtenWords: string;
  about?: string;
  /** the slide the run is at: talk title, its number and title */
  now: { deck: string; n: string; title: string } | null;
  decksDone: number;
  decks: number;
  events: readonly PageEvent[];
  /** the slide the run had begun when this was written (it has no row yet), and what the page held then (page-holds.ts) */
  working?: string;
  facts?: string;
}

/** The page events as README lines (none: it says the page was never hidden). */
export function eventLines(events: readonly PageEvent[], of: number): string[] {
  return events.length ? ['The page reported:', ...events.map((e) => `  ${eventLine(e, of)}`)] : ['The page reported no hide, freeze or leave while it ran (it was in front the whole time).'];
}

/** The files as of now: timing.csv, timing-summary.txt, log.txt and a README that says the run had not ended and where it was. */
export function liveFiles(s: LiveState): ZipFile[] {
  const enc = new TextEncoder(), done = s.rows.length;
  const taken = s.rows.filter((r) => r.status === 'taken').length, skipped = s.rows.filter((r) => r.status === 'skipped').length, failed = s.rows.filter((r) => r.status === 'failed').length;
  const last = s.rows[s.rows.length - 1];
  return [
    { name: 'timing.csv', data: enc.encode(timingCsv(s.rows)) },
    { name: 'timing-summary.txt', data: enc.encode(timingSummaryText(s.rows, s.steps, s.wallMs)) },
    { name: 'log.txt', data: enc.encode(logText(s.rows)) },
    { name: 'README.txt', data: enc.encode([
      'Portal pressure simulator: slides taken on the snapshot method',
      'THIS RUN HAD NOT ENDED when this file was written. If it is in a zip, the page ended before the run did (a recovered capture): the files here are what it had finished.',
      'A run that ends replaces this file with its whole README.',
      ...(s.about ? [s.about] : []), `Build: ${s.build}`, `Started: ${s.startedWords}`,
      `Last written: ${s.writtenWords}, ${(Math.round(s.wallMs / 100) / 10).toFixed(1)} s into the run.`,
      `Slides finished: ${done} of ${s.total} (${taken} taken, ${skipped} not taken because no still of them is true, ${failed} failed), in ${s.decksDone} of ${s.decks} talks finished.`,
      s.now ? `At that time: ${s.now.deck} ${s.now.n} "${s.now.title}"${last ? `; the last slide with a row is ${last.file}` : ''}.` : 'It had not reached its first slide.',
      ...(s.working ? [`It had begun: ${s.working}`] : []), ...(s.facts ? [s.facts] : []),
      ...opLines(s.rows), ...eventLines(s.events, done),
      'timing.csv, timing-summary.txt and log.txt hold every slide finished so far, written as the run went (the same files a finished run has).',
      'Pictures and the slides\' JSON are written a talk at a time and every ten slides, so at most the last few slides before the end are missing.',
    ].join('\n')) },
  ];
}

/** The page's hide / show / freeze / leave, noted as they happen with how far the run was. Returns what happened so far and a stop. */
export function watchPage(doc: Document, win: Window, nowMs: () => number, slide: () => number): { events: PageEvent[]; stop(): void } {
  const events: PageEvent[] = [];
  const note = (what: string): void => { events.push({ atMs: nowMs(), what, slide: slide() }); };
  const onVis = (): void => note(doc.visibilityState === 'hidden' ? 'the page was hidden (another tab or app in front, or the screen locked)' : 'the page was in front again');
  const onHide = (e: Event): void => note(`the page was left (pagehide${(e as PageTransitionEvent).persisted ? ', kept in the back/forward cache' : ''})`);
  const onFreeze = (): void => note('the browser froze the page');
  const onResume = (): void => note('the browser resumed the page');
  doc.addEventListener('visibilitychange', onVis); win.addEventListener('pagehide', onHide);
  doc.addEventListener('freeze', onFreeze); doc.addEventListener('resume', onResume);
  return {
    events,
    stop() {
      doc.removeEventListener('visibilitychange', onVis); win.removeEventListener('pagehide', onHide);
      doc.removeEventListener('freeze', onFreeze); doc.removeEventListener('resume', onResume);
    },
  };
}

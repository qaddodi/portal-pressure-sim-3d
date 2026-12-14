// The app's side of a timeline figure: the page put on a time-lapse slide at one of its two rests, with no day played (decks/hp/lapse-view.ts, the same seam the audit's capture uses,
// docs/snapshot.md). `start` is day 0 (the figure at the state the days begin from, the camera at the slide's own framing), `end` the days done (the figure at the slide's own state).
// Both are the app's resting states, so a notes figure of either is the same picture every time and never a frame of a run.
import { clock } from '../../../clock/frame.ts';
import { useUi } from '../../ui-store.ts';
import { setLapseView, showLapseView } from '../../../decks/hp/lapse-view.ts';
import type { Rest } from './timeline.ts';

/** The longest the slide's states may take to arrive, ms of real time (a slide whose states are not in shows no rest yet; host-slide.ts waits the same 30 s). */
const REST_WAIT_MS = 30000;

const waitReal = (ms: number): Promise<void> => new Promise((ok) => { clock.afterReal(ok, ms, 'notes-figure'); });

/** Puts the page on the slide at stop `at`, showing the time-lapse at `rest`. True once the slide shows it; false when the states did not arrive (the figure then prints none, never a wrong one).
 *  Asking for a rest sets it before the page moves, so a slide reached going forward never begins its days; `leaveRest` puts the app's own way back. */
export async function reachRest(at: number, rest: Rest, live: () => boolean, ms = REST_WAIT_MS): Promise<boolean> {
  setLapseView(rest);
  const { needsBackJump } = await import('../../debug/audit/capture-jump.ts');
  const store = useUi.getState, stops = store().stops.length;
  // (a jump forward meets the slide's case card, a jump back lands on the slide itself: the figure is the slide's, so the page arrives from the end of the talk, as takeOne does)
  if (store().pos.stop !== at && needsBackJump(store().pos.stop, at, stops)) store().go(stops - 1);
  if (store().pos.stop !== at) store().go(at);
  const t0 = clock.nowReal();
  while (live() && showLapseView(rest) !== rest) {
    if (clock.nowReal() - t0 > ms) return false;
    await waitReal(60);
  }
  return live() && showLapseView(rest) === rest && store().pos.stop === at;
}

/** The app's own way back: a slide reached going forward plays its days again. */
export const leaveRest = (): void => { setLapseView(null); };

// A later part of a split slide (decks/overlay.ts amendSplitPages: `ascites-2` stands on `ascites`) drops the slide's lapse, days and action, so the engine's step for it ran no time-lapse
// and has no trail. Its chart is the same chart as the part it stands on, so it reads that part's trail: Carvedilol 6, "When to reduce or stop carvedilol", printed "Working this out for
// the patient on screen" for good, and every capture of it waited out its cap and failed (his 12 Dec b057eeac and fd652199 runs, 12 s a picture).
import { partBaseOf } from '../../decks/overlay.ts';

interface Lapsed { trail?: unknown; start?: unknown; before?: unknown }

/** The state slide `i` shows, with the lapse it stands on when it is a later part whose own step has none. */
export function partState<T extends Lapsed>(deckId: string, ids: readonly string[], i: number, shown: readonly (T | undefined)[] | undefined): T | undefined {
  const mine = shown?.[i];
  if (!mine || mine.trail) return mine;
  const base = partBaseOf(deckId, ids[i] ?? '');
  const from = base ? shown?.[ids.indexOf(base)] : undefined;
  if (!from?.trail) return mine;
  return { ...mine, trail: from.trail, start: mine.start ?? from.start, before: mine.before ?? from.before };
}

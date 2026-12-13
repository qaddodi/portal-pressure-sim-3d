// Which moment of a time-lapse slide the page shows, when something other than a person's Next decides it (the audit's capture, docs/snapshot.md). No imports: a seam, like ui/deck/lapse-next.ts.
// In the app the view is null: a slide reached going forward plays its days, one reached by Back shows where they ended (decks/hp/link.ts). The capture asks for one of the two rests instead,
// so no day is ever run and nothing moves while it is taken: `start` is day 0 (the figure at the state the days begin from, the counter and the tiles at their first reading),
// `end` is the days done (the counter at its last word, the figure at the slide's own state). Both are the app's own resting states, set the same way every time.
export type LapseView = 'start' | 'end';
/** What the link shows after it was asked: the view it put on the page, or 'none' when the slide does not play days or its state is not in yet (asked again later). */
export type LapseShown = LapseView | 'none';

let view: LapseView | null = null;
let resync: ((want: LapseView) => LapseShown) | null = null;

/** The view the next position change shows; null (the app's own) when nothing asks. Set before the page moves to the slide, put back to null when the request ends. */
export const setLapseView = (v: LapseView | null): void => { view = v; };
export const lapseViewNow = (): LapseView | null => view;
/** The link of the open talk says how it shows a view on the slide that is already up (decks/hp/link.ts); it takes itself off when the talk is left. */
export function registerLapseShow(fn: (want: LapseView) => LapseShown): () => void {
  resync = fn;
  return () => { if (resync === fn) resync = null; };
}
/** Puts `want` on the slide that is up now (a no-op when it already shows it). */
export const showLapseView = (want: LapseView): LapseShown => resync?.(want) ?? 'none';

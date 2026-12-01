// A widget card's size is decided once and stands (unified cards plan step 3, owner 1 Dec 2026; his standing rule: a card lands at its final size and never changes size on screen).
// The slide cards' lock (cards/box-lock.ts, CardFrame) in the widget card's own frame: the card waits, unseen, until every picture in it has drawn (cards/card-want.ts openCharts, the
// same test a slide card waits on), then shows at that height, and from then on its height never falls (a reading that prints shorter, a chart that redraws a few px less). A new
// screen size is a new card box, judged afresh. Pure parts here, so node drives them (tests/widget-card-lock.test.ts); WidgetsUi.tsx WidgetCard wires them to the DOM.

export interface Lock { key: string; h: number }

/** The height the card stands at after measuring `h` px of content for `key` (its card and the screen): the first measure of a key is the lock, a later one never lowers it. A taller
 *  later one is let through (words are never clipped) and reported as `grew`, so it is found and fixed at its root. */
export function lockOf(was: Lock | null, key: string, h: number): { lock: Lock; grew: number } {
  if (!was || was.key !== key) return { lock: { key, h }, grew: 0 };
  return h > was.h ? { lock: { key, h }, grew: h - was.h } : { lock: was, grew: 0 };
}

/** The longest a card waits, unseen, for its pictures before it shows anyway (a picture that never draws must not keep the card away). Real time: the page's own work. */
export const LOCK_WAIT_MS = 1200;

/** Whether the card may show: every picture in it has drawn, or it has waited its longest. */
export const mayShow = (open: number, waitedOut: boolean): boolean => open === 0 || waitedOut;

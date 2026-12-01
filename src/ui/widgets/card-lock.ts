// A widget card's size is decided once and stands (unified cards plan step 3, owner 1 Dec 2026; his standing rule: a card lands at its final size and never changes size on screen).
// The slide cards' lock (cards/box-lock.ts, CardFrame) in the widget card's own frame: the card waits, unseen, until every picture in it has drawn (cards/card-want.ts openCharts, the
// same test a slide card waits on), then shows at that height, and from then on its height never changes on screen, either way: content that needs less leaves its foot as it is,
// content that needs more (words are never clipped) is shown on a fresh card at its new size, as a slide's outgrown data card is (CardFrame onOutgrown):
// the card fades out, takes the new height unseen, and fades in.
// A new screen size is a new card box, judged afresh. Pure parts here, so node drives them (tests/widget-card-lock.test.ts); WidgetsUi.tsx WidgetCard wires them to the DOM.

export interface Lock { key: string; h: number }

/** The height the card stands at after measuring `h` px of content for `key` (its card and the screen). The first measure of a key is the lock; a shorter one never moves it; a taller one
 *  is a fresh card (`fresh`: the card is swapped, unseen, to the new height, never grown in place), and `grew` reports it so it is found and fixed at its root. */
export function lockOf(was: Lock | null, key: string, h: number): { lock: Lock; fresh: boolean; grew: number } {
  if (!was || was.key !== key) return { lock: { key, h }, fresh: false, grew: 0 };
  return h > was.h ? { lock: { key, h }, fresh: true, grew: h - was.h } : { lock: was, fresh: false, grew: 0 };
}

/** How long each half of a fresh card's swap takes (out, then in), ms. */
export const SWAP_MS = 140;

/** The longest a card waits, unseen, for its pictures before it shows anyway (a picture that never draws must not keep the card away). Real time: the page's own work. */
export const LOCK_WAIT_MS = 1200;

/** Whether the card may show: every picture in it has drawn, or it has waited its longest. */
export const mayShow = (open: number, waitedOut: boolean): boolean => open === 0 || waitedOut;

// Each card's height, once known, held for this visit by its key (its card and the screen): a card that comes back (the gallery's group changed and back, a card pinned that was in the
// gallery) stands at that height from its first frame, so the cards under it hold their place while its pictures draw (card rec 8, 1 Dec: "a card that finishes late pushes the ones
// already shown"). A card met for the first time still has no height to hold until it has drawn; it waits unseen at the least height (layout/card-size.ts CARD_MIN_H).
const held = new Map<string, number>();
/** The height held for `key`, px (0: none yet). */
export const heldHeight = (key: string): number => held.get(key) ?? 0;
/** Holds `h` for `key`; a held height only rises (a card never stands shorter on its next visit than a card that once needed more). */
export const holdHeight = (key: string, h: number): void => { if (h > 0 && h > (held.get(key) ?? 0)) held.set(key, h); };

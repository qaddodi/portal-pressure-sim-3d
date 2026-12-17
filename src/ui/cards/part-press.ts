// The compare button pressed on one part of a cut slide (decks/overlay.ts amendSplitPages: `where-2` stands on `where`) stays pressed on its other parts: each part says its share of that
// button's words, so Next goes on with the same patient (his pick of 17 Dec, "Cut each button's words too"). The press is let go once the talk shows any other slide.
import { partBaseOf } from '../../decks/overlay.ts';
import { useUi } from '../ui-store.ts';

let held: { base: string; k: number } | null = null;
let watching = false;

const baseOf = (deckId: string, slideId: string): string => `${deckId}/${partBaseOf(deckId, slideId) ?? slideId}`;

/** The talk shows this slide now: a press held for another slide is let go. */
export function partShown(deckId: string, slideId: string | null): void {
  if (held && (slideId === null || baseOf(deckId, slideId) !== held.base)) held = null;
}

function watch(): void {
  if (watching) return;
  watching = true;
  useUi.subscribe((s, p) => {   // (lives for the page): one watcher, made at the first press
    if (s.pos === p.pos && s.deck === p.deck) return;
    const st = s.stops[s.pos.stop];
    partShown(s.deck?.id ?? '', s.deck && st?.kind === 'slide' ? st.slide.id : null);
  });
}

/** The button a part opens with: the one pressed on a part of the same slide, else the slide's own (`own`). */
export function partPress(deckId: string, slideId: string, own: number): number {
  return held && held.base === baseOf(deckId, slideId) ? held.k : own;
}

/** A press on a part: kept for the slide's parts (the slide's own button keeps nothing). */
export function notePartPress(deckId: string, slideId: string, k: number, own: number): void {
  watch();
  held = k === own ? null : { base: baseOf(deckId, slideId), k };
}

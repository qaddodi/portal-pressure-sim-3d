// The compare button pressed on one part of a cut slide (decks/overlay.ts amendSplitPages: `where-2` stands on `where`) stays pressed on its other parts: each part says its share of that
// button's words, so Next goes on with the same patient (his pick of 17 Dec, "Cut each button's words too"). A slide shown again from elsewhere starts with its own button, as before.
import { partBaseOf } from '../../decks/overlay.ts';

let held: { base: string; slide: string; k: number } | null = null;

const baseOf = (deckId: string, slideId: string): string => `${deckId}/${partBaseOf(deckId, slideId) ?? slideId}`;

/** The button a part opens with: the one pressed on another part of the same slide, else the slide's own (`own`). */
export function partPress(deckId: string, slideId: string, own: number): number {
  const base = baseOf(deckId, slideId);
  if (!held || held.base !== base || held.slide === slideId) { held = null; return own; }
  held = { ...held, slide: slideId };
  return held.k;
}

/** A press on a part: kept for the slide's other parts (the slide's own button keeps nothing). */
export function notePartPress(deckId: string, slideId: string, k: number, own: number): void {
  held = k === own ? null : { base: baseOf(deckId, slideId), slide: slideId, k };
}

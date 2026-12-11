// The "say this" line of each slide: one or two sentences the speaker can say aloud, printed first in the notes (handout.ts) and in the Presenter view.
// Kept apart from the decks so the boot never reads it: the notes page and the Presenter view load it when they open.
import { SAY_CORE } from './core.ts';
import { SAY_MORE } from './more.ts';
import { SAY_NW } from '../nw/say.ts';

export const SAY: Record<string, Record<string, string>> = { ...SAY_CORE, ...SAY_MORE, ...SAY_NW };

/** A slide's say line; a slide cut into cards (`<id>-2`) carries it on its first card only. */
export function sayOf(deck: string, slide: string): string {
  return SAY[deck]?.[slide] ?? '';
}

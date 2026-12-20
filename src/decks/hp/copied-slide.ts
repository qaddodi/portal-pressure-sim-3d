// A played slide's copied twin, looked up by deck and slide id. Its own data-only file so keep.ts (the data card) and deck-link.ts (the labels) both read it and neither imports the other.
import type { Slide } from '../schema.ts';
import type { CopiedSlide } from './types.ts';
import { copiedOf } from './copied-of.ts';

/** The copied slide a played slide came from (a copied talk keeps its words in `copiedOf`). */
export const copiedSlideOf = (deckId: string | undefined, slide: Slide): CopiedSlide | undefined => (deckId ? copiedOf(deckId)?.slides.find((x) => x.id === slide.id) : undefined);

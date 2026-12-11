// The paper a slide stands on, if its tool is a study (decks/study.ts): read from the slide's own copied tool, the one place its facts are written.
import type { Deck, Slide } from '../../decks/schema.ts';
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { studyOf, type Study } from '../../decks/study.ts';

export function studyOfSlide(deck: Deck, slide: Slide): Study | null {
  const i = deck.slides.findIndex((s) => s.id === slide.id);
  return i < 0 ? null : studyOf(copiedOf(deck.id)?.slides[i]?.tool);
}

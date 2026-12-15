// The learner's own wording for a slide, where the paper must say it differently from the screen (editorial review, 15 Dec 2026, recommendation 9: "Write dedicated learner-facing
// prose"). Prefer fixing the talk's own words, which the slide and the Presenter view share: an entry here is for a field the card cannot hold at the length the notes need, such as a
// card line that must stay short on screen but reads as a fragment on paper. Keyed by `<talk id>/<slide id>`; each field given replaces the talk's field before the textbook pass
// (textbook.ts textbookDeck), so the spelling and typography rules still apply. A number is never typed here: keep the talk's brace tokens and fact tokens as they are.
// tests/notes-learner.test.ts holds every key to a slide that exists and every entry to the tokens of the field it replaces.
import type { Slide } from '../schema.ts';

export type LearnerFields = Partial<Pick<Slide, 'title' | 'line' | 'notes' | 'caveat' | 'vignette' | 'question' | 'caseQ' | 'ask'>>;

export const LEARNER: Readonly<Record<string, LearnerFields>> = {};

/** The slide with its learner wording, if it has any. */
export function learnerSlide(deckId: string, s: Slide): Slide {
  const o = LEARNER[`${deckId}/${s.id}`];
  return o ? { ...s, ...o } : s;
}

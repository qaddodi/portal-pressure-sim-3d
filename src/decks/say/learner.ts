// The learner's own wording for a slide, where the paper must say it differently from the screen (editorial review, 15 Dec 2026, recommendation 9: "Write dedicated learner-facing
// prose"). Prefer fixing the talk's own words, which the slide and the Presenter view share: an entry here is for a field the card cannot hold at the length the notes need, such as a
// card line that must stay short on screen but reads as a fragment on paper. Keyed by `<talk id>/<slide id>`; each field given replaces the talk's field before the textbook pass
// (textbook.ts textbookDeck), so the spelling and typography rules still apply. A number is never typed here: keep the talk's brace tokens and fact tokens as they are.
// tests/notes-learner.test.ts holds every key to a slide that exists and every entry to the tokens of the field it replaces.
import { expandFactsIn } from '../../clinical/expand.ts';
import type { Slide } from '../schema.ts';
import { ASCITES } from './learner/ascites.ts';
import { BUDD_CHIARI } from './learner/budd-chiari.ts';
import { CIRCULATION } from './learner/circulation.ts';
import { SITES } from './learner/sites.ts';
import { VARICES } from './learner/varices.ts';

export type LearnerFields = Partial<Pick<Slide, 'title' | 'line' | 'notes' | 'caveat' | 'vignette' | 'question' | 'caseQ' | 'ask'>>;

/** Each talk's own words by slide id, one file a talk (learner/). */
const TALKS: Readonly<Record<string, Readonly<Record<string, LearnerFields>>>> = {
  ascites: ASCITES, 'budd-chiari': BUDD_CHIARI, circulation: CIRCULATION, sites: SITES, varices: VARICES,
};

export const LEARNER: Readonly<Record<string, LearnerFields>> =
  expandFactsIn(Object.fromEntries(Object.entries(TALKS).flatMap(([talk, slides]) => Object.entries(slides).map(([slide, words]) => [`${talk}/${slide}`, words]))));

/** Between two paragraphs of a learner's `notes`: the notes' text is one string, and the printed background sets each part as a paragraph (handout.ts blockHTML). */
export const PARA = '¶';
/** A slide written for the reader prints its case before its key line, so the reader meets the patient first (Mohammad's pick, 22 Dec 2026). */
export const patientFirst = (deckId: string, slideId: string): boolean => `${deckId}/${slideId}` in LEARNER;

/** The slide with its learner wording, if it has any. */
export function learnerSlide(deckId: string, s: Slide): Slide {
  const o = LEARNER[`${deckId}/${s.id}`];
  return o ? { ...s, ...o } : s;
}

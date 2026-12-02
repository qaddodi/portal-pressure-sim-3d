// A slide's title takes the card's whole text width, as the body's lines do (owner, 2 Dec 2026: "long titles: yes", after "wasted space in the teaching card title").
//
// This file used to hold the title planner: it tried every width the browser could wrap a title at and held the title (`max-width`) to the narrowest one whose breaks scored best. That
// bought tidier breaks with an empty strip beside the title (a 4-line title held to 66 % of the card), the very thing the owner kept reporting (27 Nov, 2 Dec). The root cause was a rule
// that judged breaks and traded the card's width for them. The rule is gone: nothing gives a title a width of its own (tests/title-measure.test.ts), the browser wraps it at the card's text
// width, and `text-wrap: pretty` keeps a lone word off the last line. What stays is the one break rule that costs no width: a two-word abbreviation never splits.

import { ABBREVIATIONS } from '../../decks/names.ts';

/** Every abbreviation the app prints that is two or more words ("Rt HF"). */
const ABBR_WITH_SPACE: readonly string[] = Object.keys(ABBREVIATIONS).filter((a) => a.includes(' '));

// An abbreviation of two words never breaks between them ("(Rt | HF)" stood on two lines, capture 3531bdfa 27.9):
// its space becomes a no-break space, which the title's own breaking does not see as a place to break.
export function tieAbbreviations(text: string): string {
  return ABBR_WITH_SPACE.reduce((t, a) => t.split(a).join(a.replace(/ /g, '\u00a0')), text);
}

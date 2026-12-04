// A slide's title takes the card's whole text width, as the body's lines do (owner, 2 Dec 2026: "long titles: yes", after "wasted space in the teaching card title").
//
// This file used to hold the title planner: it tried every width the browser could wrap a title at and held the title (`max-width`) to the narrowest one whose breaks scored best. That
// bought tidier breaks with an empty strip beside the title (a 4-line title held to 66 % of the card), the very thing the owner kept reporting (27 Nov, 2 Dec). The root cause was a rule
// that judged breaks and traded the card's width for them. The rule is gone: nothing gives a title a width of its own (tests/title-measure.test.ts), the browser wraps it at the card's text
// width. What stays are the two break rules that cost no width: a two-word abbreviation never splits, and a short last word is glued to the one before it (`text-wrap: pretty`
// alone does not promise that in every browser; 4 Dec review T-05).

import { ABBREVIATIONS } from '../../decks/names.ts';

/** Every abbreviation the app prints that is two or more words ("Rt HF"). */
const ABBR_WITH_SPACE: readonly string[] = Object.keys(ABBREVIATIONS).filter((a) => a.includes(' '));

// An abbreviation of two words never breaks between them ("(Rt | HF)" stood on two lines, capture 3531bdfa 27.9):
// its space becomes a no-break space, which the title's own breaking does not see as a place to break.
export function tieAbbreviations(text: string): string {
  return ABBR_WITH_SPACE.reduce((t, a) => t.split(a).join(a.replace(/ /g, '\u00a0')), text);
}

/** The longest last word that is glued to the word before it, characters (4 Dec review T-05: about ten). */
export const LONE_WORD_MAX = 10;

// A short last word never stands alone on a title's last line (4 Dec review T-05, decided under the owner's overnight rule; `text-wrap: pretty` does not promise it in every browser):
// the space before it becomes a no-break space, so the two words wrap as one. It costs no width. A title of one or two words, or whose last two words run past 24 characters, is left
// as it is, so nothing grows wider than a narrow card's line.
export function glueLastWord(text: string): string {
  const words = text.split(' ');
  if (words.length < 3) return text;
  const last = words[words.length - 1]!, before = words[words.length - 2]!;
  if (last.length > LONE_WORD_MAX || before.length + 1 + last.length > 24) return text;
  return `${words.slice(0, -1).join(' ')} ${last}`;
}

/** A title as the card prints it: its two-word abbreviations and its short last word each kept whole. */
export const titleText = (text: string): string => glueLastWord(tieAbbreviations(text));

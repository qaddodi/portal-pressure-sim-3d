// A slide's title takes the card's whole text width, as the body's lines do (owner, 2 Dec 2026: "long titles: yes", after "wasted space in the teaching card title").
//
// This file used to hold the title planner: it tried every width the browser could wrap a title at and held the title (`max-width`) to the narrowest one whose breaks scored best. That
// bought tidier breaks with an empty strip beside the title (a 4-line title held to 66 % of the card), the very thing the owner kept reporting (27 Nov, 2 Dec). The root cause was a rule
// that judged breaks and traded the card's width for them. The rule is gone: nothing gives a title a width of its own (tests/title-measure.test.ts), the browser wraps it at the card's text
// width. What stays are two break rules: a two-word abbreviation never splits, and, where the card's line is long enough for it to cost little (titleEms, GLUE_MIN_EMS),
// a short last word is glued to the one before it (`text-wrap: pretty` alone does not promise that in every browser; 4 Dec review T-05).
// On a Mac's narrow card the glue cost the first line 40 % of its width and it is not used (12 Dec).

import { ABBREVIATIONS } from '../../decks/names.ts';
import { typeFor, type Viewport } from '../layout/device.ts';
import { widthOf } from '../layout/plan.ts';
import { cardPad } from '../layout/card-rules.ts';

/** Every abbreviation the app prints that is two or more words ("Rt HF"). */
const ABBR_WITH_SPACE: readonly string[] = Object.keys(ABBREVIATIONS).filter((a) => a.includes(' '));

// An abbreviation of two words never breaks between them ("(Rt | HF)" stood on two lines, capture 3531bdfa 27.9):
// its space becomes a no-break space, which the title's own breaking does not see as a place to break.
export function tieAbbreviations(text: string): string {
  return ABBR_WITH_SPACE.reduce((t, a) => t.split(a).join(a.replace(/ /g, '\u00a0')), text);
}

/** The longest last word that is glued to the word before it, characters (4 Dec review T-05: about ten). */
export const LONE_WORD_MAX = 10;

/** The fewest characters a title's line holds on any card and screen: the card's text width over the title's size is about the same everywhere (the title's size follows the card),
 *  and the line held "decompensated cirrho", 20 characters, on a 5K Mac and on a 1440 x 800 screen (6 Dec, Lowering pressure 2). */
export const TITLE_LINE_MIN_CHARS = 20;
/** The longest run a title may hold unbroken (a glued pair, a tied abbreviation, one long word), characters: the line's least, less room for wide letters. */
export const UNBROKEN_MAX = 16;

// A short last word never stands alone on a title's last line (4 Dec review T-05, decided under the owner's overnight rule; `text-wrap: pretty` does not promise it in every browser):
// the space before it becomes a no-break space, so the two words wrap as one. It costs no width only while the pair fits a line: glued, "decompensated cirrhosis" (23 characters) was
// one run wider than the card's line, and its end was cut off at the card's edge on every screen (6 Dec). So the pair is glued only when it is at most UNBROKEN_MAX characters;
// a longer pair is left to wrap where the browser wraps it (a word that long does not stand alone as a short one does).
export function glueLastWord(text: string): string {
  const words = text.split(' ');
  if (words.length < 3) return text;
  const last = words[words.length - 1]!, before = words[words.length - 2]!;
  if (last.length > LONE_WORD_MAX || before.length + 1 + last.length > UNBROKEN_MAX) return text;
  return `${words.slice(0, -1).join(' ')} ${last}`;
}

/** How many em the title's line holds on this screen: the card's text width over the title's size. It is about 8.6 on every Mac and on an iPad on its side (the card is a narrow column under a large
 *  title) and 13 or more everywhere else (an iPhone upright or sideways, an upright iPad). */
export function titleEms(vp: Viewport): number {
  const size = typeFor(vp.w, vp.h).slideTitle;
  return size > 0 ? (widthOf(vp, false, 0) - 2 * cardPad(vp.w, vp.h).x - 2) / size : 0;
}

/** The fewest em a line must hold before a short last word is glued to the one before it (27 Nov, 2 Dec and 12 Dec 2026: "wasted space in the teaching card title", Where does ascites start?).
 *  The glue moves a pair to the next line whole, so it costs the first line whatever room the pair took. On a line of 8.6 em (a Mac's card) that cost "Where does / ascites start?" 57 % and 63 %
 *  of the line, a card with its right half empty, where a lone "start?" on the second line costs less. On a line of 15 em or more the pair is a small part of the line and the glue stays.
 *  Measured on all 555 titles: tests/title-glue-room.test.ts. */
export const GLUE_MIN_EMS = 12;
/** Whether a title's short last word is glued, on a screen whose title line holds `ems` em. */
export const glueFits = (ems: number): boolean => ems >= GLUE_MIN_EMS;

/** A title as the card prints it: its two-word abbreviations kept whole, and, where the line is long enough for it to cost little,
 *  its short last word kept whole too. With no `ems` the last word is glued. */
export const titleText = (text: string, ems?: number): string => {
  const tied = tieAbbreviations(text);
  return ems === undefined || glueFits(ems) ? glueLastWord(tied) : tied;
};

/** A title this many lines wide or less at its full size, on a narrow line, is set smaller to fit ONE line (Mohammad's pick B, 12 Dec 2026, "text smaller to fit one line in those situations"):
 *  a title of 1.05 to 1.3 lines took two lines with the second nearly empty. Over it the title stays at two lines at full size. */
export const NEAR_ONE_LINE = 1.3;
/** The least a title shrinks to, of its full size: 1.3 lines' width is 77 %, and the display face is drawn wider at a smaller size (its optical size), so the fit may need a little more. */
export const MIN_SHRINK = 0.7;
/** The size, px, a two-line title sets at to fit one line of `avail`, or null when it stays as it is.
 *  `widthAt(px)` is the title's unbroken width at a size (the card measures it in place; the tests read the face's advance widths).
 *  The title's width at its full size is over the line by at most NEAR_ONE_LINE, and the size found is neither under `floorPx`
 *  (the title's own second size, his floor over the body) nor under MIN_SHRINK of the full size.
 *  The width is measured again at the size found, because the face's letters are wider at a smaller size;
 *  a hair under the exact fit keeps a rounded measure from wrapping it again. */
export function oneLineSize(widthAt: (px: number) => number, avail: number, fullPx: number, floorPx: number): number | null {
  const natural = widthAt(fullPx);
  if (!(natural > avail && avail > 0 && fullPx > 0) || natural / avail > NEAR_ONE_LINE) return null;
  let px = fullPx;
  for (let n = 0; n < 4; n++) {
    px = Math.floor(px * (avail / widthAt(px)) * 0.99 * 10) / 10;
    if (px < floorPx || px < fullPx * MIN_SHRINK) return null;
    if (widthAt(px) <= avail) return px;
  }
  return null;
}

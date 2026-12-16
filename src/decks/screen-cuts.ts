// Which slides this screen cuts into more slides, and how (review 16 Dec, lane 23, root cause A; Mohammad's ruling of 16 Dec: text never shrinks, a slide whose cards do not fit at full type is
// split, decided per screen from a model). The table is made in node, never by hand (scripts/gen-screen-cuts.mjs -> screen-cuts.generated.ts): for each class of screen, the words card's height
// from the slide (scripts/text/words-model.ts), the data card's from a walk at that class's smallest screen, the pair laid out by the planner (ui/layout/plan.ts). A slide whose pair does not fit
// at full type is cut by sentences; where its data card alone is past its room, the words come first and the card stands on the part with the last words (`cardLast`, the coordinator's call of
// 16 Dec under his ruling). Every screen of a class is at least as large as the one it was decided at, so a cut that fits there fits on all of them.
// The class is decided once, when the first talk is read in (as the short phone's height is, short-phone.ts), so the menu, the slides and the notes agree for the session.
import { layoutClassOf, SHORT_H } from '../shared/layout/rules2d.ts';
import { SHORT_PHONE_H } from './short-phone.ts';
import { CUTS } from './screen-cuts.generated.ts';

/** The classes the table is made for, each decided at its smallest screen (screen-cuts.generated.ts names the size). A phone on its side has its own column and paging and is not in it. */
export type ScreenClass = 'phone-short' | 'phone' | 'tablet-tall' | 'wide-short' | 'wide';
/** A slide's cut on a class: its number of slides, and whether its data card stands on the last only. */
export interface ScreenCut { n: number; cardLast?: true }

/** The class of a screen `w` x `h` css px (null: a phone on its side). Pure. */
export function screenClassAt(w: number, h: number): ScreenClass | null {
  const c = layoutClassOf(w, h);
  if (c === 'phone') return h < SHORT_PHONE_H ? 'phone-short' : 'phone';
  if (c === 'tablet-tall') return 'tablet-tall';
  if (c === 'wide') return h <= SHORT_H ? 'wide-short' : 'wide';
  return null;
}
let decided: ScreenClass | null | undefined;
/** This screen's class, decided once (null in node, where the decks are read at the cuts every screen shares: the bakes, the tests). */
export function screenClass(): ScreenClass | null {
  if (decided === undefined) decided = typeof window !== 'undefined' && window.innerWidth > 0 ? screenClassAt(window.innerWidth, window.innerHeight) : null;
  return decided;
}
/** The cuts a class gets, by "deck/slide". Pure. */
export const screenCutsAt = (c: ScreenClass | null): Readonly<Record<string, ScreenCut>> => (c ? CUTS[c] ?? {} : {});

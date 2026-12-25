// Which slides this screen cuts into more slides, and how (review 16 Dec, lane 23, root cause A; Mohammad's ruling of 16 Dec: text never shrinks, a slide whose cards do not fit at full type is
// split, decided per screen from a model). The table is made in node, never by hand (scripts/gen-screen-cuts.mjs -> screen-cuts.generated.ts): for each class of screen, the words card's height
// from the slide (scripts/text/words-model.ts), the data card's from a walk at that class's smallest screen, the pair laid out by the planner (ui/layout/plan.ts). A slide whose pair does not fit
// at full type is cut by sentences; where its data card alone is past its room, the words come first and the card stands on the part with the last words (`cardLast`, the coordinator's call of
// 16 Dec under his ruling). Every screen of a class is at least as large as the one it was decided at, so a cut that fits there fits on all of them.
// The class is decided once, when the first talk is read in (as the short phone's height is, short-phone.ts), so the menu, the slides and the notes agree for the session.
import { layoutClassOf, SHORT_H } from '../shared/layout/card-rules.ts';
import { SHORT_PHONE_H } from './short-phone.ts';
import { wordsLarge } from '../shared/words-size.ts';
import { CUTS, LARGE_CUTS } from './screen-cuts.generated.ts';

/** The classes the table is made for, each decided at its smallest screen (screen-cuts.generated.ts names the size). A phone on its side has its own column and paging and is not in it. */
export type ScreenClass = 'phone-short' | 'phone' | 'tablet-tall' | 'wide-short' | 'wide';
/** A slide's cut on a class: its number of slides, whether its data card stands on the last only, and whether each part shows one of the card's own items (`each`: two trials
 *  read across become one trial a part, the card the single-trial slides use, where the pair cannot stand at full size: the coordinator's call of 17 Dec, a card of words alone is cut). */
export interface ScreenCut { n: number; cardLast?: true; cardFirst?: true; buttonsLast?: true; each?: true; plain?: true; tools?: readonly ToolPart[] }
/** The card of one part where the cut names each part's card (`tools`): one trial of a pair, or one trial cut at a row onto two slides where it cannot stand whole at full size
 *  ('who' its three labelled lines, 'result' the rest: the coordinator's call of 17 Dec, the figure gives room first, then the card is cut at a row). A 'result' part carries no sentence
 *  of the slide's own: the words go to the parts before it. */
export type ToolPart =
  | { kind: 'trial'; id: string; only?: 'who' | 'result'; bare?: true }
  // (the fluid card's two halves: the forces across the sinusoid wall, then the day's rows; the criteria card's rows from, to)
  | { kind: 'fluid'; only: 'forces' | 'day'; bare?: true }
  | { kind: 'criteria'; span: readonly [number, number]; bare?: true }
  // (a card that cannot be cut at a row, a scope or a stent: it stands whole on the last part, the part before it is words alone)
  | { kind: 'card'; bare?: true }
  // (the stent card's two pictures, the side view and the loss chart, one a part: the tool's own `show` cut to the part's)
  // (the forest card's trials, shared out a part each)
  | { kind: 'forest'; ids: readonly string[]; bare?: true }
  | { kind: 'stent'; show: readonly ('lumen' | 'loss')[]; bare?: true };
/** Whether a part carries no sentence of the slide's own (the rest of its card: a trial's result, or a part the slide has no sentence for). Pure. */
export const isBare = (p: ToolPart): boolean => (p.kind === 'trial' ? p.only === 'result' || !!p.bare : !!p.bare);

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
/** The cuts a class gets, by "deck/slide", at the words' size now (Large words stand taller, so they cut more slides). */
export const screenCutsAt = (c: ScreenClass | null, large = wordsLarge()): Readonly<Record<string, ScreenCut>> => (c ? (large ? LARGE_CUTS : CUTS)[c] ?? {} : {});
/** Whether this slide's words stay at the Normal size under Large: no cut of the larger ones fits its cards on this screen (`id` may be a part's). */
export function plainWords(deckId: string, id: string, c: ScreenClass | null = screenClass()): boolean {
  const cuts = screenCutsAt(c), x = cuts[`${deckId}/${id}`] ?? cuts[`${deckId}/${id.replace(/-[2-9]$/, '')}`];
  return !!x?.plain;
}
/** The slides of this screen whose card is cut into its own items, one a part (`each`), by "deck/slide". */
export const eachPagesAt = (c: ScreenClass | null): ReadonlySet<string> => new Set(Object.entries(screenCutsAt(c)).filter(([, x]) => x.each).map(([k]) => k));
/** The tool of part `i` of a slide whose card is cut into its items: a pair of trials, one trial a part (null: the slide's own tool, its card is not one that is cut). Pure. */
export function eachTool(tool: unknown, i: number): { kind: string; id: string } | null {
  const t = tool as { kind?: unknown; ids?: unknown } | null;
  if (t?.kind !== 'trialpair' || !Array.isArray(t.ids)) return null;
  const id = t.ids[Math.min(i, t.ids.length - 1)];
  return typeof id === 'string' ? { kind: 'trial', id } : null;
}
/** The card of each part, by "deck/slide", where this screen's cut names them (`tools`). */
export const toolPartsAt = (c: ScreenClass | null): ReadonlyMap<string, readonly ToolPart[]> =>
  new Map(Object.entries(screenCutsAt(c)).filter(([, x]) => x.tools?.length).map(([k, x]) => [k, x.tools!] as const));

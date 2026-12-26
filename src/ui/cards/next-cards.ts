// The cards of the slide a learner is about to reach, worked out while the current slide is read, so the card layer can build them out of sight (React's <Activity mode="hidden">)
// and a press of Next only shows them. Pure, so a test walks it over every stop of every talk.
// The card layer's own view (`viewOf`) is written here too, so the card this predicts and the card the layer then asks for are made by the same lines, and can never name different keys.
//
// What is built ahead: the teaching (words) card and the data card of a slide that has them.
// Not the outline and the quick check (they page and are cut into parts), not a case or a summary panel (centred cards in a different box and wrapper than the pair's,
// so what was built would be built again), and not a data card that a procedure holds back until it is done.
import type { Deck, Slide } from '../../decks/schema.ts';
import { apply, samePos, viewAt, lastSlideShot, type Pos, type Stop, type View } from '../deck/presenter-machine.ts';
import { keyCardStands, cardKeyAt } from '../../scene/labels/deck-link.ts';
import { copiedSlideOf } from '../../decks/hp/copied-of.ts';
import type { DataAt } from './keep.ts';
import { phoneView } from './phone-panel.ts';
import { gatedSlide } from './proc-gate.ts';
import { mergedTrialOf } from './trial-merge.ts';
import { cardKey, wordsCardKey } from './card-key.ts';
import type { Wanted } from './stack.ts';

/** Whether the data card at a stop is the procedure's graph, which stays off the screen until its procedure is done (proc-gate.ts). */
export function gatedAt(deckId: string, stops: Stop[], pos: Pos, here: DataAt | null): boolean {
  const s = stops[pos.stop], at = s?.kind === 'slide' ? s.slide : null;
  return !!here && here.from === pos.stop && gatedSlide(at, at ? copiedSlideOf(deckId, at) : null);
}

/** Whether the data card at a stop is folded into its words card: the slide's own trial on a wide screen (trial-merge.ts). */
export function foldedAt(deck: Deck, stops: Stop[], pos: Pos, here: DataAt | null, vp: { w: number; h: number } | undefined): boolean {
  const s = stops[pos.stop], at = s?.kind === 'slide' ? s.slide : null;
  return !!vp && !!here && here.from === pos.stop && !!mergedTrialOf(deck, at, vp);
}

/** A one-line question (no case to read, no choices): short enough to stand with the data card on a phone. */
const short = (slide: Slide | null | undefined) => !!slide?.question && !slide.vignette && !slide.interact;

/** The data card of a stop: at a short question over a card that only fills in, the card as the slide before left it (his "without sliding it out of the way", 26 Dec). */
export function dataOn(stops: Stop[], pos: Pos, dataAt: readonly (DataAt | null)[]): DataAt | null {
  const here = dataAt[pos.stop] ?? null, before = dataAt[pos.stop - 1], s = stops[pos.stop];
  if (!here || !before || here.key !== before.key || s?.kind !== 'slide' || !short(s.slide) || viewAt(stops, pos, lastSlideShot(stops)).words !== 'case') return here;
  return { ...here, from: before.from };
}

/** What a position shows: the view, with the data card the slide carries on put in and (`closed`) taken out again while its procedure is not over. The card layer's `view`. */
export function viewOf(stops: Stop[], pos: Pos, here: DataAt | null, sideways: boolean, closed: boolean): View | null {
  if (!stops.length) return null;
  const v = phoneView(viewAt(stops, pos, lastSlideShot(stops)), sideways, here?.kind);
  // (a phone on its side has one column, which the question fills: it stands alone there, as before)
  const waits = !sideways && v.words === 'case' && short(v.slide) && !!here && here.from < pos.stop;
  const w = !v.data && here && (v.words === 'teach' || waits) ? { ...v, data: here.kind } : v;
  return closed && w.data ? { ...w, data: null } : w;
}

/** The key a card is stood under: its base, or the base with the number of times a fresh card has replaced it (the layer's `rekeys`, CardFrame onOutgrown). */
export const keyUnder = (base: string, rekeys: Readonly<Record<string, number>>): string => (rekeys[base] ? `${base}~${rekeys[base]}` : base);

/** What the card layer needs to build the next slide's cards. */
export interface Ahead {
  /** the cards, by slot (null: none to build) */
  words: Wanted | null; data: Wanted | null;
  /** what each is drawn from while it waits (the layer's `Snap`, less the readings and the deck): the slide of the words, the slide whose instrument the data card shows, and the lens key's row */
  slide: Slide | null; dslide: Slide | null; dkey: string | null;
  /** the position the cards are for */
  pos: Pos;
}

export interface AheadIn {
  deck: Deck; stops: Stop[]; pos: Pos; dataAt: readonly (DataAt | null)[];
  sideways: boolean; pressed: string | null; rekeys: Readonly<Record<string, number>>;
  /** the screen: a wide one folds a trial's data card into its words card (trial-merge.ts) */
  vp?: { w: number; h: number };
  /** the cards are keyed for the words-on-top places (card-key.ts) */
  top?: boolean;
}

/** The cards Next would bring, or null when Next brings none that can be built ahead (the end of the talk, a beat of the same slide, a card kind left out above). */
export function aheadOf(a: AheadIn): Ahead | null {
  const { deck, stops, pos } = a;
  if (!stops.length) return null;
  const to = apply(stops, pos, 'next');
  if (samePos(to, pos)) return null;
  const here = dataOn(stops, to, a.dataAt);
  const gated = gatedAt(deck.id, stops, to, here);
  const view = viewOf(stops, to, here, a.sideways, gated || foldedAt(deck, stops, to, here, a.vp));
  if (!view) return null;
  const words = view.words === 'teach' && view.slide ? { key: keyUnder(wordsCardKey(deck.id, view.words, view.slide.id, a.top), a.rekeys), id: view.words } : null;
  const data = view.data ? { key: keyUnder(cardKey(deck.id, here?.key ?? 'ladder', a.top), a.rekeys), id: view.data } : null;
  if (!words && !data) return null;
  const carried = here && stops[here.from]?.kind === 'slide' ? (stops[here.from] as { slide: Slide }).slide : null;
  const keyHome = !gated && keyCardStands(stops, deck.id, here);
  return { words, data, slide: view.slide, dslide: carried ?? view.slide, dkey: cardKeyAt(stops, to.stop, a.pressed, keyHome), pos: to };
}

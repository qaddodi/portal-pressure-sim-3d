// The engine's own state at each slide of a deck, in node, by the host's `sequence` (no browser): for tests that judge a chart or a card on every slide of every deck.
// One chain a deck, kept for the next test and run again only for a later slide (chain-results.ts reads it from the baked chart file when that holds it).
import { changes } from '../src/decks/hp/numbers.ts';
import { chainResults, type Result } from './chain-results.ts';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';
import { copiedOf } from '../src/decks/hp/deck.ts';
import type { CopiedDeck, CopiedSlide } from '../src/decks/hp/types.ts';

export type { Result };
let all: Promise<CopiedDeck[]> | null = null;
/** Every talk's copied words, in the registered order. */
export const copiedDecks = (): Promise<CopiedDeck[]> => (all ??= (async () => {
  const out: CopiedDeck[] = [];
  for (const id of deckOrder()) { await loadBuiltin(id); const c = copiedOf(id); if (c) out.push(c); }
  return out;
})());
/** The engine's result at each slide of a deck up to slide `upto` (index i is slide i): read from the baked file when it holds the chain, run in node when not (chain-results.ts). */
export const resultsOf = (d: CopiedDeck, upto = d.slides.length - 1): Promise<Result[]> => chainResults(d.slides, upto);
/** stateOf[j]: the slide whose state slide j shows (the chart cards' own rule). */
export const stateOfSlides = (slides: readonly CopiedSlide[]): number[] => { let last = 0; return slides.map((s, j) => (j === 0 || changes(s as never) ? (last = j) : last)); };

// What the page can say about the deck a wait is on, for the picture's deadline (deadline.ts dependencyOf): how many of the deck's states the second engine has worked out, whether the
// build holds the deck's
// numbers, and which charts are still working out the patient on screen. Read only when a wait is charged, never in a frame.
import { talkId } from '../../state/deck.ts';
import { useStates } from '../../decks/hp/calc.ts';
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { bakedResultsById } from '../../ui/charts/baked/store.ts';
import { WAITING_ATTR } from '../../ui/charts/fit.ts';
import type { DepFacts } from './deadline.ts';

/** The charts under a card that still print "Working this out for the patient on screen": the card's name and the chart's own words. */
export function waitingCharts(root: ParentNode = document): string[] {
  return [...root.querySelectorAll<HTMLElement>(`.dk-card [${WAITING_ATTR}]`)].map((e) => {
    const card = e.closest('.dk-card')?.getAttribute('data-card') ?? 'card', own = (e.getAttribute('aria-label') ?? '').split('.')[0]?.trim() ?? '';
    return own ? `${card}: ${own}` : card;
  });
}

export function depFacts(): DepFacts | null {
  const deck = talkId();
  if (!deck) return null;
  const slides = copiedOf(deck)?.slides.length ?? 0, results = useStates.getState().results[deck] ?? [];
  return { deck, slides, statesIn: results.filter(Boolean).length, baked: !!bakedResultsById(deck), charts: waitingCharts() };
}

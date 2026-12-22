// A talk's numbers and charts for its printed notes, worked out once a page: the loading sheet's page 1 (figures/first-page.ts) and the notes themselves (handout.ts handoutPage) read the same ones.
import type { Deck } from '../../decks/schema.ts';
import { slideFps, type Fp } from '../talk/slide-states.ts';

/** Why the notes could not be made: the talk is gone, or its numbers did not come. The menu says which (library.ts), never "couldn't be found" for every failure (review 4 Dec E-09). */
export class NotesError extends Error {
  readonly why: 'no-talk' | 'numbers';
  constructor(why: 'no-talk' | 'numbers') { super(why === 'no-talk' ? 'no such talk' : 'the numbers did not come'); this.why = why; }
}

export interface Numbers { fps: Fp[]; charts?: Map<string, string[]>; lines?: ReadonlyMap<string, string> }
/** (a failure is not kept) */
const worked = new WeakMap<Deck, Promise<Numbers>>();
export function numbersOf(d: Deck): Promise<Numbers> {
  const have = worked.get(d);
  if (have) return have;
  const got = workOut(d);
  worked.set(d, got);
  got.catch(() => worked.delete(d));
  return got;
}
async function workOut(d: Deck): Promise<Numbers> {
  // (the numbers are the notes' own: a page whose readings could not be worked out printed "…" in their place under a foot that vouched for them, review 4 Dec E-10; it is not printed)
  const fps = await slideFps(d).catch((): null => null);
  if (!fps || d.slides.some((_, i) => !fps[i])) throw new NotesError('numbers');
  // (each slide's own chart, from its card's own build; a talk whose charts can't be drawn prints its words alone)
  const nc = await import('./notes-charts.ts').catch(() => null);
  const charts = nc ? await nc.deckCharts(d).catch(() => undefined) : undefined;
  // (a talk whose chart numbers are not in yet: not made with a chart gone and its words standing, "The graph follows…"; the notes say the numbers did not come)
  if (charts && nc?.chartsLacking(d.id)) throw new NotesError('numbers');
  return { fps, charts, lines: charts ? nc?.noFlowLines(d.id) : undefined };
}

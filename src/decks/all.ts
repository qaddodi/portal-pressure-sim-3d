// Every built-in talk by id: the 14 of A to G (src/decks/ag) and the 16 of R to W (src/decks/rw) join the 12 of H to P (src/decks/hp) in one registry, played by ONE path:
// a copied deck -> hp/deck.ts `toDeck` (words, the slide's camera by hp/cams.ts, its view and lens, tiles and tables, the case, the check) with its numbers from the
// second engine's 'sequence' (hp/calc.ts, streamed per slide) printed by hp/link.ts. The ag and rw folders keep their own derived tables (needs, hooks, parity rows); they no longer
// play anything of their own. The menu knows an id and a slide count; the deck's words are a chunk read when the talk opens.
import type { Deck } from './schema.ts';
import { AG_IDS } from './ag/raw.ts';
import { RW_IDS } from './rw/kit/index.ts';
import { NW_IDS } from './nw/raw.ts';
import { loadSource } from './source.ts';
import { toDeck } from './hp/deck.ts';
import { loadBakedDeck, trustBaked } from '../ui/charts/baked/store.ts';
import { slideCountOf } from './slide-count.ts';
import { splitExtra } from './overlay.ts';

/** How many slides a talk has: its own (counted from the deck by scripts/gen-slide-counts.mjs, never typed) and the parts it is cut into for this screen. */
const slidesOf = (id: string): number => slideCountOf(id) + splitExtra(id);

type Register = (d: { id: string; slides: number; load(): Promise<Deck> }) => void;

/** A talk's loader: its words and baked chart data in, then the one deck builder. */
const loadOne = (id: string) => async (): Promise<Deck> => {
  const c = (await Promise.all([loadSource(id), loadBakedDeck(id)]))[0];
  trustBaked(c);
  return toDeck(c as never);   // lint-ok unsafe-cast: a copied deck's JSON, typed by toDeck's own reads
};

export function registerAllDecks(register: Register): void {
  // (slide counts are read as asked: they follow this screen and the words' size)
  for (const id of [...AG_IDS, ...RW_IDS, ...NW_IDS]) register({ id, get slides() { return slidesOf(id); }, load: loadOne(id) });
}

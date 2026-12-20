import { readFileSync } from 'node:fs';
import { DECKS } from '../src/decks/rw/kit/all.ts';
import { RW_IDS } from '../src/decks/rw/kit/index.ts';
import { buildDeck, type RwDeck } from '../src/decks/rw/plan.ts';

export { RW_IDS, DECKS };
export const built = (id: string): RwDeck => buildDeck(DECKS[id]!);

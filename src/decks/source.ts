// The ONE way a built-in deck's data is read: its copy (the deck, character for character) with the 3D overlay laid on (decks/overlay.ts). Every consumer that wants a deck's slides as
// data (the presenter, the baked charts, the tests, the capture tools) calls `loadSource(id)`; the per-batch tables below are the copies' own lazy loaders and nothing else reads them.
import type { CopiedDeck } from './hp/types.ts';
import { AG_LOADERS, AG_IDS } from './ag/raw.ts';
import { HP_LOADERS } from './hp/raw.ts';
import { RW_LOADERS } from './rw/kit/index.ts';
import { NW_LOADERS } from './nw/raw.ts';
import { withOverlay } from './overlay.ts';

const RAW: Readonly<Record<string, () => Promise<unknown>>> = { ...AG_LOADERS, ...HP_LOADERS, ...RW_LOADERS, ...NW_LOADERS };

/** Every built-in deck id (the copies' own order: A to G, H to P, R to W, then the talks written in 3D, nw/raw.ts; the menu's order is the registry's). */
export const SOURCE_IDS: readonly string[] = [...AG_IDS, ...Object.keys(HP_LOADERS), ...Object.keys(RW_LOADERS), ...Object.keys(NW_LOADERS)];
export const isSource = (id: string): boolean => id in RAW;

/** A built-in deck as the 3D app holds it: the copy with the overlay on, and its slides cut where they do not fit (decks/overlay.ts).
 *  `cut` false: the deck's own slides, for a test against what the original recorded. Read it, never change it (a copy is made when anything is laid over it). */
export async function loadSource(id: string, cut = true): Promise<CopiedDeck> {
  const raw = RAW[id];
  if (!raw) throw new Error(`"${id}" is not a built-in deck`);
  return withOverlay((await raw()) as CopiedDeck, cut);
}

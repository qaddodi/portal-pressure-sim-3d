// The talks written in the 3D app itself (11 Dec 2026 onward): no source deck stands behind them, so they are not copies. Each is one file in this folder, a CopiedDeck in the same
// shape as the copied talks, read through source.ts `loadSource` (the overlay laid on) and played by the one path (hp/deck.ts `toDeck`), so every rule and test that holds a copied
// talk holds these too. One lazy loader each, so the app opens without carrying them.
//
// To add a talk here: write src/decks/nw/<id>.ts (export a CopiedDeck through expandFactsIn), add its id and loader below, its menu row to UI.decks and its id to a topic of UI.topics
// (src/ui/strings.generated.ts), its heading in SECTIONS (src/ui/menu/library.ts), its say lines to src/decks/nw/say.ts, then run node scripts/gen-slide-counts.mjs.
import type { CopiedDeck } from '../hp/types.ts';

export const NW_LOADERS: Readonly<Record<string, () => Promise<CopiedDeck>>> = {
  'first-tap': () => import('./first-tap.ts').then((m) => m.FIRST_TAP),
  'history': () => import('./history.ts').then((m) => m.HISTORY),
  'bleed-72h': () => import('./bleed-72h.ts').then((m) => m.BLEED_72H),
  'spleen': () => import('./spleen.ts').then((m) => m.SPLEEN),
};

export const NW_IDS: readonly string[] = Object.keys(NW_LOADERS);
/** Whether a talk was written in the 3D app (no source deck to compare it with). */
export const isNwDeck = (id: string): boolean => NW_IDS.includes(id);

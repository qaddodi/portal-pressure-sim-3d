// Slides whose words are about the collagen in the lobule show it stained (14 Dec 2026, notes critic round 4: "Where does the fibrosis collect?"
// and "a year of weight loss thins the septa" both showed a plain lobule with no collagen). The trichrome stain is the lobule's own layer for the septa
// (the Lobule talk's "on trichrome" slides); a slide that turns it on shows the septa the patient's fibrosis makes, and none where the fibrosis slider reads None.
// Added to the slides when the deck loads (overlay.ts AMEND), never typed into a copied 2D deck.
import type { CopiedDeck } from './hp/types.ts';

/** The slides, by deck and id, that show the lobule under the trichrome stain. */
const STAINED: Readonly<Record<string, readonly string[]>> = { stiffness: ['fibrosis-lobule'], masld: ['regress-lobule'] };

/** The deck with the stain turned on for its slides in STAINED (a copy; a slide that already names layers keeps them and gains the stain). */
export function amendStain(c: CopiedDeck): CopiedDeck {
  const ids = STAINED[c.id];
  if (!ids) return c;
  const known = new Set(c.slides.map((s) => s.id));
  for (const id of ids) if (!known.has(id)) throw new Error(`the stain is asked for "${c.id}/${id}", and the deck has no such slide`);
  return { ...c, slides: c.slides.map((s) => {
    if (!ids.includes(s.id)) return s;
    const had = Array.isArray(s.layers) ? (s.layers as unknown[]).filter((x): x is string => typeof x === 'string') : [];
    return had.includes('trichrome') ? s : { ...s, layers: [...had, 'trichrome'] };
  }) };
}

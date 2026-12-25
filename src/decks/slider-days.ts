// A slider whose readings build over days is read after those days (14 Dec 2026, notes critic round 5: Budd–Chiari 1 printed "Ascites 5.0 L" at every thrombus value, "None" included).
// The state at a slider value is the slide's own state with the parameter changed and settled at the bedside, which leaves what builds over days (the ascites) where the slide's own days put it.
// A slide in SETTLED lives that many days at each value before it is read: 60 days take the ascites from 4.6 L to none at "None" (30 leave 0.4 L since the slower take-back, engine pin fe743f54).
// Added to the slide's slider when the deck loads (overlay.ts AMEND), never typed into a copied deck.
import type { CopiedDeck } from './hp/types.ts';

/** The days a slider's value is lived before it is read, by deck and slide id. */
const SETTLED: Readonly<Record<string, Readonly<Record<string, number>>>> = { 'budd-chiari': { bcs: 60 } };

/** The deck with the days put on the sliders of SETTLED (a copy). A slide the deck does not have is an error, so a re-copy cannot leave an addition pointing at nothing. */
export function amendSliderDays(c: CopiedDeck): CopiedDeck {
  const days = SETTLED[c.id];
  if (!days) return c;
  const known = new Set(c.slides.map((s) => s.id));
  for (const id of Object.keys(days)) if (!known.has(id)) throw new Error(`slider days are asked for "${c.id}/${id}", and the deck has no such slide`);
  return { ...c, slides: c.slides.map((s) => (days[s.id] != null && s.whatIf && typeof s.whatIf === 'object' ? { ...s, whatIf: { ...(s.whatIf as object), days: days[s.id] } } : s)) } as CopiedDeck;
}

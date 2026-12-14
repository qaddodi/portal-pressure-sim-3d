// A compare button whose label names a treatment the patient cannot have prints a label in the notes that says so (14 Dec 2026, notes critic round 8: "TIPS Fig 15 panel a is labelled TIPS, but no
// stent is drawn"). On the app the button says "TIPS" and its own words say a TIPS cannot be placed when no hepatic vein can be used; under a printed figure the label alone reads as a TIPS in place.
// The label is for the notes' figure only (figures/states.ts), the button keeps its own. Added to the slide's compare row when the deck loads (overlay.ts AMEND), never typed into a copied 2D deck.
import type { CopiedDeck } from './hp/types.ts';

/** The notes' label of a button, by deck, slide id and the button's own label. */
const NOTE_LABELS: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>> = {
  'budd-chiari': { shunt: { TIPS: 'TIPS: no hepatic vein' } },
  'tips-complete': { dips: { TIPS: 'TIPS: no hepatic vein' } },
};

/** The deck with the notes' labels put on the buttons of NOTE_LABELS (a copy). A slide or button the deck does not have is an error, so a re-copy cannot leave an addition pointing at nothing. */
export function amendNoteLabels(c: CopiedDeck): CopiedDeck {
  const want = NOTE_LABELS[c.id];
  if (!want) return c;
  for (const [id, labels] of Object.entries(want)) {
    const row = (c.slides.find((s) => s.id === id)?.compare ?? []) as { label?: unknown }[];
    for (const l of Object.keys(labels)) if (!row.some((o) => o.label === l)) throw new Error(`a notes label is asked for "${c.id}/${id}" button "${l}", and the slide has none`);
  }
  return { ...c, slides: c.slides.map((s) => {
    const labels = want[s.id];
    if (!labels || !Array.isArray(s.compare)) return s;
    return { ...s, compare: (s.compare as { label?: string }[]).map((o) => (o.label && labels[o.label] ? { ...o, note: labels[o.label] } : o)) };
  }) } as CopiedDeck;
}

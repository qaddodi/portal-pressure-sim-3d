# Approved: the response rule on a ruler

Owner's pick, 21 Dec 2026 ("let's implement ... 53"), from design-kit mocks 53 (Mac) and 67 (iPhone) in `/mnt/project-files/design-kit-mocks-21dec/mocks/`; then, same day, "build from mocks everywhere it makes sense": every slide whose words state the response rule.

Traits:
- Under the slide's words, above the response buttons: the HVPG before and now (the series colour, rolling), the fall in whole percent, and a scale of the fall in percent with the cut-off where the two sides meet and this patient's fall marked on it (a 2 px ink line, labelled with the fall). Plain words and ink tints: no chip, no dot, no pill.
- The scale marks stand 10% apart and it runs to 30% (to 40% for the 20% cut after a bleed). The mark and its label glide with a transform when a response button or compare button changes the fall; the slots are built once.
- `kind: choice` (PREDESCI "how was the beta-blocker chosen"): the sides are the drugs the cut-off picks between, Carvedilol under it and Propranolol from it; the words keep the rule's sentence.
- `kind: fall` (Carvedilol 4, Varices 4, Treatment carvedilol and propranolol, Ten years year 2, Next bleed 12): the sides are the fall's two bands, "Under 10%" and "10% or more" (20% after a bleed). The HVPG of 12 mmHg or less, the rule's other half, stays in the words; the ruler does not draw it.
- The numbers the ruler shows are left out of the slide's words (and of the None and Strong buttons' lines); the line keeps the rule and the teaching.
- A slide cut into parts shows the ruler on the last part, with the buttons (`LAST` in `src/decks/overlay.ts`); the card waits for its slide's state as any card that prints a reading (`wordsAt` in `CardLayer.tsx`), and the baseline reading is declared to the link (`at()` in `hp/link.ts`).
- Not on Treatment 2 and 3 (propranolol, carvedilol at a starting dose): their words are about mechanism, not the rule.

Code: `src/ui/cards/responder-ruler.ts` (model), `ResponderRuler.tsx`, `.pz-rl*` in `src/ui/deck-ui.css`; slide field `ruler` in the deck data. Test: `tests/responder-ruler.test.ts`.

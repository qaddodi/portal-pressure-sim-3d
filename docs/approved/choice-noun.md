# Approved: a noun above every row of choices on a slide card

Owner's pick, 11 Dec 2026 ("A. Centred above the row", then "1. All 69 rows, drafted words"), from the mock `/mnt/project-files/look-fixes-outside-11dec/b3-response-noun.png` (options A, B, C) and the draft list `b3-nouns-per-row.md` beside it. Origin: an outside review of 11 Dec ("None / Usual / Strong lacks a noun").

Traits (his pick, A):
- Two words at most in the caption role (`--t-cap`, 500, the quiet third ink), centred over the row as the row is centred, 8 px above it. Plain words: no box, no tag, no underline.
- The noun and its row are one group (`.pz-abg` in `src/ui/deck-ui.css`); the card's column gap stays between groups. The row keeps its own fit and zoom rules (`.pz-ab`, `ab-short.ts`); the three `--abz` rules also name the row inside the group.
- The card is one line taller (about 20 px). Cards are measured in the page and fitted as before; nothing else on the card moves.
- Every row of choices of every talk has one (69 rows in 40 talks): the words are in `src/decks/overlay/choice-nouns.ts`, keyed "deck/slide" and laid onto each slide as `compareNoun` by `overlay/controls.ts` (the card reads it from the slide's compare, `compare.noun`). The response rows say "Beta-blocker response". A noun is never one of its own buttons. `tests/choice-nouns.test.ts` fails a row without a noun, a noun without a row, a malformed noun, and a card that does not render the noun in front of its row (Mac and iPhone 18 Pro Max sizes).

Rejected (11 Dec 2026): B (noun flush left over a left-aligned row), C (one word on the row's left: only a one-word noun fits at 340 px).
Not built: nouns for the Strain button, the scale pill (off) or the quick check's options (`InteractControls`): not compare rows.

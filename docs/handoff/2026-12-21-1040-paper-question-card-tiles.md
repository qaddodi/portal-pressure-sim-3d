# paper-question-card-tiles

Logged: 21 Dec 2026 10:40 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his pick of mocks 21 and 58 (21 Dec): the paper question card squeezed the question into the left half and set the four answers as plain lines, with the same four letters again, tiny, on the scale beside it.
**Fix:** answers that are numbers on the paper's scale (Garcia-Tsao, in HVPG and History) are tiles in one row, number large. Narrow card: a thin wire from each tile to its dot on the scale. Wide card: the scale above the tiles, a letter on each tick. Every paper with a picture now sets its question across the card on a wide screen, larger. Pure rules in `src/ui/cards/study-scale.ts`; sheet `docs/approved/study-card.md`.
**To test:** `node --test tests/study-card.test.ts`; open HVPG slide 7 (Mac and iPhone), tap an answer, then History slide 3 and 5.

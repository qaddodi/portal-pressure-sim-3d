# budd chiari notes slider lives 60 days

Logged: 25 Dec 2026 4:06 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** in the printed notes of Budd-Chiari 1, the figures along the thrombus slider read 0.4 L of ascites at None, a quarter and a half, where they read none before 24 Dec. Root cause: each figure lives 30 days at its value before it is read, and the slower take-back of ascites (engine pull request 138, his pick of 23 Dec) no longer clears the abdomen in 30.
**Fix:** 60 days at each value (`src/decks/slider-days.ts`; his "Agree", 25 Dec 3:56 AM Eastern): 0.02 L at those three values, pressures within 0.1 mmHg of the 30-day ones. `tests/slider-days-engine.test.ts` is out of `tests/quarantine.json`. The live slide never lived the days and is unchanged; no other slider is in the table.
**To test:** `node --test tests/slider-days-engine.test.ts tests/notes-slider-stops.test.ts`. The talk's page plan (`node scripts/notes-golden.mjs budd-chiari`) does not move. Not done: a print of the notes in a browser; the figure near three quarters takes about 3 s longer to work out.

# study mean on an hvpg question card

Logged: 23 Dec 2026 9:54 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `tests/words-read-model.test.ts` read "20.4 mmHg" on the reworded HVPG question card as a number typed for the slide's patient. It is the mean from the study the card asks about.
**Fix:** listed in `tests/words-numbers-allowed.json` as a trial figure. Nothing on screen changes.
**To test:** `node --test tests/words-read-model.test.ts`.

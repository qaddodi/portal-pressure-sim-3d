# words-model-card-rerecorded

Logged: 19 Dec 2026 8:19 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the words-model page sample held iPhone tips-complete/diameter at 349 px, recorded before the 19 Dec neutral titles; the previous push dropped that card.
**Fix:** re-recorded just that card with the headless probe (`card-drift-probe.mjs iphone tips-complete`, 68 s, layout only, no GPU) and `words-model-fixture.mjs`: the page now reads 324 px and the model 323.3, so the model was right and only the sample was old. The card is back (160 cards).
**To test:** `node --test tests/words-model.test.ts`

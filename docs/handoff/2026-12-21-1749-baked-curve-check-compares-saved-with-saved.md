# baked curve check compares saved with saved

Logged: 21 Dec 2026 5:49 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `tests/charts-baked.test.ts` failed on the stiffness talk's "relation" slide. The numbers agreed. The live run carried an empty `rate` slot (no bleed, `src/shared/scope-record.ts`) that the saved JSON file drops, and the test compared the lists of slots.
Also, d1a14ad7f turned `tests/walks-have-count.test.ts` red: `tests/decks-model-asks.test.ts` still had its entry in the list of tests that do not count what they walk.
**Fix:** the live run goes through JSON before it is compared, as the saved file did. `decks-model-asks` now counts the slides it walks, and its entry is gone. Nothing in the app changed.
**To test:** `node --test tests/charts-baked.test.ts tests/decks-model-asks.test.ts tests/walks-have-count.test.ts`.

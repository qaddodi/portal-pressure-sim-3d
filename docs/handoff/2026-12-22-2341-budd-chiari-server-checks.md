# budd chiari server checks

Logged: 22 Dec 2026 11:41 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server gate failed three checks on the Budd–Chiari notes (262c5b14): a sentence in the "is shown by" form (`deck-voice`), a pinned quantity that the
last wording change had removed (`clinical-facts`), and a file keyed by "talk/slide" (`deck-overlay`). The short push check does not run these three.
**Fix:** the sentence on improvement after treatment is reworded with the same facts. The inventory is written again: one entry left it, "only about 5 mmHg", whose sentence
is no longer in the notes. Each talk's reader wording is keyed by slide id in its own file, and `learner.ts` joins it to its talk. The page plan did not move.
**To test:** `node --test tests/deck-voice.test.ts tests/clinical-facts.test.ts tests/deck-overlay.test.ts tests/notes-learner.test.ts`.

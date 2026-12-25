# core talks textbook voice

Logged: 23 Dec 2026 10:07 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the printed lecture notes of the four core talks (The portal circulation, Sites and causes, Collaterals and varices, Ascites) were speaker notes passed through word-swap rules, and read badly.
**Fix:** each has its own learner file (`src/decks/say/learner/<talk>.ts`) in the physiology-textbook voice he approved on Budd–Chiari. Learner words may now hold `{fact:key}`, so a dose is still typed once.
Slides and Presenter view keep their words. The seven added sentences that had no source now have a published one or were cut. The US terlipressin label (his card "Add all seven") is in the new Ascites words.
`textbook.ts` now drops "The figure shows" from each paragraph when notes print without figures, not only from the first.
**To test:** open one of the four talks, Print notes, and read any two sections; or `node --test tests/notes-learner.test.ts tests/notes-words.test.ts`.
**Could still be wrong:** they print more pages (circulation 8, was 7; sites 12, was 10; varices 12, was 11; ascites 22, was 20) and all are over their blank-paper limit on real pages, a check already set aside to 4 Jan.
In Varices, section 10's source line prints after section 13's figure.

# trial-question-card-one-card

Logged: 21 Dec 2026 11:02 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a trial question slide (PREDESCI "In CSPH, did a beta-blocker prevent decompensation?", also the transfusion and covered TIPS ones) had a words card with a large empty middle and its numbers in a second card (his picks of mocks 45 and 65, 21 Dec).
**Fix:** on every screen a question card whose words were all said on the part before it now says the trial's approved lesson in that space (`trial-lesson.ts`, TeachingCard). On a wide screen at least 820 px tall the data card folds into the words card: paper, each arm at full size over its bar with "16 of 100", what was counted, the result, the line about the patient, the lesson, then the choice (`trial-merge.ts`, `TrialMerged.tsx`; `foldedAt` in next-cards.ts takes the data card out of the view, the card layer and the cards built ahead agree). Shorter or narrower screens keep two cards. Not done: the black selected compare button of the mock.
**To test:** Mac, talk Landmark trials, slide 5 (PREDESCI) then the transfusion and covered TIPS question slides: one card on a tall Mac, lesson text in the middle on a phone and a short laptop. `node --test tests/study-card.test.ts`.

# budd-chiari cards legend voice

Logged: 23 Dec 2026 11:05 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** seven of the talk's 11 cards read out numbers their charts already show, left their own question open, or spoke for the guideline. Card 5 said anticoagulation lowers the portal pressure "to 23.6 mmHg", where it already was.
**Fix:** his card, "Budd–Chiari only": the seven lines he reviewed (https://claude.ai/artifact/SUrRwQ6FZM8WRt8ojDAyC4), written as the legend under a textbook figure: at most two sentences, the answer first, then the cause.
The spoken line on the anticoagulation slide and the summary's speaker note no longer say the pressure falls. No other talk takes this voice until he has seen it in the app. The printed notes have their own words and their pages do not move.
`tests/notes-learner.test.ts` asked for the same readings in the printed line as on the card; the printed line may now also give a reading that is on the slide's data card.
**To test:** open Budd–Chiari syndrome, step by step, and step through it; or `node --test tests/deck-voice.test.ts tests/words-match-model.test.ts`.

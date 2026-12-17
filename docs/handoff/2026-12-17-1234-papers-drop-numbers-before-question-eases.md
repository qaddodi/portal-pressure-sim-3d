# papers-drop-numbers-before-question-eases

Logged: 17 Dec 2026 12:34 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on a 440 x 736 iPhone the question of the History papers Rössle, Early TIPS and Ginès 1987 was eased down to about 15 px: the card pinned at its answered height (question, four answers, the verdict, three large numbers) was past its room.
**Fix:** a fourth tighten step (`data-tight="bare"`, CaseCard.tsx and app-11-deck-visuals.css) takes the numbers off the reveal before the question is ever eased. They are the same finding the data card says at the next stop, so nothing is lost. The question stays at full size. Root cause: the numbers block was never a step, so the only way left to fit was the words.
**To test:** History 6, 8 and 9 on a 440 x 736 phone: pick an answer; the verdict shows, the question stays large. `node --test tests/no-card-pages.test.ts`.

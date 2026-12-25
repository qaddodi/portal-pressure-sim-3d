# question card answers

Logged: 25 Dec 2026 12:30 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the 24 Dec review of the question cards: 80% of answers were A or B; about twenty reasons in Landmark trials said only "More than that"; no card asked for a guess before the model measured.
He picked "All three, four-choice guess" (25 Dec).
**Fix:** written answers reordered in the deck files (now A 17, B 14, C 16, D 4 over the old 51 cards; number cards keep ascending order). Bare reasons rewritten from the papers' abstracts.
Four guess-first cards: the portal clot (replaces a question that said the HVPG was normal before anyone had seen it) and three cases in "Where is the block" (`src/decks/overlay/questions.ts`, moved out of overlay.ts for the line limit).
**To test:** open Prehepatic slide 4 and Where is the block, then Landmark trials; answer wrongly and read the reason. `node --test tests/deck-interact.test.ts` holds each guess to the model's reading.
Printed notes: "Where is the block" re-measured (same 11 pages, same holes).

# slides carry the 27 corrections

Logged: 23 Dec 2026 1:57 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the printed notes were corrected in f4eb0ce7, and about 20 of the same doubtful sentences still stood on the slide cards, in the Presenter notes and in the spoken lines. He asked for those too ("1. yes correct").
**Fix:** the wrong clause is corrected in 22 slides of 17 talks (`src/decks/`), in `src/decks/say/more.ts`, and in the Dual blood supply summary. The card voice is not touched.
The algorithm on Treating the cause, "With CSPH resolved, can carvedilol be stopped?", lit "Carvedilol may be stopped" for a man who never decompensated. The slide now says so to the chart (`never` in `stopcarv.generated.js`), and the path ends at "CSPH has resolved".
`tests/hp-talk-words.test.ts` held the 8 Dec wording for red wale marks and was red since f4eb0ce7; it now holds "give both choices".
Ten years, Day 0: the MELD from his labs (bilirubin 0.8, INR 1.1, creatinine 0.9) is 7.4975, rounded to 7; the slide was right and is not changed.
**What it moves:** chart numbers of the changed decks go stale until the Bake workflow has run. The printed page plans do not move, so no page records are in this push. Printed words that did change: one question each in Treating the cause and Gastric varices (two answers there), and the summary line of Dual blood supply.
**To test:** `node --test tests/charts-path.test.ts tests/hp-talk-words.test.ts tests/review-28nov.test.ts`; open Treating the cause, Pregnancy, Dual blood supply and Choose the treatment.

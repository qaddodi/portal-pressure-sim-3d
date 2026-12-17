# chart-words-own-line-round3

Logged: 17 Dec 2026 11:40 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** On the printed Treatment chart the red "10" sat on the green dashed 12 line, then (first fix) in a gap too small for it with the red 10 line on its feet. Prehepatic "Anticoagulation" and Ten years "6 mmHg" were still within 1.5 px of a line or dot.
**Fix:** `words-off-strokes.ts` (the pass after apartWords): a long line that ends inside a word still strikes it (the word could slide off the plot's left edge to escape); a thick dashed line's pen width counts; the numeric let-off in curve cards is only for right-aligned axis numbers; a word never hops another colour's threshold line, and travels past 1.3 lines only to hop its own (a red "10" goes below its red line). Guard: one more case in `tests/charts-words-apart.test.ts`; `OPEN` in `notes-chart-labels.test.ts` is now empty and every drawing is judged for guide lines and dots.
**To test:** `node --test tests/charts-words-apart.test.ts tests/notes-chart-labels.test.ts`; print Lecture notes for Treatment, Prehepatic and Ten years and look at the red "10" in the relation chart.

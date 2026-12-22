# two-inflows-buffer-numbers-follow-the-chart

Logged: 22 Dec 2026 12:02 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the Two inflows notes (relation slide) said the fall without the buffer was "20 points against 55" and that a normal liver with the vein closed would keep "71% and 38%". The chart ends at 83% and 45% (falls of 17 and 55), and a healthy liver run the same way keeps 76% and 40%. Mohammad approved the new wording ("yes", 22 Dec).
**Fix:** the note now reads "a fully closed vein leaves this patient 45% of normal liver flow instead of 83%: a fall of 55 points instead of 17" and "a healthy liver with the vein closed would keep 76% with the buffer and 40% without it in the model". Root cause: typed numbers with no reading unit were unjudged. `tests/curve-points.test.ts` now reads the two chart ends from the baked chart. The printed pages: the first wording gave a 14th blank patch on sheet 7 (limit 13), so "in the model" lengthens the last line; the real-page record is re-measured (13 patches, largest 3,365 mm2, as before). Ruling recorded in `docs/decisions.md`.
**To test:** `node --test tests/curve-points.test.ts tests/notes-real-blank.test.ts`. Not run: the full gate, `tests/notes-journal-letter.test.ts`.

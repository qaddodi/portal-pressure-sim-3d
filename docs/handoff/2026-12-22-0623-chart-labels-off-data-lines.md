# chart-labels-off-data-lines

Logged: 22 Dec 2026 6:23 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** in the printed notes' charts a curve ran through "clot" (prehepatic), "HVPG 14" and "56%" (next-bleed), and "Terlipressin" (treatment) had a leader that stopped beside it. `tests/notes-chart-labels.test.ts` and `tests/notes-chart-names.test.ts` were red; the push gate runs neither.
**Fix:** in the one label pass every printed chart goes through (`words-off-strokes.ts`): a data line's whole stroke is kept clear (it was judged by its middle, with 1 px taken off the word); a step never carries a word over a data line or up against a number ("4" beside "4.6 mm" read "44.6 mm"); a word with no near place may go straight up or down, 3 lines. Plane charts (`plane/lead-end.ts`): a leader ends on the word as drawn, not on the layout's wider estimate (kept out of `model.ts`, which the chart bake reads).
Of 1,738 chart drawings, words moved in 45 (mostly 1 to 2 px) and leaders in 2; printed pages of prehepatic, next-bleed and treatment keep their layout.
**Still open (not new):** circuit's flow chart has "Cirrhosis + meal" far from its dot, its leader passing behind "Healthy".
**To test:** Lecture notes of "Lowering portal pressure", figure "PPG against portal flow": "Terlipressin" has its line. Or `node --test tests/notes-chart-labels.test.ts tests/notes-chart-names.test.ts`.

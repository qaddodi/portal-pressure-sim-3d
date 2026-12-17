# chart-words-room-round-markers

Logged: 17 Dec 2026 11:40 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the first pass (`chart-words-off-lines`) only moved a word a line ran through. Next bleed's "57%" still sat on the dashed 2.5 line, words touched dots, rings and arrowheads, and "10" in Treatment hid under a line that ended at it (the pass treated "a line that ends at its word" as a leader even when the line ended inside the word's air).
**Fix:** `words-off-strokes.ts` now judges every word with 2 px of air against every rule, guide, data line, dot, ring (12 px or less) and arrowhead (small filled triangle); a leader only counts as the word's own when it ends inside the word's ink. 220 drawings of 1622 move a word by 1 to 9 px (base drawings of 63 charts too). The test judges every drawing with the same air (`labelFaults(svg, 1.5)`, `wordOnMarker`). Two stay open in `OPEN`: Prehepatic's stacked bars ("Anticoagulation" over its bar's dot, no room above) and Ten years' TIPS step ("6 mmHg").
**To test:** `node --test tests/charts-words-apart.test.ts tests/notes-chart-labels.test.ts`. Pictures: /mnt/project-files/chart-words-off-lines-17dec/ (zoomed before/after of "57%", "Diuretics", "This case", "10").

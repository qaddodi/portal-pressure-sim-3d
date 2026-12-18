# gastric varices summary table print

Logged: 17 Dec 2026 10:46 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Gastric varices notes p13 (final review item 3): the summary table's heads overprinted each other, "REFERENCE" and "cyanoacrylate" overprinted "None", the rows wrapped a word a line and the last row was cut off at the foot.
**Fix:** root cause in `tableCols` (notes-table.ts): the six columns were planned at their whole heads in one line (x1.25), which left the row-name column 23 of 186 mm; the notes under a name then wrapped to a needle, the rows stood taller than a sheet, `wideStep` found no room for the table across the page, and it fell into one column at its planned widths. Now the row names keep their room first, the heads wrap between words (CSS `thead th.tr`), and the columns shrink toward their longest word only when the whole table would pass the measure. A table that already fit is planned exactly as before.
**Result (real pages, headless, software GL):** p13 is one clean table across the page, row names on one line, heads legible, last row whole. All 40 summary tables of the 43 talks laid with no figures: none is squeezed into a column against its plan. Side effect: Check-what-you-remember answer 2 now runs over the p12/p13 foot (the table took the room it had).
**Guard:** two cases in `tests/notes-table.test.ts` (the row-name room on every talk's table, and a Gastric-varices-shaped table); both fail on the old code.
**To test:** `npm run notes-pages -- --talks gastric-varices --pages 13 --device letter`; `node --test tests/notes-table.test.ts`.

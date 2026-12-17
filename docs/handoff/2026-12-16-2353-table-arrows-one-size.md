# Table arrows are one size (notes)

Logged: 16 Dec 2026 11:53 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it). Status: pushed, not yet seen

**Problem:** "the arrows are not all the same size" (his saved Sites notes, Table 1). Measured in his PDF and in the app's own writer: cells 13.3 pt tall, the legend's three 7.8 pt; in a table with numbered columns (TIPS complete Table 2) those cells' arrows were set at 0.8 of the others.
**Fix:** one `ARROW_PT` (notes-arrows.ts, = PT.arrow) sizes every summary-table arrow: cells, numbered cells and the legend (notes-table.ts CSS; the 0.8 and 1.1 em rules are gone). The legend's "a red" arrow prints in the cells' red (`ar-red`, 11:5x PM follow-up). The lab tables' flag arrows keep their row's scale. The "good" arrows stay outlined (colour-blind pair), now the same size. Not a font or Safari fault: the arrows are SVG paths, not text. TIPS complete's table now falls on the summary page (the legend line is taller), questions fill page 14.
**To test:** `node --test tests/notes-table.test.ts`; `node scripts/notes-pdf-proof.mjs sites --figures <dir>/` then `pdftoppm -f 10 -l 10`. Before/after: /mnt/project-files/table-arrows/.

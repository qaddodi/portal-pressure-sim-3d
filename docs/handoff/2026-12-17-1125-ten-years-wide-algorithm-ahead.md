# ten-years-wide-algorithm-ahead

Logged: 17 Dec 2026 11:25 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Ten years' printed notes had a 131 mm blank under the words on p12 (right column), an 80 mm blank beside the HVPG figure on p4, and blank feet near the end. Cause: `OVERLEAF` 0.1 to 0.03 (ef679014f) let a wide algorithm (Fig. 25, stages of cirrhosis) head the next sheet, but `ahead()` let only review questions run ahead of a waiting wide picture, so the next block's heading and words could not fill the foot.
**Fix:** `ahead()` (notes-pages.ts) lets any words run ahead of a waiting wide algorithm or table, as they do past a waiting group picture; the wide picture still heads the next sheet in its order. Real render, letter, voids of 20 mm or more per column (not the last page): Ten years 473 to 373 mm (p4 and p12 holes gone, same 16 pages); ascites 482 to 400, carvedilol 432 to 420, next-bleed 251 and encephalopathy 67 unchanged. Still open in Ten years: p9 right column 86 mm (block 16's heading does not run ahead of Fig. 20), p15 feet 35 and 41 mm (review questions are whole units), p7, p6, p14 columns 23 to 35 mm.
**To test:** `node --test --test-name-pattern="wide algorithm with no room" tests/notes-wrap.test.ts`; `npm run notes-pages -- --talks ten-years --pages 4,12 --device letter`: p4 and p12 full. Pushed, not yet seen.

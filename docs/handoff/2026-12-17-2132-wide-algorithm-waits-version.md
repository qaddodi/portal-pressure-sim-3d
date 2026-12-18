# wide-algorithm-waits-version

Logged: 18 Dec 2026. The commit that adds this file is the push.
Status: pushed, not yet seen

**Problem:** under a page-wide algorithm or table the two columns can end three lines or more apart, and the sheet is not offered the other layout: the algorithm heading the next sheet while the next block's heading and words fill the columns (Ten years p14 and p15 summary table).
**Fix:** a new sheet version `wideWaits` (Try, notes-knobs.ts; the last two entries of `TRIES`): when the balanced columns above a wide unit end HOLE_MM or more apart and the unit after it can run ahead (words, or a heading with its figure waiting: `headAhead`), the wide unit and its Sources line wait in `floated`. The sheet's judge keeps it only where it scores better. Real pages, blank mm (20 mm voids per column, last page left out): Ten years 282 to 211, every other talk the same to the mm: Hvpg 142, Variceal bleed 121, Ascites 283, Carvedilol 249, Next-bleed 188, Tips-complete 269, Where-resistance 117, Circulation 67, Encephalopathy 0; no page count moved.
**Not fixed:** Ten years p12 (right column 62 mm) and Tips-complete p10 (78 mm): the next block's heading stack (50 mm) plus two lines does not fit the 52 mm left, and a heading may not end a column alone (coordinator, 18 Dec).
**To test:** `npm run notes-pages -- --talks ten-years --pages 14,15 --device letter`.

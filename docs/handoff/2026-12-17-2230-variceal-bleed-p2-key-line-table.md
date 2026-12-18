# variceal-bleed-p2-key-line-table

Logged: 17 Dec 2026 10:30 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Variceal bleed p2, right column: "3 Minutes after the rupture" stood at the foot with 3 lines of its key line, 44 mm blank under it, the rest of the key line, Table 2 and the words after it overleaf.
**Cause:** the heading top is kick, title, key line and a lab table. At a column foot `leadBreak` cut the key line mid-sentence and glued the tail to the table behind it as one unit; that unit (2 lines + table) did not fit the foot, so it went overleaf whole. And a lab table in a sheet's last column could not wait for the next sheet (`tableWaits` only floated it when a next column existed), so the words after it could not fill the foot.
**Fix:** a new sheet version, `Try.tableOverleaf` (with `tableWaits`): when only a lab table follows the key line, the WHOLE key line (3 lines or more) stands at the foot, and the table waits overleaf from the last column so the block's words fill the foot. No heading rule changes (the heading still has its key line under it, and a heading never ends a column without words). Used only where the sheet judge scores it better.
**Measured** (real render at 673d9ca0e, `npm run notes-pages`; fast re-lay on the cached figures, blank runs >= 15 mm, last page left out): Variceal bleed 216 to 208 mm and p2 right is full; hvpg, ascites, ten-years, next-bleed, tips-complete, encephalopathy, varices, where-resistance, circulation, landmark-trials, prehepatic, stiffness, carvedilol, hyperdynamic, meso-rex, sites, gastric-varices identical to before. (Tried first: the whole key line for any top: Tips-complete 319 to 300 but Ten years 312 to 452 and Varices 180 to 196, so it is limited to the lab-table case.)
**Left:** on the merged tip (with the other threads' notes pushes) Variceal bleed lays on 13 sheets, not 14; Variceal bleed p1 R 27 mm and the last page are not touched.
**To test:** `npm run notes-pages -- --talks variceal-bleed --pages 2,3 --device letter`; page 2's right column ends with the Whole-blood paragraph, Table 2 heads page 3.

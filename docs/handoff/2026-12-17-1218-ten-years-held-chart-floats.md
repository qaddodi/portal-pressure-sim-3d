# ten-years-held-chart-floats

Logged: 17 Dec 2026 12:18 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Ten years p9 kept 86 mm blank in the right column under block 15's words: block 15's chart did not fit the foot, so it waited at column level, and nothing of another block may run ahead of a held chart in a region's last column, so block 16's heading and words could not fill the foot.
**Fix:** when the next unit is a block's heading (words follow it) and a chart of the block above is held at the last column, the held chart floats to the next sheet (the sheet-level float) and the heading and words run ahead of it, as past any waiting picture (notes-pages.ts, after `flow(u, true)`). Real render, letter, voids of 20 mm or more per column (not the last page): Ten years 336 to 282 mm (p9 86 mm gone, p15 feet 35/41 to 21/30, p12 62 mm opened above Fig. 25, p14 L45); hvpg, tips-complete, variceal-bleed, circulation, sites, where-resistance, ascites, carvedilol, next-bleed, encephalopathy unchanged to the mm. The node model does not reproduce p9 (the chart goes by another path there), so no new test case; the proof is the real renders.
**To test:** `npm run notes-pages -- --talks ten-years --pages 9,10,15 --device letter`: p9 full. Open in Ten years: p12 right column 62 mm above Fig. 25 (columns end 57 mm apart), p14 left 45 mm, p6 left 47 mm. Pushed, not yet seen.

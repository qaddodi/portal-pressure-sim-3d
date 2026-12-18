# notes-lay-twice-keep-better

Logged: 18 Dec 2026. The commit that adds this file is the push.
Status: pushed, not yet seen

**Problem:** the sheet judge picks each sheet's best version alone, so a small rule change moves blank down a whole talk. The two-line body rule (ecd12d6d2) left Variceal bleed at 210 mm blank (166 before) on real pages.
**Fix:** `paginateHeld` (notes-pages.ts) lays the talk again with the old three-line body minimum when the two-line rule decided a break (`LayRule.fired`), and keeps the layout with fewer sheets, then the lower sum of kept sheet scores. A copy of the notes is taken before laying (laying moves the pieces). Real pages, blank mm (20 mm voids per column, last page left out), before then now: Variceal bleed 210 to 121, Ten years 277 to 282 (same 16 pages), Ascites 283, Next-bleed 188, Tips-complete 269, Where-resistance 117, Circulation 67, Encephalopathy 0, Hvpg 219 on 13 pages (unchanged).
**Hvpg:** its rise (142 mm and 12 pages at f7f91c4c7, 219 and 13 pages from 8e74ec7c3, the lobule cut-to-shape commit, which changes the figure's size) is not the rule: laid the old way it is the same. Follow-up: a version of the judge's tie-break (a margin of 0.002 gave 142 mm on 12 pages there but worsened Variceal bleed).
**To test:** `npm run notes-pages -- --talks variceal-bleed,hvpg,ten-years --pages all --device letter`.

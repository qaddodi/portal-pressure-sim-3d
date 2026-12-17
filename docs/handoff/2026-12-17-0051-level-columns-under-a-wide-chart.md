# Columns under a page-wide algorithm set level, the algorithm grown (notes, kind C)

Logged: 17 Dec 2026 12:51 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it). Status: pushed, not yet seen

**Problem:** Variceal bleed p7: under the acute-bleeding flowchart (Fig 8), block 13 filled the left column, and the right column stood 79 mm blank.
**Fix:** at a sheet's end, a region under a page-wide algorithm whose columns differ by more than a hole is balanced, and the algorithm grows into the room that frees (`levelUnderWide`, following his ruling that figures take the blank). Where it cannot grow, the region is laid as it was. An algorithm is never grown past 1.3 times its natural width, however many passes grow it. In the real render of the 11 core talks, only Variceal bleed p7 changed: the columns are level, the flowchart is larger, and the gap is now 29 mm at the foot.
**To test:** Print notes, Variceal bleed p7.

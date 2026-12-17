# Every chart family that sizes itself from its own height can be drawn taller on paper (notes, kind C)

Logged: 17 Dec 2026 1:58 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a chart that ends its column over a blank was drawn taller only in the gut-to-heart profile family. The time courses, the menus, the procedure graph and the tracings ignored the height the page asked (next-bleed p6 Fig 10, p7 Fig 13 wall stress: 64 and 49 mm blank in the right column).
**Fix:** `paperAsk` (charts/scene.ts) gives a family the page's asked height where it is taller than its own, on paper only. curve, course, menu, evgraph and trace read it where they set their height. notes-charts withTall already asks every single-picture chart for the taller drawings, so the page can now set them. Real render of the 11 core talks: only next-bleed p6 and p7 change (right-column blank 64 to 53 mm and 49 to 31 mm). Ruling line: docs/decisions.md "Figures take the blank".
**To test:** Print notes, Preventing the next variceal bleed, pages 6 and 7: Fig 10 and the wall-stress chart stand taller and their words keep their size.

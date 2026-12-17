# chart-fills-blank-beside-plate

Logged: 17 Dec 2026 7:45 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his ruling "figures should take up blank space when there isn't enough text": Circulation p2 ended its right column 40 mm short under Fig 4 (a chart beside the plate's words), next-bleed p6/p7 and HVPG p8/p10 likewise. The layout's chart-taller step (`growTall`) only looks at columns, and the final fill pass never set a chart taller, so a chart in the words beside a plate, or one that room freed after layout, stayed short; the stretch cap (1.0 of width) also stopped a wide-short chart early.
**Fix:** `fillSheets` now runs `growTallPics`: each chart that carries taller drawings (`data-tall`), in a column or in a plate's words, is set to the tallest drawing that keeps its column, the plate's height and the sheet's foot where they were (a first try that moved the foot made Ascites 18 overflow; the foot check stops it). The layout's swapped-in drawing keeps its `data-tall` list. Stretch cap 1.0 -> 1.2 of width, two more steps (`STRETCH`). Not fixed (no figure beside or under them to grow, needs words or sections moved, other threads): Circulation 3 and 4, HVPG 2, next-bleed 2/5.
**To test:** `node --test tests/notes-tall-charts.test.ts`; `npm run notes-pages -- --talks circulation,next-bleed --pages 2,6,7 --device letter --out <dir>` (before/after pictures: /mnt/project-files/notes-grow-17dec/). Real render of 8 core talks: no new words-near, name or figure faults; holes 210 -> 207.

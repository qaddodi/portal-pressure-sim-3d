# smooth-vessel-joins

Logged: 21 Dec 2026 5:24 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** vessel drawings had lumps and corners at joins, gaps in the outline (superior vena cava beside the heart, middle hepatic vein), angular bends, station dots off their vessel, and unlined free ends in the Circuit.
**Why:** (1) an arm's axis inside a weld was three straight pieces. (2) A closed collateral, shunt, epigastric or bridging vein still held back its neighbour's outline and width.
(3) Too few rings at the map's bends. (4) The dots stood 0.2 in front of the vessels. (5) A dome past the free end was drawn with no line.
**Fix (his pick, 21 Dec: "Vessel repairs only"; organs unchanged):**
- `skin/fine-axis.ts`: one smooth curve for the mesh, the outline and the shade.
- `setTiesDrawn` / `syncTies`: a neighbour counts only as far as it is drawn.
- 48 rings a scene unit on the map (was 24), dots level with the vessels, `capInk` round the free ends.
- With finer rings the Circuit welds 18 skins and not 16: the hepatic confluence, the left renal vein and the iliac cut no longer need merging with a neighbour.
**To test:** Circuit and Anatomy, healthy and decompensated cirrhosis: portal fork, splenic confluence, hepatic veins, superior vena cava; turn the figure.
**Still open (there before too):** a small outline gap at the right hepatic vein's station, and a thin unlined edge at the foot of the cava, in the Circuit with collaterals open. Seen only in the software renderer.

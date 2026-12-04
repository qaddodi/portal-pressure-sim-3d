# Approved: the TIPS pressure graph (P1, owner 1 Dec 2026)

**Reference:** `/mnt/project-files/mocks/2026-12-01-ir-tips-card/round-2/P1-black.png` and `P1-light.png` (sheet `graph-black.png`, cell P1). The graph is the Pressure profile's own ladder (`src/ui/charts/profile/`), drawn with that chart's looks (`prof.*`, `plot.*`).

## Traits
- Three zones on the ladder's tints, named over the plot: **PORTAL** (the portal vein), **STENT**, **HEPATIC**; the stent's zone is exactly the stent's width in the picture above.
- Bare gridlines (every 12), the axis, the unit **mmHg** turned up the left edge. No tick numbers, no title, no dashed guides.
- The pressure line in the pressure ramp's colours with the ladder's soft fill under it.
- Two brackets in the ladder's way (ticks up at the ends, the bar broken round "name value"): **Across stent** over the stent, **PSG** across the veins and the stent, in its rating's colour, its label "PSG 9.0, post-TIPS target <12" (UI review I-03, 4 Dec 2026: Q11 and F-17 supersede the 1 Dec "PPG"; the same name, rating and target words as the pressure chart's PSG bracket; the label stays inside the figure at every width). No readings on the line: the numbers under the stent already give them.
- The chart is 190 px (196 on a wide card): the three settings below it got 46 px shorter, so the card keeps its size.
- Velocity lens is unchanged except its plot runs to the foot of the taller box: top 18 px under the chart top as before, 168 px tall (174 wide). Pinned by `tests/tips-figure-clear.test.ts`.

## Rejected
- P2 (readings on the line, no tints), P3 (red hatched block at the drop) and keeping today's graph. Round 1 G1 to G4 (owner: "none").

## Velocity lens: V1 (owner, 1 Dec 2026, 12:27 PM)
"V1" (mocks round-3, `/mnt/project-files/mocks/2026-12-01-ir-tips-card/round-3/`). The velocity lens is the pressure ladder's twin: same zones on their tints, bare gridlines (every third of the axis), "cm/s" up the left edge, the line and soft fill in the stent's own velocity colours (`stentColourAt('velocity')`, the colours of the strip above), a ring at each gate, the usual range as a soft green band over the stent, and two brackets: green "Usual 90 to 190", then "Peak 158 cm/s". The old title "Peak velocity, cm/s", the tick numbers and the "usual 90–190" word (which could run into the trace) are gone. Zones and axis are drawn once at the chart's strength under both lenses. Rejected: V2 (readings on the line, no tints).

**4 Dec 2026 (colour roles round 3, C-07):** the stent's bracket and its name are ink (`--text`), no longer the accent: the stent is not a value you set on this chart.

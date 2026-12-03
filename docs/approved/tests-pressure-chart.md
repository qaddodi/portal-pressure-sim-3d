# Tests > Pressure chart (approved by Mohammad, 3 Dec 2026: D, then the vessel band R2a with outline O1)

Reference pictures: `tests-pressure-chart-mac.png` and `tests-pressure-chart-iphone-440.png` beside this sheet, column **O1** (round 9 of the mocks in
`/mnt/project-files/reviews/2026-12-03-tests-pressure-chart/`, drawn by `tools/mocks9.ts` from the app's own chart code). He asked (1 PM) for the Tests chart to be
"similar to the card on the slides".

## His words
- Round 1 (1:21 PM): "the HVPG and PPG fits within the figure now, not under it"; "i hate the bar, no need for the red bar here".
- Round 2 (1:30 PM): "I like D" (the slide card's chart with the HVPG and PPG brackets inside the plot, at its foot); "the thing is too tall, anything we can add on top? like a schematic of the organs/veins".
- Round 6 (2:02 PM): "make it simpler one way graph but looks good".
- Round 7 (2:25 PM): "R is good but needs to be better". Round 8 (2:33 PM): "make R2 look better and maybe capillaries on the left side too".
- Round 9 (2:35 PM): "can you make sure they have outlines?" Picked (2:37 PM): "O1 let's build it".

## Traits
- **The chart is the slide card's Gut to Heart chart** (`src/ui/charts/profile/`, its sheet `gut-to-heart.md`): eight stations with whole numbers, PRE / INTRA / POST zones, the
  "sinusoidal" bracket under the names, the healthy line dashed, no "mmHg" axis numbers.
- **HVPG and PPG are brackets inside the plot, at its foot** (D), placed by the 2D layout's own `placeBrackets`. No readings strip under the chart, no legend.
- **No red hatched block** on this chart.
- One line of note above: "Pressure from gut to heart. The steepest drop marks the site of highest resistance."
- **A vessel band on top**, in the same panel: the zone tints run unbroken from the band down through the chart, and the zone names (PRE, INTRA, POST) stand at the band's top.
- The band is **one vessel, one way, gut to right atrium**, each part over its own station's column: gut capillaries (five fine vessels fading in from nothing on the left and
  gathering into the vein, a fan), the portal vein wide, the sinusoids as **five lanes in a smooth spindle** that leave and rejoin the vein along one curve each, the hepatic vein
  and IVC widening, and the right atrium a round chamber the cava swells into.
- The vessel wears **the chart line's pressure colours** along its length (pink where the pressure is high, blue where it is low), with a lit upper side and a shaded lower side.
- **Outline O1**: one soft light line round the whole vessel, the lanes and the capillaries, one outline for the branching shape (no seams where branches join).
- The pane's height is unchanged: the band takes its room from the chart.

## Rejected
- Round 1: A (slide chart under a readings strip), B (readings as a ruled header), C (sums line under the chart): HVPG and PPG must be inside the figure; no red bar.
- Round 2: G (dotted ties to the brackets), E (gauges); F dropped (brackets at the plot top crossed the PV number).
- Round 3: H, I, J tube and organ schematics ("not good enough").
- Round 4: K, L, M real anatomy ("i hate it").
- Round 5: N, O, P the Circuit view's map ("make it simpler").
- Round 6: Q one plain vessel, S flow chevrons. Round 7: R1 three lanes, R3 lanes narrowing with scar. Round 8: R2b capillaries as a small tree.
- Round 9: O2 outline in a lighter tint of the vessel's colour; O3 (ink with a light rim) withdrawn: a light rim outside the ink is a glow.

## Replaced
- The Tests chart before this (the 2D copy: legend, LIVER band, brackets with pills, the three readings under it): `ProfilePane.tsx` at f50326469. Its model
  (`src/ui/tests/profile/model.ts`) still draws the pane where the box is too short for the slide chart (a paired pane), and its words feed the screen reader label.

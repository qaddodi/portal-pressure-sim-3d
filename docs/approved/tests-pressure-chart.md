# Tests > Pressure chart (approved by Mohammad, 3 Dec 2026: D, then the subway band with the brackets under it, round 12 V1)

Reference pictures: `tests-pressure-chart-mac.png` and `tests-pressure-chart-iphone-440.png` beside this sheet, column **V1** (round 12 of the mocks in
`/mnt/project-files/reviews/2026-12-03-tests-pressure-chart/`, drawn by `tools/mocks12.ts` from the app's own chart code; V1 is round 11's B2 and round 10's S1). He asked (1 PM) for the Tests chart to be
"similar to the card on the slides".

## His words
- Round 1 (1:21 PM): "the HVPG and PPG fits within the figure now, not under it"; "i hate the bar, no need for the red bar here".
- Round 2 (1:30 PM): "I like D" (the slide card's chart with the HVPG and PPG brackets inside the plot, at its foot); "the thing is too tall, anything we can add on top? like a schematic of the organs/veins".
- Round 6 (2:02 PM): "make it simpler one way graph but looks good".
- Round 7 (2:25 PM): "R is good but needs to be better". Round 8 (2:33 PM): "make R2 look better and maybe capillaries on the left side too".
- Round 9 (2:35 PM): "can you make sure they have outlines?" Picked (2:37 PM): "O1 let's build it" (built eaf36059).
- Round 10 (3:25 PM, on his iPhone): "I don't think it looks good. The schematic on top. Maybe make it more subway like and somehow better".
- Round 11 (3:44 PM): "Maybe let's put the HVPG and PPG under the subway on top of the graph? Also EUS PPG"; "For EUS PPG I'm ok with PV-HV for this graph no need for branches".
- Round 12 (4:04 PM): "B2 is good but you wanna mock few variations first". Picked (4:13 PM): "V1".
- Clinical ruling Q11 (5:52 PM, review 2026-12-03-twelve-prong RULINGS.md): A. "The line shows only after a stent, labelled as the post-TIPS target (<12, Baveno VII 1.23). Never called a cut-off elsewhere."
- 8:44 PM, on Portal day slide 4 (PPG 13.1 amber beside HVPG 11.2 red): "Why is PPG yello not red? It's pretty high"; picked "1": the PPG bracket turns red when the HVPG shows CSPH (10 or more), so both brackets agree.
- 4 Dec, 7:00 AM, on the NCPH talk's slide 10 (HVPG 3.4, EUS-PPG 15.0 red, PPG 15.7 amber): "We talked about this. PPG should be red here cuz it's high". The PPG is red from 10 on its own number, wherever it is rated (engine PPG_CUTS red 10).
  Everywhere (4 Dec, holistic rule): the patient menu's PPG chip reads the same rule (`spanRate`, umenu-logic.ts chipsOf), red beside an HVPG chip in CSPH, amber past 6 otherwise, never red on its own (Q11).

- **4 Dec 2026, 9:46 AM:** "can you mock placing the circuit figure below the graph/x axis?"; 9:52 AM: "below the x axis and the brackets with HVPG PPG etc go between the figure and the x axis"; 9:57 AM picked "1" (the strip under the Gut to RA names).
  Reference pictures of the built order: `tests-pressure-chart-below-mac.png` and `tests-pressure-chart-below-iphone-440.png` (mocks in `/mnt/project-files/reviews/2026-12-04-circuit-below/`).

- **4 Dec 2026, 10:14 AM**, on the PSG bracket reading "PSG 10.6, post-TIPS target <12": "remove this post tips target shit... this remains as ONLY gradients". Every bracket shows its gradient only: "PSG 10.6", as "EUS-PPG 10.2". `spanTail` (layout.generated.js) is empty for every bracket; the IR monitor's PSG result word is "PSG". The PSG is still green under 12 and red from 12 (Q11); the target is said in prose (captions, What happened, trials note, IR target row), never on a bracket.

## CURRENT ORDER (4 Dec 2026, supersedes the "strip under the band" and "subway band on top" traits below)
Down the one panel: zone names (PRE, INTRA, POST) at the top; the plot; the HVPG / EUS-PPG / PPG brackets in a strip between the plot's foot and the x axis (HVPG, EUS-PPG, PPG top to bottom, same
colours and rules); the x axis; the Gut to RA names; the "sinusoidal" bracket; the subway line (unchanged: gut feeders, three liver tracks, round stops, larger RA ring, pressure colours) last, nodes in the names' columns.
The zone tints run unbroken from the panel's top to its foot, behind the names and the line. The pane's height is unchanged; the plot is about 25 px taller than with the band on top. Built in `planBelow` / `belowFrame` (src/ui/charts/profile/inside.ts); test `tests/tests-pressure-vessel.test.ts`.
Rejected the same day: option 2 (names under the nodes, the line between the axis and the names). Replaced: the band on top (eaf36059, round 12 V1, `vesselFrame`).

## Traits
- **The chart is the slide card's Gut to Heart chart** (`src/ui/charts/profile/`, its sheet `gut-to-heart.md`): eight stations with whole numbers, PRE / INTRA / POST zones, the
  "sinusoidal" bracket under the names, the healthy line dashed, no "mmHg" axis numbers.
- HVPG and PPG are brackets in the figure (D), not under it. No readings strip under the chart, no legend. (A box too short for the band: the brackets stand inside the plot at its foot.)
- **No red hatched block** on this chart.
- One line of note above: "Pressure from gut to heart. The steepest drop marks the site of highest resistance."
- **The brackets stand in a strip right under the band, over the plot** (round 11), one row each, in this order: **HVPG**, **EUS-PPG**, **PPG** (the PSG beside a stent),
  placed in rows, not by the old placer. The EUS-PPG spans the portal vein to the hepatic vein (his "PV-HV for this graph"), its number the EUS monitor's own (left portal vein
  less left hepatic vein, the engine fingerprint's `eus`), on the HVPG's cut-offs. No EUS-PPG where the engine says it cannot be taken (its own verdict, `hv-flag.ts` `eusValid`: the left hepatic vein shut, with the HVPG still read in another vein; every vein shut, Budd-Chiari) or the portal vein is hidden.
  The bracket stands over PV and HV but its number is LPV less LHV, so one line after the note gives both ("EUS-PPG 1.9 = LPV 9.3 − LHV 7.4", numbers only, `eus-line.ts`), and the screen reader's description names the veins in full. Where it cannot be taken the same place says why: "EUS-PPG not measurable: the left hepatic vein is blocked." (audit H3, M3, 20 Dec 2026).
- **A subway band on top**, in the same panel: the zone tints run unbroken from the band down through the strip and the chart, and the zone names (PRE, INTRA, POST) stand at the band's top.
- The band is **one subway line, one way, gut to right atrium** (V1, as round 10's S1): three gut tracks fade in from nothing on the left and join the line at 45 degrees at the gut's
  stop; the line parts into **three tracks through the liver at 45 degrees** (after PV) and joins again (after Post-); **a round stop at every station** (a ring of the text colour
  filled with the card's surface), and the right atrium a larger ring, the end of the line. Sharp 45 degree junctions (V2's rounded ones were not picked).
- The line wears **the chart line's pressure colours** along its length, flat (no lit or shaded side, no outline).
- The pane's height is unchanged: the band and the strip take their room from the chart.
- **The PPG's 12 mmHg is the post-TIPS target only** (Q11): before a stent the PPG bracket is amber over 5 (his pick 4 Dec 2026, Circuit 2: "Line at PPG 5"; it was 6) and red from 10; beside a stent the bracket is the **PSG**,
  green under 12 and red from 12, and its label reads "PSG 9.0" (the target is no longer on the bracket: 4 Dec 10:14 AM). The same on every surface the slide card's chart and its pills draw
  (`spanRate`, `spanTail`, `PSG_SPAN` in layout.generated.js); the IR TIPS figure's bracket is the PSG too, with the same name, rating and label (UI review I-03, 4 Dec 2026), and every other surface (chart header, play bar, IR, Trials, menu chip, History row, caption) rates it the same way, never amber (I-01).
- **The PPG is red when it is high** (4 Dec, "PPG should be red here cuz it's high"): green under 6, amber from 6, red from 10 on its own number, as printed, the CSPH line the
  EUS-PPG is already read on. One source: the engine's PPG_CUTS (red 10), read by the bracket, the pill, the chips, the menu dots, the tiles and their scale bars, the tables.
- **The PPG is red beside an HVPG in CSPH** too (3 Dec 8:44 PM, his "1", c3e12c52): where the HVPG bracket (or pill) shows 10 mmHg or more, the PPG's is red whatever its own
  number. A PPG with no HVPG beside it (hidden, not measurable) keeps its own rating. The PSG after a stent is unchanged (Q11); 12 is never a PPG line before a stent.
- **The numbers in the card's words keep their series colour** (L13, one colour per number): the PPG's gold, the HVPG's violet. The rating is the bracket's.

## Rejected
- Round 1: A (slide chart under a readings strip), B (readings as a ruled header), C (sums line under the chart): HVPG and PPG must be inside the figure; no red bar.
- Round 2: G (dotted ties to the brackets), E (gauges); F dropped (brackets at the plot top crossed the PV number).
- Round 3: H, I, J tube and organ schematics ("not good enough").
- Round 4: K, L, M real anatomy ("i hate it").
- Round 5: N, O, P the Circuit view's map ("make it simpler").
- Round 6: Q one plain vessel, S flow chevrons. Round 7: R1 three lanes, R3 lanes narrowing with scar. Round 8: R2b capillaries as a small tree.
- Round 9: O2 outline in a lighter tint of the vessel's colour; O3 (ink with a light rim) withdrawn: a light rim outside the ink is a glow.
- Round 10: the vessel band R2a with outline O1 itself ("I don't think it looks good"); S2 (interchange rings at the measured stops only), S3 (one line).
- Round 11: brackets at the plot's foot replaced by the strip under the band; B1 (under the interchange line), B3 (under one line).
- Round 12: V2 rounded junctions, V3 rounded with five tracks, V4 rounded with a finer line, V5 rounded with station bars.

## Replaced
- The vessel band R2a with outline O1 (gut capillary fan, spindle lanes, RA chamber, lit and shaded) and the brackets at the plot's foot: eaf36059, with the bracket floor fix 92b1d727.
- The Tests chart before this (the old copy: legend, LIVER band, brackets with pills, the three readings under it): `ProfilePane.tsx` at f50326469. Its model
  (`src/ui/tests/profile/model.ts`) still draws the pane where the box is too short for the slide chart (a paired pane), and its words feed the screen reader label.

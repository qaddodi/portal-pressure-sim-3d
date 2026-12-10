# Fluid balance card: equation first, forces drawn on the sinusoid

Mohammad, 9 Dec 2026, on the round 4 decision card ("Which arrow style should the Fluid balance card use?"): picked **4. Named with values**.
How we got there: round 1 he rejected a bar that split hydrostatic into oncotic plus net ("doesn't make sense") and asked for a vessel with arrows out and in, lymph
"returned", ascites "reabsorbed"; round 2 he picked the drawn sinusoid but not arrows that stretch with mmHg ("more elegant"), and asked for the equation; round 3 he
picked B (equation first) and asked for arrows that stand out like the figure's labels, visible fenestrae, thicker chevrons, and Pc, Pi, σ, π and Net named on the arrows.
Mocks: `/mnt/project-files/fluid-balance-mocks-9dec/round4/` (build4.mjs, B4-*.svg).

The day card (`tool: { kind: 'fluid', window: true, forces: true }`, `src/ui/charts/fluid/frame.ts` and `wall.ts`), top to bottom:
1. The Starling equation in symbols, (Pc − Pi) − σ(πc − πi), centred (equation-centred.md), in STIX Two Math (type.md: the maths exception), σ in the endothelium's
   lilac, the π terms in albumin amber. No values row under it: each number is printed once, on its arrow.
2. "Net filtration 5.8 mmHg out", centred; the number in the lymph's green.
3. "Sinusoid 18.4" at the left and "Central vein 7.8" at the right, over the drawing. The header's Sinusoids tile drops on these slides (`picture-prints.ts`).
4. The sinusoid along its length: the lumen in the pressure colours from the sinusoid's pressure to the central vein's; the endothelium as a band across the wall with
   open pores in pairs (sieve plates), nine pairs in a healthy liver, fewer as the wall capillarizes, one at full capillarization; a basement membrane under it as dense as
   the wall is capillarized; the space of Disse; the hepatocyte plate. Four arrows of one length (never scaled by mmHg) cross the wall: Pc and σπi out, Pi and σπc in,
   each with a shaft and a notched head, named with its symbol and its value; a heavier Net arrow. σ and Net are named in the plate. Every arrow and word on the
   drawing wears the figure labels' halo (`label-halo`, 4.5 px).
5. Lymph formed against the lymphatics' capacity (a gauge; past the capacity, the excess in the caution colour), "All returned by lymphatics" or "Lymphatics
   returning at capacity", "Transudation into the peritoneum", "Peritoneal reabsorption" (negative), then the answer: "No ascites", "Ascites accumulating",
   "Ascites decreasing" or "Ascites stable", with the day's change in mL/day.

Numbers: the arrows' values are rounded to 0.1 and the Net is their sum (Pc − Pi − σπc + σπi), so the drawing adds up. Pc is the engine's mid-sinusoidal pressure
(0.6 right, 0.4 left lobe; 0.7 sinusoid + 0.3 central vein), so it sits below the Sinusoid reading. On a slide pinned by its fingerprint the push is read back from the
engine's liver lymph at the wall's own conductance (its capillarization, `wallShut`: cirrhosis less any pores opened again); before 9 Dec it was read at the healthy
wall's, which understated Pc − Pi in a cirrhotic liver.
The day card without the forces (`window: true` alone) keeps rows 5 only. The card has one height at a width for every patient.

Size (Mohammad, 9 Dec 2026, iPhone, Ascites 6 and 7: "There is still a big discrepancy in size!!! I like the bigger one please."): the card is drawn at one scale on
every slide. Its type and drawing come from the card's width alone (frame.ts fluidRowPx: 13 px rows, or the width over 30 when wider), never from the room a slide leaves it.
The card layer never steps it down or zooms it to fit (keeps-size.ts): it is held at its height and the words give way instead. Ascites 7 ("Where the pressure is") shows
this card in place of the ladder, its four buttons each a patient, and its model caveat line is gone to give the card the room.

Pictures: `fluid-balance-card-dark.png`, `fluid-balance-card-light.png` (healthy, CSPH, compensated, decompensated presets, 340 px).
Test: `tests/charts-fluid.test.ts`.

## Lymph protein in the drawing (Mohammad, 10 Dec 2026, option 3 of the mocks)
His ask: "should we add something about %protein of the lymph?? mock it"; his pick: option 3, inside the sinusoid drawing.
- The share of the plasma's protein that the liver lymph carries (the engine's own `prot.lymphProt`, engine.js starling: sieved by the wall's reflection coefficient and the filtration rate; not the oncotic formula), as "Lymph protein 91%" in the drawing's lower band, centred between the sigma and the net. Healthy 91 %, compensated cirrhosis 58, decompensated 45, Budd-Chiari and right heart failure 81 on the engine's presets.
- No new height: the card is the size it was, with or without it. Where the share is not known (an older fingerprint) a dash holds its place. As the room narrows the words step down (Lymph protein, Protein, the figure alone). On the slides and in the Tests card's Ascites view alike, since it is one card.
- The aria sentence adds "The lymph carries 58 % of the plasma's protein." on the card with its forces.
- Not shown, by design: ascitic protein in g/dL (the Abdomen view has it as Fluid protein), and gut lymph (no source found). Sources and the five patients' numbers: `/mnt/project-files/lymph-protein-mocks-10dec/NOTES.md` (Dumont, Witte and Witte 1975: cirrhotic liver lymph 52 % of plasma on average, normal about 90 %).
- Tests: `tests/fluid-lymph-protein.test.ts`.

# Cross-section on a vessel card (Mohammad, 8 Dec 2026)

His words: "add it under thrombus" (the clot instrument's vessel cross-section, "grows nicely", under the Thrombus slider of the vessel card); "Can't have the name bleed outside"; "Also make it a bit smaller on phone";
"for the cross section of the blood vessel, I still would like the name of the blood vessel inside the vessel; and doesn't bleed, use short name if needed".

## Traits
- Every vessel card with a Thrombus slider (veins and the hepatic artery) shows the slide instrument's own drawing (charts/lumen, one code path) directly under it, from the same stenosis and thrombus, so the clot grows as the slider moves. Its height is reserved from the first frame (0% shows the open lumen): the card never changes size. The card waits for the figure's chunk, which loads with the card layer.
- Largest side 176 px; 140 px on a phone (`CARD_FIG_CAP`, `CARD_FIG_CAP_PHONE`, action.css `.ac-fig-in`).
- The vessel's name is inside the circle on the card and on every slide instrument, one rule (`nameLayout`): the full name on one line, else on two, else the short name (PV, SMV, LGV, CHA: the app's own, else the capitals of its words); only when none fits is the type a pixel smaller (down to 9). It never crosses the wall's edge, widths from Inter's real advances (charts/measure.ts), above the occluded %.
- The © line keeps clear of every card the shell places (`.sf-panel` in Credit.tsx OBSTACLES).

## Rejected
- Hiding the name on the card because the card's title says it (his word, 8 Dec: he wants it inside).
- Drawing the name wider than the circle.

Tests: `tests/vessel-card-lumen-figure.test.ts`, `tests/lumen-name-inside.test.ts`, `tests/credit-clear-of-panels.test.ts`.

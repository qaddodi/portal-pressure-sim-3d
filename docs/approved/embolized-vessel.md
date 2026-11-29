# Embolized vessel (his pick, 29 Nov 2026)

Reference: the mock sheet `/mnt/project-files/embolized-vessel-mocks-29nov/embolized-r5-options-light.png` (and `-closeup-light/dark.png`), panel H1c. Renderer: `/mnt/project-files/embolized-vessel-mocks-29nov/render.mts` (`ROUND=5`). Built in `src/scene/vessels/embolized.ts` (the one rule), `src/engine/embol-width.ts` (the width's ease), `src/scene/disease/embol-marks.ts` (the ring).

## His words
- 29 Nov: "When we embolize a vessel I think should keep it at the smallest possible tbh pinkness size with a red (x) on it that fits the aesthetics of the app" (read "thickness").
- "Fade the vessel and put the X in a circle." "Smaller x within the circle?" He chose H2 (smallest X), then asked for H1 variations ("Show me h1 variations"), picked H1b, then "No h1C please" and confirmed "Yes, H1c".

## Traits (H1c)
- A collateral the model has closed by a procedure (params.occluded: BRTO, the plug, the glue; the fundal varices C2 with the gastrorenal shunt) stays on the figure: solid, never a dotted thread, never gone.
- Its width eases to the thinnest the width rule allows (diameter 0, about a third of its open width) over 1150 ms on the smooth curve, and back if the occlusion is undone.
- Faded to 55% of its opacity (body, line and the junction skins together, through the one `fade`), never to nothing. It stays connected: the same tube, the same junctions.
- A plain red ring (the look's danger red) at 1.9 x the vessel's open radius, with a small X whose arms reach 38% of the ring's radius, at the middle of the vessel's course. Line: the larger of 3 px and 0.16 of the ring's radius, same for the ring and the X, round caps. The ground colour inside. No casing, no halo, no glow, no fill but the ground. It comes in with the thinning, never a pop.
- One rule for every embolized collateral, every deck, slide, lens, look and device size (the ring is sized by the figure's own units, so it keeps its size against the vessel at every zoom).

## Rejected
- A (ink-cased X), B (plain X, no ring), C (bold cased X) of round 1; D to G of round 2 (brush, square, axis, hairline); H, I, J, K of round 3 (the ring at 1.45 x); the smaller-X rounds (H1, H2, I1, I2); H1a (fine line), H1b (heavier line, he first picked it), H1d (tighter ring).
- Today's look (a closed collateral is a dotted thread, or gone).

# White vessels under every stain (mock B "White", picked by Mohammad, 2 Dec 2026)
Question (2 Dec, ~1:05 AM UTC): "do you think we should make the trichrome and H&E vessels white? Like we do with reticulum?" Mock sheets: project files `mocks/stain-vessels/` (columns A Now, B White, C White + coloured wall, D Histology-faithful). He picked **B**.

## The rule (one, for every stain; Gross keeps the live colours)
- Every vessel lumen (sinusoids, inlets, twigs, lymph channels, the mouths of the portal and central veins, arterioles, ductules) is the pale empty lumen `RET_HEX.lumen` #FAF0F3.
- A wall (the mouths, ductules) wears a dark line: H&E #7E3F66, Trichrome #2C3A6B, Reticulin black #14110F (`WALL_INK`, trichrome.ts). A channel's outer share and the bile canaliculi melt into the plate in the stain's cords colour.
- The black reticulin line in the channels is the Reticulin's alone (`uRetLine` = its share).
- The neighbouring lobules' vessels follow the same rule (`stainVessels`).
- The shader's amount (`uRet`) is the stain's own eased amount, so a straight switch between stains never flashes the live colours.

## Not built (he did not pick them)
Coloured wall rings (C), real walls and red cells (D). Mock D's notes: H&E pink a little hot against a real slide; H&E has no dark-look lightness shift.

Pinned by `tests/white-vessels.test.ts` and `tests/reticulin.test.ts`.

## Walls by tissue (option A, picked by Mohammad, 2 Dec 2026, on the stain critique: the triad could not be told apart under the stains)
- Lumens stay pale and empty. The walls tell the triad apart, as on a slide: the portal venule keeps the thin dark line; the hepatic arteriole wears a layered muscle coat (0.45 of its mouth's radius on screen, never under its line: faint concentric lamellae and a darker adventitial edge), in the stain's muscle colour (H&E #C7709A, Trichrome red #A9455C, Reticulin framework #6E5A52); the bile ductule a ring of 7 cuboidal cells (0.5 of its radius) in the stain's cell colour (#D58AB2, #C46A84, #DFA2BA), each with a faint border and one round nucleus (#4A2C7A, #2C2850, nuclear fast red #A84A6E).
- Second pass (Mohammad, 2 Dec: "needs a bit of work"): the first coat (0.8, saturated) read as a flat crimson disc and the nuclei as dashes on a tyre. The layers and the cells are measured in screen pixels from each mouth's own centre (the ink shader's vWallC, vWallR, vWallW, divided by the pixel ratio), so they hold at every zoom and screen. Under a stain the names' keep-outs grow to the drawn disc plus its wall (`captions.ts` stationR), so no label or leader lies on the coat; Gross keeps the old keep-outs.
- One table, `src/scene/lobule/trichrome.ts` (its walls by tissue section); the vessels' ink shader (`cel3d.ts` MICRO_INK_*: uRetWallK, uRetWallR, uRetDots) reads it. Gross is unchanged. `tests/wall-tissue.test.ts`.
- Not built: the neighbouring lobules' tile (blurred) keeps its plain pale lumens.

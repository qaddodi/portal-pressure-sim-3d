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

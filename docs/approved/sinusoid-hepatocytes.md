# Hepatocytes in the Sinusoid view (D "Soft twin" with N5 nuclei, approved by Mohammad, 30 Nov 2026)

Reference: `sinusoid-hepatocyte-mocks/real-app/` (project files): today beside A to D rendered from the real scene, dark and light, F0, compensated and decompensated cirrhosis.
Built in `src/scene/sinusoid/lens.ts` `hepatocyteLook` (colours, grain, wobble; moved there from `hepatocyte-look.ts` in 604329df), `micro3d/cel3d.ts` (the grain, `uGran` / `setGrain`) and `micro3d/sinusoid3d.ts` (`colour()`, the nuclei's `put`). `tests/sinusoid-hepatocyte-look.test.ts` pins it.

## His words
- 30 Nov 8:05 AM ET: "Mock the sinusoid view hepatocytes nuclei and cytoplasm to resemble the lobule one, few variations".
- "Bile ductiules?" (the canaliculi stay as the app draws them); "Can't mess with the microvili and stuff".
- "Can you mock the whole thing with microvili and fibrosis so I know you didn't mess it up" (done: only the cell fill, line and nuclei differ from today).
- On the Lobule's N5 nucleus: "N5 let's build it". Then: "no; just implement D with N5".

## Traits
- Cytoplasm: the Lobule's V1 granules at half strength (strength 0.055), mid-lobule colour (dark: palette A, OKLab L 0.40 zone 3 to 0.47 zone 1, halfway; light: V1), no zone gradient along the stretch, no lipofuscin.
- Membrane: a thin line in a deeper tone of the cell's own colour (-0.27 L dark, -0.31 light), not black ink.
- Nucleus (N5): a calm mauve ball, nearly round with a slight wobble that differs per cell (radii within 7 %, long axis turned per cell), one nucleolus, no speckle.
- The nucleolus (0.17 of the nucleus radius, 0.3 off its middle) sits on the nucleus dome: it was 0.08 below the dome, hidden, before (30 Nov: "nucleoli in sinusoid hepatocytes??"). Its ring is the scene's one near-black ink rule (`inkOf`).
- Unchanged: microvilli (still the palette's cell colour and line), space of Disse, lining, pores, canaliculi, Kupffer and stellate cells, lumen, layout, collagen and basement membrane.

## Bile canaliculus (30 Nov 12:29 PM ET)
- "the bile canaliculus should be a cylinder going through not a sphere": it was a flat dome, a lid on the gap. It is now a cylinder (`canaliculus()` in sinusoid3d.ts): a flat top a hair over the cells' tops with a rounded rim, a vertical wall down through the plate to the cells' floor, wholly inside the round gap (0.72 µm in a 1.05 µm hole). Place, size and colour are as before (20 Nov: a circle between each pair of hepatocytes).

## Differences from the pictures
- The light look's N5 colours are derived from the dark mock's recipe (mauve = the cytoplasm turned toward the nucleus purple); the lobule's own light N5 was not on file.
- The nucleus ring is darker than the N5 mock's red-brown ring (the scene's near-black rule).
- The wobble is an ellipse with a per-cell turn, not a lumpy outline.

## Rejected
- A, B and C (inked twin, zoned stretch with lipofuscin blotches); the old speckled purple nuclei.

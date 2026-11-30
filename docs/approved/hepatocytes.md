# Hepatocytes in the Lobule (V1 "Granular zones", approved by Mohammad, 29 Nov 2026)

Reference: `hepatocyte-mocks/granular-zoned/V1-granular-zones-dark.png` and `-light.png` (project files), built by `granular-zoned/render2.mts`.
The app draws it with one plate under the marks: `src/scene/lobule/hepatocytes.ts` (the layout, the data textures and `CELLS_FS`), mounted by
`src/scene/micro3d/lobule3d.ts` (`hep`, `stepHep`). `tests/hepatocytes-v1.test.ts` pins it.

## His words
- 29 Nov 9:50 PM ET: "i still feel the hepatocytes in the lobule look bad" (ten mocks, A to J).
- 10:16 PM: "i like the granular cytoplasm and zoned ones; can you combine them ... make sure the hepatocytes do NOT cross vessels... borders should end at vessels even in your mocks".
- 11:07 PM: "let's implement V1; make sure we can revert if needed".
- 30 Nov 6:41 AM ET (iPhone screenshots): "Dark mode color pallet for hepatocytes is too light" (on hold, mocks first); "the hepatocytes aren't correctly overlaid ... Yes gaps" (dark bands between the cells and the vessels, dark wedges at the central vein).

## Traits
- Polygon cells that tile the plates between the vessels: one cell thick where a plate is narrow, two where it is wide. In cirrhosis smaller cells of mixed size,
  two to three thick and out of order (the cirrhotic layout crossfades in from septa 0.55 to 0.85).
- Every cell ends at a vessel wall, a thin space of Disse (1.2 px on the 2048 px plate) from the vessel's surface: sinusoids, inlets, twigs, lymph, bile and the
  tract mouths at the widths the 3D lobule draws them. A congested sinusoid pushes its cells back as it widens, and so does a widening central vein.
- Zone 3 (by the central vein) deeper and warmer with a little golden lipofuscin; zone 1 (by the portal tract) paler. Fine granular cytoplasm, a gentle dome lit from the upper left.
- One round speckled nucleus with an off-centre nucleolus; about a fifth of the cells binucleate (a third in cirrhosis); slivers at a clip show none.
- Thin membranes in a deeper tone of the cell's own colour, not black ink.
- Congestion: zone 3's cells die continuously from the vein (`deadAmount` in hepatocytes.ts), fading to a grey ghost without a nucleus. They no longer shrink (30 Nov, below).
- Collagen is unchanged (fibrosis.md): the marks plate's ropes lie over the cells.

## 30 Nov changes
- Dark palette: he picked A "Old dark palette" from the mocks (30 Nov, hepatocyte-dark-mocks): OKLab lightness 0.40 at zone 3 (offset -0.116 on --og-liver-1, chroma 0.016/0.012 kept) to 0.47 at zone 1 (-0.046). Was 0.62 and 0.74. Granules, outlines, nuclei, lipofuscin and the light look unchanged.
- The space of Disse is no longer the dark floor: from a cell's end to the vessel's wall the plate shows a deeper tone (-0.08 lightness) of the cells' own colour (fades out as zone 3 cells die). Cells still end 1.2 px from every vessel wall and never cross one.

- 30 Nov 6:44 AM ET: "For budd chiari no need to create gaps between hepatocytes", widened: "anything post hepatic not just budd chiari also SOS etc". No cell shrinks back in any outflow block; congestion shows in colour (ghost tone) and the vanished nucleus only.

- Cells' hole around the central vein and tract mouths now centred where the scene draws them (middle sample of the course, `discCentre`); it was the first sample, 26 px to one side, which made the wedges.

- Fit checked against the vessels the scene draws (`tests/hepatocytes-fit.test.ts`: healthy, Budd-Chiari, SOS, heart failure, cirrhosis). Found and fixed: the central vein's baked wall was its rest radius, so fibrosis (vein narrowed up to 30%) left an 18 px bare ring around it; the baked wall is now its narrowest radius and the live hole does the rest.

## Revert
`HEPATOCYTE_LOOK` in `src/scene/lobule/hepatocytes.ts`: `'tiles'` brings back the 3D tiles exactly as they were (commit 21a6ac4d); nothing else changes.

## Rejected
- The rounded 3D tiles on a dark floor (2D's rounded rectangles, dark wedges between them, one same-size dot each, nothing changing in cirrhosis).
- A to J alone, and V2 to V4 (zone texture, raised cells, soft): kept in the mock folder for reference.
- Cells crossing any vessel, at rest or swollen.

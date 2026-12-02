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
- Zone 3 (by the central vein) deeper and warmer (the golden lipofuscin flecks were removed 30 Nov); zone 1 (by the portal tract) paler. Fine granular cytoplasm, a gentle dome lit from the upper left.
- One smooth mauve nucleus, a hair off round, with an off-centre nucleolus (30 Nov, see below); about a fifth of the cells binucleate (a third in cirrhosis); slivers at a clip show none.
- Thin membranes in a deeper tone of the cell's own colour, not black ink.
- Congestion: zone 3's cells die continuously from the vein (`deadAmount` in hepatocytes.ts), fading to a grey ghost without a nucleus. They no longer shrink (30 Nov, below).
- Collagen is unchanged (fibrosis.md): the marks plate's ropes lie over the cells.

## 30 Nov changes
- Dark palette: he picked A "Old dark palette" from the mocks (30 Nov, hepatocyte-dark-mocks): OKLab lightness 0.40 at zone 3 (offset -0.116 on --og-liver-1, chroma 0.016/0.012 kept) to 0.47 at zone 1 (-0.046). Was 0.62 and 0.74. Granules, outlines, nuclei, lipofuscin and the light look unchanged.
- The space of Disse is no longer the dark floor: from a cell's end to the vessel's wall the plate shows a deeper tone (-0.08 lightness) of the cells' own colour (fades out as zone 3 cells die). Cells still end 1.2 px from every vessel wall and never cross one.

- 30 Nov 6:44 AM ET: "For budd chiari no need to create gaps between hepatocytes", widened: "anything post hepatic not just budd chiari also SOS etc". No cell shrinks back in any outflow block; congestion shows in colour (ghost tone) and the vanished nucleus only.

- Cells' hole around the central vein and tract mouths now centred where the scene draws them (middle sample of the course, `discCentre`); it was the first sample, 26 px to one side, which made the wedges.

- Fit checked against the vessels the scene draws (`tests/hepatocytes-fit.test.ts`: healthy, Budd-Chiari, SOS, heart failure, cirrhosis). Found and fixed: the central vein's baked wall was its rest radius, so fibrosis (vein narrowed up to 30%) left an 18 px bare ring around it; the baked wall is now its narrowest radius and the live hole does the rest.

- 30 Nov 10:34 to 10:48 AM ET (nucleus): "they all suck ... nothing noisy that much"; "the cytoplasm can have the noise; but the nucleus no. see the nucleus nucleoli here. no need for golgi and other organelles"; "L but variations without the yellow stuff"; "L3 variations (nuclei slight not 100% circular)"; "N5 let's build it" (`hepatocyte-crisp-mocks/L-variations-dark-2x.png`, `L3-shapes-dark-2x.png`).
  Built: the nucleus is a calm mauve ball (the nuclear tone mixed 70% to the cytoplasm), lit from the upper left, one dark nucleolus off its middle, a thin outline (0.32 px), no speckle, outline a hair off round (3rd and 5th harmonics, 2% and 1.2% of the radius, phases from the cell). The golden lipofuscin flecks are gone. The cytoplasm grain is unchanged.

- 30 Nov 4:31 PM ET (Lobule screenshot): "i think the hepatocytes look too real and less cartoony; mock better? maybe without the texture". Mocks C1 to C4 (`hepatocyte-cartoon-mocks/`); 4:39 PM he picked **C1 "Flat cel"** (`01-closeups-dark-healthy.png`).
  Built: `CELL_FINISH = 'flat'` in hepatocytes.ts. Each cell is one flat zone tone (a hair of per-cell variety, 0.03), no grain, no dome light; ink outline 1.0 px half-width (was 0.6) at 95% in a deeper tone of the cell's own colour (dark -0.22, light -0.30 OKLab lightness); the nucleus keeps its shape, mauve fill and nucleolus, flat (no lit ball), its outline 0.9 px in the same ink. Ink only between cells, none against a vessel wall (the half-resolution wall distance doubled and dashed it in slivers between vessels; Mohammad 30 Nov 4:47 PM). Zones, palette A, vessel fit, dead-cell ghosts unchanged.
  Rejected for now: C2 soft form shade, C3 cushion, C4 round grains (kept in the mock folder). Revert: `CELL_FINISH = 'granular'` brings back the grain, dome light and thin membranes exactly as at commit 7064975e.
- 30 Nov 4:58 PM ET (after "can you mock up smaller hepatocytes"): he picked **A 0.8x** (`hepatocyte-cartoon-mocks/smaller-cells/01-closeups-dark.png`). Built: `CELL_SCALE` in hepatocytes.ts, healthy seed spacing x0.8 (449 cells, was about 280), plates get more rows of cells as they widen (rows = width / cell width, middles at (2j+1)/rows of the half width), nuclei x0.8^0.6. Cirrhosis x0.88, not 0.8 (0.8 needs 1,125 seeds, the id map holds 1,023; 0.88 gives 984, still smaller than healthy: median 1,168 against 2,576 px2). `tests/hepatocytes-size.test.ts`. Set both to 1 for the old sizes.
- 30 Nov 5:04 to 5:06 PM ET ("It's impossible to see the nucleus from this zoom on phone why"; "Sure"): measured at phone zoom, the nucleus is 8.8 device px (2.9 CSS px) across and in the dark look differs from the cytoplasm by OKLab 0.046 (light 0.09). Built: in the dark look under the flat finish the nucleus fill is 35% toward the cytoplasm (was 70%, light look unchanged); the nucleus rim is never thinner than one device px (half width at least 0.5 px of the screen pixel). Size unchanged.
- 1 Dec ET (iPhone screenshot, Inside the lobule slide 5): "make the border between each hepatocyte a bit more prominent especially when zoomed out". Built: in the flat finish the cell-to-cell ink half width is at least 0.85 of a screen pixel and its ink is up to 0.07 (1 Dec: he found 1.1 and 0.09 too thick from a distance, "dial it down a bit") OKLab lightness deeper as the screen pixel grows past 0.7 (full at 2.2). Near zoom unchanged; nucleus, palette, size, vessel edges unchanged.
- 1 Dec ET (gaps fix 8 px corner fade): he saw borders "sometimes incomplete". Cause: the wander shifted the three lines at a corner by different amounts (+30% separate ink pieces); the shift now fades out within 8 px of a corner (tests/hepatocytes-border-gaps.test.ts). The cirrhosis crossfade (half-strength lines of two layouts) is the morph thread's.
- 1 Dec ET: "Hepatocyte border too thick from distance dial it down a bit also can you make it not 100% straight more organic? Mock that up". Far-zoom border dialed back to 0.85 px / 0.07 ink (f7c818cc). He picked mock **A "Soft wander"** (`hepatocyte-organic-borders-mock.png`, project files). Built: `CELL_BORDER = 'wander'` in hepatocytes.ts; the ink's edge distance is shifted by smooth noise (1.6 px over about 20 px plus 0.5 px over 7), signed by seed order so both cells of a pair draw the same line and it joins at every corner; cell shapes, vessel walls and alpha unchanged. Rejected: B looser (3 px), C hand inked (width varies). Revert: `CELL_BORDER = 'straight'`.
- 2 Dec ET (iPhone screenshot, Lobule Gross stain at fit): "hepatocyte outlines when zoomed out are too thick ... medium, not too thin to be unnoticeable". Cause: the far border's width was a share of a CANVAS pixel (0.85), and the canvas ratio is now 2x on a Mac/iPad and 1.5x on a 3x iPhone (and 1x on Soft), so the same line was 0.85 CSS px wide on a Mac and 1.13 on an iPhone. Built: the far border is a weight in CSS px (`BORDER_FAR_HALF_CSS` 0.4, so 0.8 CSS px wide; ink 0.05 deeper, `BORDER_FAR_DL`), read through the canvas ratio (`uDpr`, the shared `MICRO_DPR`), so it is the same on every screen and every Figure detail; the far ramp is 1.4 to 4.4 plate px a CSS px. Mac/iPad about as before, iPhone about 30% lighter. Near zoom, nucleus rim, palette, size and wander unchanged. `tests/hepatocytes-border-weight.test.ts`. Dial: `BORDER_FAR_HALF_CSS` (0.5 is the old Mac weight).

## Revert
`HEPATOCYTE_LOOK` in `src/scene/lobule/hepatocytes.ts`: `'tiles'` brings back the 3D tiles exactly as they were (commit 21a6ac4d); nothing else changes.

## Rejected
- The rounded 3D tiles on a dark floor (2D's rounded rectangles, dark wedges between them, one same-size dot each, nothing changing in cirrhosis).
- A to J alone, and V2 to V4 (zone texture, raised cells, soft): kept in the mock folder for reference.
- Cells crossing any vessel, at rest or swollen.

- 1 Dec ET: "Going from normal hepatocytes to cirrhosis hepatocytes is a fade and they both appear at same time. This should be a transform not a fade. Same for other pathologies."
  Cause: the shader drew the healthy and the cirrhotic layout and added them weighted by the septa's maturity (`uMixL`); every pathology that matures the septa (cirrhosis, MASLD, SOS, PSVD, schistosomiasis) reads that one path.
  Built: one layout a pixel. Every cirrhotic cell has a healthy-side twin (matched one to one, the rest bud off the nearest healthy cell from zero area); between the ends the cells are the power diagram of seeds lerped between twin and cirrhotic cell (place, weight, nucleus, size, second nucleus), keyframe id maps at eighths. Ends are the two layouts unchanged. `tests/hepatocytes-morph.test.ts`. Finish, size, palette, borders and collagen unchanged.
  1 Dec (follow-up): the morph reads the two keyframe maps either side of the state (six candidates), so no step at a keyframe; a bud waits on its parent with weight -1500 (seed weights now span 4096 px2 in the table). The morph's maps are built lazily after the lobule is shown (1.5 ms a frame), not at boot. Test: `smooth` in tests/hepatocytes-morph.test.ts (edges move under 1.5 px a slider notch).

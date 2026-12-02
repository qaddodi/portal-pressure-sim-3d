# Reticulin (silver) stain on the Lobule (option 2 "Light pink", picked by Mohammad, 1 Dec 2026, 3:13 PM ET)

Reference (project files): `mocks/2026-12-01-reticulin/v2/00-compare-with-references.png` (option 2, S2) and `mocks/2026-12-01-reticulin/v3-cirrhosis/00-cirrhosis-silver.png` (S2, the septa),
rendered by `v2/render-silver.mts` and `v3-cirrhosis/render-silver.mts` (the app's own strands painter, `strands-silver.mock.ts`). His two reference slides are with the v2 compare page.
The app draws it in `src/scene/lobule/trichrome.ts` (its Reticulin section: the colours, one source; and one stain at a time), `hepatocytes.ts` (cells), `micro3d/cel3d.ts` (`MICRO_FS` uRet*: the channels),
`strands.ts` (the septa), `plate.ts` (`uStainRet`), `field.ts` (neighbouring lobules) and `micro3d/lobule3d.ts` (`stepStain`). `tests/reticulin.test.ts` pins it.

## His words
- 1 Dec 2026 ~2:40 PM ET: "can you mock up a reticulin stain for the lobule?" Then two reference slides and "remock the silver stain".
- ~3:00 PM: "does silver/reticulin stain stain the outlines of the hepatocytes themselves?" Answer: no, only the plates' sinusoid faces (space of Disse); the cell borders inside a cord go.
- ~3:05 PM: "how about the collage/fiber bands in cirrhosis?" Answer: type I collagen golden brown, black reticulin fibres within the bands.
- 3:13 PM: "Yes light pink let's implement it".
- 3:54 PM, on the build: "this doens't look good for reticulin stain; i think the collagen/fiber should not be yellow right? not sure. should like be pale or something." The septa went pale mauve-grey.
- 3:55 PM: "should be able to switch from reticulin to trichrome directly, not go back to normal view first. also, just make it a pick between H&E, Trichrome, Reticulin or something".
- 3:56 PM: "also the out of focus lobules have blue central vein, shouldnt. in reticulin stain".

## Traits (build exactly these)
- Cords pale pink, zone 1 #EBB4C8 to zone 3 #E5A5BD; nuclei #DE9BB4 mixed 8% toward the cytoplasm (barely seen); no borders between cells.
- Space of Disse #F4D9E3.
- Sinusoids: pale empty channels, lumen #FAF0F3. The outer share of each channel (45% of its radius) is cord pink; a thin black reticulin line (#14110F) where the lumen begins,
  0.75 CSS px each side, thickening to 1.4 px with sinusoidal fibrosis.
- Portal and central vein mouths, ductules: pale lumen with a heavy black wall.
- Septa: pale mauve-grey at low contrast (pale #E2D5D4, mid #CBBAB8, deep #A69290, floor #D8CACA), so the black reticulin leads; their fine fibres black. (Golden brown #D8BC86 / #B08A52 / #7A5A34 shipped first in 5989f1c: rejected, "should not be yellow".)
- Nodule rim: a continuous black line along both edges of every main septum (strands.ts NOD_RIM_*), laid with the septum's last strand, silver only. The thin incomplete septa have none.
- Neighbouring lobules stained too (pink cords, dark #7A5C66 sinusoid strokes, septa #CBBAB8). Their vessels are the pale lumen #FAF0F3, as in the lobule in focus: never the live blue vein (trichrome.ts stainVessels, one rule for every stain).
- The same in the dark and light looks.

## The switch
- One pick under Show > On the lobule, titled Stain: Gross, H&E, Trichrome, Reticulin, with the hint of the one picked below it. His words: 3:55 PM "just make it a pick
  between H&E, Trichrome, Reticulin"; 4:11 PM "H&E is NOT H&E. can we actually make a 4th one H&E and the first one keep it Gross". Gross (no stain) is the default.
  Kept as three switches (hne, trichrome, reticulin; one on at most), so links, talks and slides read the same keys; a slide owns each like the trichrome.
- From one stain straight to another: the stain stays on, and every part (tissue, strands, cells, vessels, neighbouring lobules) crosses with the tissue plate that brings the
  new stain's strands, on the trichrome's 600 ms ease (trichrome.ts stainWeights). It never passes through Gross.
- On and off (to or from Gross): the neighbouring lobules' tile is painted for the pick at once and crosses by the stain's amount, with the lobule in focus (4:11 PM: "going from
  trichrome to H&E the background lobules are not transitioning gracefully": the tile used to change only once the stain had gone). tests/reticulin.test.ts walks every pair.

## H&E (built 1 Dec, his 4:11 PM ask; no mock, the builder's colours: say if wrong)
- Cytoplasm eosin pink, zone 1 #EFA3C0 to zone 3 #E58DB1; nuclei haematoxylin #4A2C7A (8% toward the cytoplasm); space of Disse #F7DCE6; cell borders kept.
- Collagen paler eosin pink (pale #F8D3E0, mid #F0B8CC, deep #DE95B2, floor #F4CAD8); fibroblast nuclei blue-purple; neighbours' sinusoid strokes #F9E6EE.
- Vessels are the pale white lumens with a dark wall line, as under every stain (docs/approved/white-vessels.md; trichrome.ts stainVessels). Picture: project files mocks/2026-12-01-reticulin/v5-hne/.

## Builder's calls (small, say if wrong)
- Bile canaliculi take the cords' pink (they sit inside the cords).

## Known gaps (not built)
- Collapse (necrosis) and plate thickening or NRH need a new cell layout; not built, not faked.
- The app's sinusoids run radially; his slides show a finer mesh.

## Sharpness (2 Dec 2026, his zoomed capture of the Reticulin in fibrosis: "low quality? am I imagining?")
- ROOT CAUSE, strands: the septa were one fixed PLATE_PX raster (about 840 px per lobule radius), never repainted for the camera, so at a station's zoom they were upscaled 2.5 to 3 times: soft edges,
  grey haze, fibres thick and blurred. Fixed for every stain by the strand detail window (`lobule/strand-detail.ts`, `strand-detail-layer.ts`, `strand-detail-worker.ts`; `uStrD` in plate.ts): once
  the camera rests on a zoomed view, the strands on screen are painted again by the same painter at the screen's resolution and laid over the plate's picture. `tests/strand-detail.test.ts`.
- ROOT CAUSE, vessel line: the lumen edge was read from the facing's slope per pixel quad, which differs on every facet and ring, so the black line wandered and stair-stepped. It is now measured in
  the facing's sine (`RET_LUMEN_S`), linear across any round tube.
- The same window repaints the tissue plate's own faint strokes (Disse's lining and the rest of the painter's picture) with the painter's own scale and corner, so they are as sharp as the strands.
- ROOT CAUSE, pink outline: under a stain a channel's outer share and its hull were one fixed cord pink (to hide the dark floor between the cells), so a channel through a septum wore a pink band.
  They now wear what is behind them: the plate's strands (same arrival times, stain half and detail window) over the cords' pink (`retBehind` in `MICRO_FS` and `MICRO_INK_FS`);
  a wall's hull stays the black framework. The plate and the vessels read one set of uniform objects.
- The thin lines are geometry, not raster (his pick "only the thin lines first", graphics review GFX-03): the bright fine fibres and the black nodule rim are drawn by their own shader (`lobule/strand-lines.ts`)
  from the painter's centre lines (`strands.ts strandLines`, worked out once in the plate worker), a ribbon whose edge is a distance across it read in the fragment, at least `MIN_HALF_PX` device px a side
  (a thinner line keeps its ink as alpha). They grow by the same arrival slider as the raster's strands (`uSG`) and wear the same palette (`lineColours`); the raster no longer paints them. The soft body, the
  rings and the floors stay raster (washes upscale invisibly). Pinned by `tests/strand-lines.test.ts`.
- The lobule's GPU textures are counted in `lobule/texture-budget.ts` (`tests/lobule-texture-budget.test.ts`): the collagen atlas and its times were dead (the strands overwrote them) and are gone,
  a spare plate exists only during a crossfade, and the rasters are released 45 s after the camera leaves the lobule (`tests/lobule-release.test.ts`).
- Cells are covered from the first trace of collagen (`TRI_COVER`), so no ghost nuclei show through a septum's soft edge (every stain).

## Rejected
- Option 1 Gray straw and option 3 Pink with a collapse band (not picked).

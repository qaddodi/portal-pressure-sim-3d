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
- One pick under Show > On the lobule, titled Stain: H&E, Trichrome, Reticulin (his words, 3:55 PM), with the hint of the one picked below it. Kept as the two switches (one on at most),
  so links, talks and slides read the same keys. Off (H&E) by default; a slide owns it like the trichrome.
- From one stain straight to the other: the stain stays on, and every part (tissue, strands, cells, vessels, neighbouring lobules) crosses from the one to the other with the tissue plate
  that brings the new stain's strands, on the trichrome's 600 ms ease. It never passes through H&E (built 1 Dec, after 5989f1c went through H&E first).

## Builder's calls (small, say if wrong)
- Bile canaliculi take the cords' pink (they sit inside the cords).

## Known gaps (not built)
- Collapse (necrosis) and plate thickening or NRH need a new cell layout; not built, not faked.
- The app's sinusoids run radially; his slides show a finer mesh.

## Rejected
- Option 1 Gray straw and option 3 Pink with a collapse band (not picked).

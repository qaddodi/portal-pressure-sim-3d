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

## Traits (build exactly these)
- Cords pale pink, zone 1 #EBB4C8 to zone 3 #E5A5BD; nuclei #DE9BB4 mixed 8% toward the cytoplasm (barely seen); no borders between cells.
- Space of Disse #F4D9E3.
- Sinusoids: pale empty channels, lumen #FAF0F3. The outer share of each channel (45% of its radius) is cord pink; a thin black reticulin line (#14110F) where the lumen begins,
  0.75 CSS px each side, thickening to 1.4 px with sinusoidal fibrosis.
- Portal and central vein mouths, ductules: pale lumen with a heavy black wall.
- Septa: golden brown (pale #D8BC86, mid #B08A52, deep #7A5A34, floor #C2A578); their fine fibres black.
- Neighbouring lobules stained too (pink cords, dark #7A5C66 sinusoid strokes, septa #B08A52).
- The same in the dark and light looks.

## Builder's calls (small, say if wrong)
- A switch row "Reticulin stain (silver)" in Show > On the lobule, next to "Collagen stain (trichrome)". Off by default; a slide owns it like the trichrome (off on a slide that does not name it).
- One stain at a time: turning one on turns the other off. The figure eases the shown stain out, then the other in, on the trichrome's one clock (600 ms each way).
- Bile canaliculi take the cords' pink (they sit inside the cords).

## Known gaps (not built)
- The condensed black rim at a cirrhotic nodule's edge is faint (as in the mock).
- Collapse (necrosis) and plate thickening or NRH need a new cell layout; not built, not faked.
- The app's sinusoids run radially; his slides show a finer mesh.

## Rejected
- Option 1 Gray straw and option 3 Pink with a collapse band (not picked).

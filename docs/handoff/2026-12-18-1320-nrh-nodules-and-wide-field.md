# nrh nodules and wide field

Logged: 18 Dec 2026 1:20 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** nodular regenerative hyperplasia (nodules without septa) could not be drawn: nodular cues rode `septU`, which is cirrhosis only, and the app had no wide lattice view of neighbouring lobules.
**Fix:** `params.nrh` is read once in `tissueOf` as `nrhU` (drawing cue only). The Lobule's cell layout gets an `nrh` kind (`hepatocytes.ts layoutSteps`: broad plates inside nodules round the even tracts, compressed ones between, under the 1,023-seed budget, no balls, no outlines);
the plate swaps kinds at the healthy layout so nothing pops (`hepatocyte-plate.ts`). A new camera `lobule:field` (`Shot.field`, blended by the rig) locks the dive's focus, blur and fades to the wide frame; the neighbours come in as a sharp tile in a second worker
(`field.ts`, `field-tile.ts`, painter `field-nrh.ts`: nodules, crowded margins, tract collagen only, no septa), the Lobule in focus and its names go into the lattice. H&E, Reticulin and Trichrome switch with the camera locked. With septa the same frame draws 2D's tile sharp (cirrhosis beside NRH).
Sheet: `docs/approved/nrh-field.md`. Nothing routes a slide or a patient to `lobule:field` yet (the deck and engine threads do); `nrh` is not set by any patient until the engine pin moves.
**To test:** `node --test tests/cell-worker.test.ts tests/lobule-field-dive.test.ts tests/lobule-cams-landed.test.ts`. On a device (needs a patient with `params.nrh` and a slide with cam `lobule:field`): Lobule, flip H&E, Reticulin, Trichrome with the camera still.
**Not proven:** device frame times (`?perf`), iPhone, iPad, light and dark looks beyond headless software GL on Mac size; the field tile paints in the worker with 2D canvas (an off-GPU-scan site).

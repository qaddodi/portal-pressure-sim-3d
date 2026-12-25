# NRH in the Lobule: nodules without septa, and the wide field (18 Dec 2026)

Approved by Mohammad on 18 Dec ("Agree with all your recommendations", card 5 "Add the field for NRH"; proposal `/mnt/project-files/psvd-nrh-18dec/proposal.md` section 5). Built by the thread "Show NRH nodules in a wider Lobule field".

## What the picture says
- Nodular regenerative hyperplasia is nodules **without septa**: broad plates inside a nodule, compressed flattened hepatocytes at its rim, the reticulin crowded along the margins, no fibrous bridge.
- The Lobule's cells are laid by place: `hepatocytes.ts` `layoutSteps(…, 'nrh', …)`. A cell is 1.5 times its healthy radius inside a nodule (0.68 R round every even tract) and 0.85 between nodules, under the 1,023-seed budget. No discrete balls, no black outlines.
- The model reads `params.nrh` (0 to 1, a drawing cue only) once in `tissueOf` as `nrhU`; the plate swaps to the NRH layout at the healthy layout (the morph eases out, the kind is swapped, it eases back), so nothing pops. A patient with septa (`septU` over 0.55) keeps the cirrhosis layout.
- Drawing choice, not a sourced finding: nodules stand round the tracts that keep a venule (the lattice's even corners), the other tracts are drawn shut (venule tiny or absent). Wanless's description (nodules, atrophy between, no septa) is the source of the pattern; which tract carries which is ours.

## The wide field frame (`lobule:field`)
- A new lobule camera: about 2.5 lobules across on a laptop or iPad, a phone's room as high as wide. The shot carries `field: 1` (`camera/shots.ts`); the rig blends it with the move (`fieldOf`), so the dive's focus, blur and body fades read the share the picture has reached (`parts/dive.ts` `restNow`).
- At the frame the neighbours are sharp and whole to every edge (no drain, no wash, no flattening, no cleared home tracts); the lobule in focus goes into the lattice (`lobuleStays`). The tile is painted at twice the quiet one's radius, not blurred, in its own worker, and comes in by an ease; the quiet tile stands until it lands.
- H&E, Reticulin and Trichrome switch with the camera and the geometry locked (the sharp tile crossfades by the stain's own amount, as the quiet one does). Under Reticulin the lattice is the black silver, crowded between nodules.
- With septa (`su` over 0) the same nodules stand and the band between them turns to scar (`paintNrhField`, `septa` 0..1): dark compressed plates for NRH, collagen for cirrhosis (19 Dec, picked on the card "same nodules, scar grows"; the old septa tile is no longer used on this frame).
- The nodular field is two tiles per look and stain (scar none, scar whole), painted ahead in two workers as soon as the patient is nodular, never per state. The shader blends them by the patient's own scar (`uScar`, eased over `FIELD_MORPH_MS`): the scar grows out from the shut tracts along the band, or recedes to them. A press repaints nothing (19 Dec).
- Fixed seed: the same picture every time. One tile, repeated: no per-frame cost beyond the existing field draw.

## Not decided here
- Which slides and patients use `lobule:field` (the decks, the engine's `nrh` patients): the deck threads.
- Device frame times of the field frame: not measured (`?perf`).
- Painter (19 Dec): Voronoi nodules round the open tracts, drifted up to 0.3 R, with a band `BAND_W` R between; one geometry at every `septa`.

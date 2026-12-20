# Fibrosis look (approved by Mohammad, 23 Nov 2026)

Reference: `fibrosis-color-mocks/C-relief-dark.png` and `C-relief-light.png`, built by `fibrosis-color-mocks/render.mts` (C, "Raised relief"), with the amendments below (his words, same day). The plate shader (`src/scene/lobule/plate.ts`: `collagenAt`, `softPass`, `collEdgeA`, relief in `main`) and the painters in `collagen-paint.ts` reproduce it; `tests/collagen-relief.test.ts`, `tests/collagen-tau-stipple.test.ts` and `tests/collagen-under-vessels.test.ts` pin it.

## The reference look (Mohammad, 23 Nov 2026, on 04d8e2d9: "I like the periportal fibrosis"; "can we unify the fibrosis")
The periportal tract is the approved reference: curving bundles with fibre streaks, varying intensity, fading out, no disc. ONE system draws all fibrosis in that look: the cirrhosis septa (a rope of 3 to 6 such bundles along a smooth centre line), the portal tracts, and the
central vein's collar and scar (rings of the same bundles about the vein; SOS, Budd-Chiari and cirrhosis all use it). One painter (`collagen-paint.ts`, the `bundle` function), one colour (the periportal tone), one shader path (`collagenAt`, `softPass`, relief). The vein's old flat
analytic band (cv-band.ts: opaque tan ring, polygonal edge, glow collar) is retired; cv-band.ts only holds the vein's growth geometry now.

## Traits
- Visible ropes: the painter's fibre streaks, with a lit side and a shade side (subtle relief from the slope of the band's height against the one light).
- Tonal variation along the band (the painter's passes, not one flat colour).
- Soft fade inside the band only; crisp edge. Bands of varying intensity that fade out: "should all look like fibrous bands of varying intensity, fade etc".
- Smooth course: "the fibrosis bands should also be smoother (i mean in terms of the course they're running, now they're jagged or have sharp edges)". Centre lines are smooth curves (a Catmull-Rom through the septa's points), widths change gently, and the alpha profile is smooth, so no polyline corners and no kinks where bands meet.
- Round vein: "the central vein fibrosis is just bad" (a flat opaque tan ring, hard polygonal edge, notches where each sinusoid enters, a white glow between sinusoids, no fibres): the vein's collagen is bundles, round, frayed at its ends, no glow.
- Vessels on top: "the fibrosis should not cover up the blood bile or lymph vessels". Every vessel draws after the collagen (the plate's marks write no depth and draw first), in every view, at every growth and in the dive.

- Even and full in every portal area: "the fibrosis bands are sometimes missing in portal areas" (23 Nov). Root cause: the flat disc that used to fill each tract was removed, so only a few randomly placed arcs were left and the gaps between them showed dark (11 to 21 % of a tract bare). The tract is now 10 random bundles plus three rings of five evenly spaced core bundles plus the collar, so at most 5 % of any of the six is bare (`tests/collagen-relief.test.ts`). A tract's share of the collagen in cirrhosis therefore reads a little higher (septa still lead, `tests/septa-dominant.test.ts`).
- Live with the slider: "i want the fibrosis to expand with the slider, not slowly after we choose" (23 Nov). Root cause: the growth (`growth.ts easeGrow`) moved at a fixed 0.35 a second (3 s for a whole change), so a drag ran seconds ahead of the collagen, which then kept growing after the finger stopped. It now closes on the slider with a 0.1 s smoothing and a cap of 2 a second: never more than 0.12 behind a 1 s drag, caught up 0.25 s after it stops, a whole jump (a preset) sweeps in about 0.6 s, never a pop (`tests/fibrosis-growth.test.ts`).

- A tract is layered bands, not a cloud: "the fibrosis should be bands, not a diffuse cloud", "do not cut off at the hexagon" (23 Nov, capture 58722f12, slides 4.2 and 9). Root cause: ten random wide bundles crossing the tract piled into a tangle with dark pockets at the rim, which read as a cream cloud. A tract is now a light floor (three rings of wide, translucent bundles that overlap, so no gap) under six concentric ropes of varying length, width and intensity (the periportal onion-skin), with a few long sweepers; nothing is clipped at the hexagon, and it still reaches no further than `TRACT_REACH_PX`.

- No pale apron round the hexagon: a hex-edge septum lies inside the vessel ring (its centre line is moved in by 0.085 R), so it fills the hexagon's edge and spills out no more than about 0.04 R; the tracts at the corners still reach out as approved (capture a56feaf2, ascites 5, "a pale cream apron round the whole hexagon"; `tests/collagen-relief.test.ts`).

- Wide bands, not a ball of hairlines (capture bbe955e5, treatment 10): a tract's bands are about a sixth of its radius wide (past the relief's coarse mip, so each has a lit and a shade side), three or two to a ring, four rings, the outer one partial.
- The vein's collar thins outward (capture bbe955e5, where-resistance 5, "flat sides and a cream halo between the sinusoids"): its outer rings are shorter and lighter, so the edge is bundle ends fraying into the tissue, not a plateau or a glow; the shader's fade starts at 0.75 of the collar (a harder edge, 0.85, made a hard-edged disc, rejected).

## Rejected
- Glow outside the band, any halo, a flat plateau, blobs.
- Terraces: "banded, looks like glow" (the painter's three passes showing as stepped outlines), and the wide pale apron round a tract.
- A hard-edged pale disc behind the portal venule, clipped straight where it meets the hepatocytes: the tract is bundles only, no flat disc, no clip, and its growth front is soft.
- A stipple or speckle (two overlapping bands tying in the arrival times).
- Braids or cords, a 3D look, dark worms.
- Cutting septa or tracts off at the hexagon line.


**Anatomy cut-over (25 Nov 2026):** approved on the old flat figure's placement; its last default commit is f17b151a. Since the cut-over the app draws the approved placement (docs/approved/anatomy-placement.md).

## Staging against the sliders (Mohammad, 30 Nov 2026: "i like all except cirrhosis; shift it a little bit more to the right ... portal fibrosis should not develop quickly; that's essentially F3, and here it's showing up at 20%")
Reference: `fibrosis-staging/strips-*.png` (before and after, slider 0 to 100 % in tens). Root cause: the three zone sliders run linearly x1 to x80 but every visual read ln(resistance), so the tracts' collagen area was 98 % of final at 10 % of the slider and the sinusoid lining whole at 30 %; the tracts' painted area is whole by growth 0.65; cirrhosis's septa were 75 % drawn at 20 %.
- Zone sliders (portal tract, sinusoids, central vein): the stage is the slider's POSITION, ((v - 1) / 79) ^ 0.7, whole at the top (`model.ts sliderStage`), joined with cirrhosis's own part as 1 - (1 - a)(1 - b). The tracts' stage is in collagen AREA (`growth.ts TRACT_AREA`), so their area is 19, 32, 44, 53, 61, 69, 77, 85, 93, 100 % at 10 to 100 % of the slider.
- Cirrhosis: the septa's area is (c / 0.85) ^ 1.5 (`growth.ts septaGrowth`): 4, 12, 21, 33, 45, 59 % at c 10 to 60 %, whole at the decompensated tick 0.85. Its tracts and vein come in as late as its septa (`cirrhosisStages`), so the septa still lead. The cells' nodular layout still reads septU (presets stay nodular).
- Presets move: SOS (post x34) shows a lighter ring, PSVD (pre x50) lighter tracts, compensated and CSPH show fewer septa than before.

## How the collagen grows (Mohammad, 30 Nov 2026: "the collagen strands could look better and grow better, not just fade ... almost strand by strand ... for all fibrosis")
Picked from four mocks: **D "Reach and thicken"**. Every bundle (portal tract rings, hexagon-edge and portal-to-portal septa, spurs, the central vein's rings) grows from its anchor along its own path. The painter's fibres are launched one after another in random order across the bundle (`STRAND_SPAN` 0.5), each reaches out as a thin line and the bundle thickens behind it. Hexagon-edge bridges start at both tracts and meet in the middle; tract and vein rings go inner first; the middle strands of a rope lead.
- Done in the arrival times, not in a new painting: `collagen-tau.ts` gives each pixel the time of its nearest strand (R septa, G tracts, B vein); `plate.ts` reads them for all three (the analytic tract disc and vein front are gone). The painted collagen is raster-identical to before (`collagen-paint.ts` shares one bundle list between the painter and the times).
- Area still follows the slider as approved above: the tract, septa and vein area tables (`growth.ts`) were re-measured against these times (`tests/helpers/strand-areas.ts`, `tests/fibrosis-staging.test.ts` checks area at every slider position).
- Under a bundle's body the earliest strand wins (no stipple where bundles cross); collagen stays under every vessel.
- Rejected: A (a front sweeping along the bundle, a soft fade at its edge: still a fade), B (fibres appearing at random places), C (thickening only, no reach).

## Normal stroma under a stain (Mohammad, 2 Dec 2026, on the stain critique: "thin very slight is OK")
A healthy lobule under H&E, the Trichrome or the Reticulin shows the normal liver's connective tissue: a slight portal tract collagen and a thin central vein rim (AASLD: "normal collagen deposition around the portal tracts", "minimal deposition around the central veins"). It is a place, not the fibrosis' growth: the tract's strands shown whole within the tract's reach round each triad (1.25 times its farthest vessel's outer edge, fading out from 0.75 of that) and the vein's strands in a rim from 1.0 to 1.22 of its radius, at 0.75 opacity times the stain's eased amount (`trichrome.ts` STROMA, STROMA_GLSL, read by the plate and by every vessel's backing). A first build used the fibrosis' early growth instead, whose reveal front drew partial concentric arcs round the venule (Mohammad, 2 Dec: "halo artefacts rather than stroma"); with no front there is no ring at any zoom. Fibrosis above it is unchanged (the larger shows) and Gross shows none. `tests/normal-stroma.test.ts`. The neighbouring lobules' tile is unchanged (no collagen colour without scar, tests/trichrome.test.ts).

## Fades into the lobule (Mohammad, 14 Dec 2026, on the notes' Sites Fig. 6: "Just fade into the lobule")
The plate fades its collagen out past the hexagon (`plate.ts` `hexOut`, `COLL_HEX_FADE` 0.16 of a radius): whole inside the lobule, gone just beyond its edge, so the tracts' outer bundles no longer float as ragged tan arcs on the ground. This replaces the "do not cut off at the hexagon" lines above for the part outside the hexagon; it is a smooth fade, never a cut.

**Except a tract's own collar (Mohammad, 17 Dec 2026, Sites 5 on his iPhone: "why hiding half the portal truss and fibrosis"; "at root"; "this issue is everywhere").** A tract stands on a hexagon corner, so two thirds of its collar lay past the edge and the fade above took them: the triad shot, which centres the camera on the tract, showed half of it, and so did every lobule view with a tract at a corner (Mac, iPad, iPhone). The fade now spares each corner's disc: whole out to the collar's reach (`collagen-edge.ts` `COLL_TRACT_REACH`, 0.23 of a radius), easing away by 1.2 times it (`plate.ts` `tractKeep`, twin `collagenKeep`). Septa, spurs and every other bundle past the hexagon still fade as he ruled on 14 Dec. `tests/collagen-tract-whole.test.ts`.

**In print, the cut keeps the collar (Mohammad, 17 Dec 2026, Treatment Fig. 16: "the fibrosis looks like shit (the cropping").** The notes cut a lobule figure to its strong ink and so chopped the pale collar and its fibre ends. The picture now shows the collar by its hue (`wrap.ts` `collagenHue`, `bakedAlpha` `keep`), whole with its own soft fade; the stage's wash and streaks still go to paper. `tests/figure-ground.test.ts`.

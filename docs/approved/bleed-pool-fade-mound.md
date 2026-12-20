# Bleed pool fade and mound (4 Dec 2026)

Approved look: **B + C** of `/mnt/project-files/bleed-pool-mock/` (fade-sheet.png row B, stream-sheet.png row C). Mohammad picked "B+C" on 4 Dec at 10:43 AM ET.
His words: "make the end of the blood towards the duodenum fade out", and "the blood is not truly spilling in the pool so the immersion is lost". Then: "the blood from the varix is actually OUTSIDE the stomach; fix so it's inside".

Traits (keep every one):
- Fade (B): the pool's strength is 1 up to figure x 712 and falls to 0 at x 560 along a smootherstep (152 units). It reads the figure's own x (the box's x), in the stomach and the duodenum alike. Opacity falls to zero, never to black. `pool-level.ts` POOL_FADE_START / POOL_FADE_END, `organ-shader.ts` poolFadeAt.
- The wet film on the wall above the waterline goes with the pool's strength, so it never ends as a line.
- Mound (C): where the stream lands the surface stands up 7 units (half that at an ooze), a gaussian 14 wide, eased with the bleed's ripples (`moundHeight`). A pale foam skin lies on the crest (17 wide, 0.7). The ripples stand 1.4x taller (RIPPLE_AMP 2.24).
- The stream ends in the crest and runs on 14 units under it, thinning to nothing (a taper, never a cut); the flat dark lens is gone where the mound stands (`jet.ts` crestAt, tailK, `bleed.ts` SINK).
- Inside the stomach: the stream's centre keeps 7 from the wall in the esophagus, easing to 14 over 70 units below the cardia (it was 5 and 9: the centre line was inside but the body, up to 5.6 wide, hung over the edge). Splash margin 14.

Rejected: fade A (112 units) and C (slanted); stream A (plunge and one ring) and B (three rings).
Replaced: the funnel's pool share `stomachShare` (33 units of the tube's arc) as the pool's gate; the flat lens.
Tests: `tests/pool-fade-mound.test.ts`, `tests/bleed-in-lumen.test.ts`.

## Inside the stomach (4 Dec, 4:54 PM, his words: "Draw it INSIDE!!!!")
- The stream and the pool are seen THROUGH the stomach wall, never in front of it. The stream's depth is the lumen's middle (lumen.ts `streamZ`, between the back and front wall), it is drawn before the stomach's fills, and the wall's wash is opened along the stream's own screen silhouette (jet.ts `RUN`, organ-shader.ts `poolRun`/`poolWin`, window constants in pool-level.ts).
- Rejected: stream drawn in front of the wall plus a standoff (floated over the stomach when the camera turned); opening the wash in the wall's own coordinates (misaligned under yaw).
- Test: tests/stream-inside.test.ts, tests/bleed-in-lumen.test.ts.

## Landing and ink (4 Dec, 5:30 PM, his words: "it's missing the target", "a black outline on the stream")
- The mound is laid by the box the stomach is DRAWN in (layer.ts paintPool), the same space the stream lands in; the old flat figure's box put it 16% (22 units) off the tip.
- The stream's last 110 units ease onto the wall the pool is painted on (stream-fit.ts `streamDepth` landY), so a turned or tilted camera moves the tip and the mound together.
- The stream's ink is the blood's red at 0.42, never black (bleed.ts `INK_BLOOD`).
- Fade stays B (712 to 560, smootherstep), checked beside fade-sheet row B.

## Vein crossing the landing (4 Dec, 5:43 PM, his pick "Vein shows through blood")
- Every vessel is drawn over the organs, so a vein hid the stream's end. The stream's last 110 units are drawn again in the vessels' pass at half strength (bleed.ts `GHOST_K` 0.5, `GHOST_SPAN`), strongest at the landing, gone by 110 units above it; the vein stays on top but the blood reads through it. Rejected: moving the landing sideways (the splenic vein runs 3 units from it at low fill); blood fully over the vein.

## Round stream (4 Dec, capture review of 94f3447, item 5)
- The stream's section had 7 sides and a drop had two rings, so the stream read as a faceted rod, its drops as square chips and its start as a hexagonal cap. Now 14 sides (jet.ts JET_RAD), drops 14 round with 4 rings (BLOB_LON, BLOB_RINGS). Path, width, colours and ink unchanged. The triangle budget is 3000 (about 2700 now).

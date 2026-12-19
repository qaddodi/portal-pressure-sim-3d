# PSVD venule junction blended: no straight seam where the wall meets Disse

Logged: 18 Dec 2026 10:01 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after the one-vessel rebuild (1b63fd1) a straight vertical seam stood at the junction: the venule's wall cut square to the green Disse and the blood colour stepped from the venule's to the sinusoid's on the same line.
**Fix:** Root cause: the wall's colour, its rise out of Disse, the microvilli, collagen, Disse albumin and the blood colour all followed the 6 µm funnel. They now follow `blendShare` (`sinusoid/inlet.ts` `BLEND`, 22 µm across the throat):
the wall rises out of Disse in Disse's colour and turns to its own across the throat, the villi shorten over the same run, and the blood colour (`shapeC` in `sinusoid-shape.ts`, used by `cel3d.ts`) blends from 25 to 15 across the narrowing. The lumen's shape still follows the funnel.
Frames: `/mnt/project-files/psvd-inlet-rebuild-19dec/blended/`.
**To test:** Porto-sinusoidal vascular disorder, Sinusoid view: no straight edge at the junction; the wall fades into Disse and the blood colour fades across the throat. `node --test tests/scene-sinusoid-layout.test.ts tests/sinusoid-shape.test.ts`.

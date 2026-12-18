# psvd portal venule per tract

Logged: 18 Dec 2026 1:05 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the Lobule drew every portal venule full and round for PSVD ("the portal venules narrow and disappear" showed the widest venule in the app). No per-tract state, no muscular wall.
**Fix:** `tissueOf` reads `params.psvd` and `params.nrh` as `psvdU` and `nrhU` (the only place; 0 when absent). `lobule/tract-venule.ts` gives each of the six tracts a stable id, lumen, wall and muscle flag (about four abnormal, two spared, one with no lumen, muscle in some narrowed tracts only; the framed tract is narrowed and muscular). The lumen narrows about its own centre on the GPU (`TRACT` in cel3d.ts), a muscle and a collagen wall disc keep the outer contour, and the stain key has Smooth muscle beside Collagen. Nothing reaches the solver. Shows once the engine's `psvd` lands; until then `psvdU` is 0 and the lobule is as before.
**To test:** `node --test tests/lobule-tract-venule.test.ts`. On a device, after the engine pin carries `psvd`: NCPH talk, "What narrows the portal venules" slide, then the trichrome slide.

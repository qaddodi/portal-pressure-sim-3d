# sinusoid-portal-inlet

Logged: 18 Dec 2026 2:51 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the Sinusoid view had no portal-venule inlet, and in PSVD its lumen narrowed about 9% (PSVD dilates patchily).
**Fix:** a terminal venule (inlet.ts) with a narrowed lumen, wall with lining and nuclei, the far-wall band and edge shade of the sinusoid tube, funnel into the first channel; cells and beads thin through it and stop when closed. Lumen now follows `psvdU` (patchy dilatation); the pressure drop printed is the two modeled nodes only; no fenestrae claim. `SinusoidView.setTract` is ready for the tract thread. It shows only while `psvdU` is above 0 (the engine setting is not pinned yet).
**To test:** `node --test tests/scene-lobule-model.test.ts tests/scene-sinusoid-layout.test.ts tests/scene-sinusoid-captions.test.ts`; renders in /mnt/project-files/psvd-nrh-18dec/build/.

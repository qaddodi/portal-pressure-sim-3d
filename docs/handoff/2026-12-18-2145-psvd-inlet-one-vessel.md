# PSVD portal venule redrawn as one vessel with the sinusoid

Logged: 18 Dec 2026 9:45 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "the tube you grew for PSV is ABOVE like in z depth and NOT AT ALL at the same level or connected to the sinusoid"; "there is a band where things disappear and appear"; "it needs to be redone".
**Fix:** Root cause: the inlet was its own meshes lifted 7 µm over the cut plane, with its own traffic thinned at the taper. Replaced, not patched: the venule is now the sinusoid's own lumen and Disse moved upstream of the junction
(`sinusoid/inlet.ts` `inletGeom`, the same formula in `sinusoid-shape.ts` `SHAPE_VS_APPLY`), so trough, lining, Disse and plates are one set of meshes in one plane. The wall is a media band in Disse's place (`sinusoid3d.ts` `stepMedia`),
the lining has no pores there, and the narrowing sits on screen just before the junction (open venule, throat, sinusoid). Every cell and protein rides through; the stream speeds through the throat (`inletAlong`) and nothing is dropped or lifted.
The obliterated state and `setTract` (no callers) are gone. Sheet: `docs/approved/sinusoid-inlet.md`. Frames from five angles: `/mnt/project-files/psvd-nrh-18dec/build/onevessel-19dec/`.
**To test:** Porto-sinusoidal vascular disorder, Sinusoid view: the venule enters from the left, narrows, and is the sinusoid with no seam; red cells and protein pass through the throat with no gap. `node --test tests/scene-sinusoid-layout.test.ts tests/sinusoid-shape.test.ts`.

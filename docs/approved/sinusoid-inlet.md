# The portal venule's inlet in the Sinusoid view (his pick "draw the inlet", 18 Dec 2026)

Spec: `/mnt/project-files/psvd-nrh-18dec/proposal.md` (section 3 S2, section 5), mock 6. Built in `src/scene/sinusoid/inlet.ts` (the numbers), `micro3d/sinusoid3d.ts` `stepInlet` (wall, lumen, edges), `sinusoid/view.ts` (state, `setTract`), `lobule/model.ts` `sinusoidTargets` (`inl`, `inr`, `inOpen`).

## What it shows
- The last patent portal venule at the portal end (left, or top on a tall screen), a focal narrowing of its lumen inside a wall whose outer contour is kept, and the funnel into the first sinusoidal channel, in one frame.
- The lumen is the venule's resistance read as Poiseuille (radius ~ resistance^-1/4) from the engine's presinusoidal zone, shown only while the PSVD setting (`psvdU`) is up. Cirrhosis and schistosomiasis raise that zone too and do not draw it.
- The blood colour steps from the portal venule's to the sinusoid's across the inlet, under whichever lens is on. The name "Narrowed portal venule" (or "Obliterated", "Open") stands over its wall with the drop across the inlet beneath it, the portal venule node's pressure minus the sinusoid node's. Both are the model's own nodes; nothing is printed as a gradient measured inside the narrowed vessel.
- Particles keep inside the lumen. Through a narrowed lumen the stream thins (the lumen's share of the sinusoid's width keeps that share of the cells and the albumin) and across a closed inlet it stops; the sinusoid beyond the funnel is whole.
- A closed (obliterated) inlet has no lumen: the wall fills it and the first channel ends blind. A selected tract's state (`SinusoidView.setTract`: spared, narrowed, obliterated) overrides the model's when the Lobule says it.

## Lumen direction
PSVD dilates the sinusoids patchily and focally; it no longer narrows them. The sinusoidal factor stops narrowing the lumen as `psvdU` rises and a focal bulge opens at the stellate cell's place (negative pinch). No claim about fenestrae: they stay as the model has them.

## Not claimed
No fenestration finding, no measured local gradient on an obliterated vessel, no PSVD threshold. The wall's tone is a drawing choice (cell colour and collagen mixed), the inlet's place along the sinusoid is fixed in the tissue (µm), not measured.

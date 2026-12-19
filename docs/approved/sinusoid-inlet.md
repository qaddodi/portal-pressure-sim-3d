# The portal venule's inlet in the Sinusoid view (his pick "draw the inlet", 18 Dec 2026; rebuilt as one vessel, 19 Dec)

Spec: `/mnt/project-files/psvd-nrh-18dec/proposal.md` (section 3 S2, section 5), mock 6. His ruling 19 Dec: "the whole fucking thing" must be redone: the first build was a second tube lifted 7 µm over the sinusoid, not joined to it, and cells and protein vanished in a band at its taper.

## One vessel
- The inlet is not a part of its own. It is the sinusoid's own lumen half width H and Disse width D, moved upstream of the junction (`src/scene/sinusoid/inlet.ts` `inletGeom` on the CPU, the same formula in the vertex shader, `micro3d/sinusoid-shape.ts` `SHAPE_VS_APPLY`). The trough, the lining (endothelium, its nuclei and its cut), Disse and the plates are the same meshes, in the same plane, with the same shading, on both sides of the junction.
- Upstream of the funnel (`FUNNEL` µm before `xJ`) the lumen is the venule's: `patent` half width, narrowed over `xN` to the framed tract's lumen share (`lobule/tract-venule.ts`, tract 3: 0.45; drawn no narrower than `RN_MIN`, the shell's fitted range). Disse takes up the difference, so the plates never move and the outer contour is kept. The narrowing sits just before the junction, on screen in the fitted frame: left to right it reads open venule, throat, sinusoid.
- The venule's wall is its media in Disse's place (`sinusoid3d.ts` `stepMedia`): a solid band from the lining to the plates, its cut face level with the lining's cut, smooth-muscle nuclei and fibre lines on it. Where the vessel is sinusoid it lies under Disse's floor in Disse's colour, so it rises out of Disse over the funnel, its colour turning from Disse's to its own across the throat (`BLEND`, 22 µm, with the microvilli shortening over the same run), with no seam.
- The venule's lining has no fenestrae (pores and the albumin that crosses them go with `venuleShare`), no microvilli or collagen face it, and the stellate cell's process toward it stops short of the junction. The hepatic lymph's name stands over the sinusoid's Disse, past the junction (`names.ts`).
- The blood colour blends from the portal venule's to the sinusoid's across the throat over the same 22 µm (`BLEND`), under whichever lens is on (`uInletLumen`, `uInletTint`).

## The blood through it
- Every red cell and albumin bead in the lumen rides the same trough through the venule, the narrowing and the sinusoid: none is dropped, thinned or lifted. Through the narrowing the stream speeds up by the lumen's share (`inletAlong`: speed times width holds, so it reads as dense in the throat as in the venule), and the time it gains is given back upstream, deep in the ends' blur. A cell keeps whole inside the venule's lumen, never under its lining.
- Albumin in Disse goes as Disse ends in the venule's wall.

## Names and numbers
"Narrowed portal venule" (or "Open portal venule") stands over its wall with the drop across the inlet beneath it, the portal venule node's pressure minus the sinusoid node's (both the model's own nodes). Fenestrae and hepatic lymph read "not established" for PSVD (`lobule/model.ts` `sinusoidUnsettled`).

## Not claimed
No fenestration finding, no measured local gradient, no PSVD threshold, no obliterated inlet in this view (the framed tract is a narrowed one). The wall's tone is a drawing choice (cell colour and collagen mixed); the inlet's place along the sinusoid is fixed in the tissue (µm), not measured.

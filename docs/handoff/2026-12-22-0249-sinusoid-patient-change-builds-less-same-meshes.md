# Sinusoid: a patient change builds less, same meshes

Logged: 22 Dec 2026 2:49 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the last of the 13 set-aside tests, the frame cost walk. Changing patient in the Sinusoid rebuilt the venule's wall, the stellate cells with the basement membrane,
and the fenestrae's bores in one frame: 23.5 to 36.8 ms in the walk against ceilings of 28.8 and 27.6. His pick (22 Dec card): cheaper builds only, no spreading over frames, same picture.
**Fix:** the frame builds less and the meshes are byte for byte the same. Root cause: work asked for again and again inside one build. The venule wall's far side is now the near
side's vertices mirrored (`MeshBuilder.mirrorY`), not worked out twice; a band or strip asks for each edge once (the four membrane bands asked the inlet's shape for a width
sixteen times an x, now twice); the pores clear of a nucleus are looked up once and kept (`clearPores`); and every mesh is written to its buffers with the engine's own array copy
(`set`), not element by element inside a generator, which was 5 to 9 ms of that frame and helps every build in the app. `band` and `strip` moved to `sinusoid-wall.ts`.
Proof of the same mesh: nine parts hashed (stellate cells, their nuclei, membrane, bores, wall, its nuclei, its fibres, pore texture, collagen) over jumps and eases, old code against
new, identical. Walks, old against new on one container: Sinusoid worst frame 23.5 to 34.9 ms before and 16.8 to 23.1 now with the background made first; 28.3 and 36.8 before,
22.4 to 25.3 now with it not run.
Still open: the walk stays in `tests/quarantine.json` (date not moved). Two other parts sit at their ceilings with the old code and the new alike: `scene probes` while the TIPS
procedure or a Doppler opens (6.8 to 10.1 ms of 7.0) and `scene circuit` while the Circuit opens (5.0 to 7.9 of 6.0). Not measured on a phone.
**To test:** `node --test tests/micro3d-wall.test.ts tests/micro3d-sinusoid.test.ts tests/micro-slices.test.ts`; on a device, open the Sinusoid and change patient to PSVD and back:
the venule, the stellate cells and the fenestrae look as before.

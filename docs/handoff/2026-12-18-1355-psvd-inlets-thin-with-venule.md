# Portal venule inlets thin with their venule (18 Dec)

**Problem.** The per-tract venule narrowed or shut, but the white inlet branches still ran full width into it, so an obliterated venule was fed by full tubes.

**Fix.** Each inlet vertex now knows its tract, its tube's own centre line and how far along it is (`tract`, `tractIn`). The vertex shader thins the tube about its own axis by `inletScale(lumen)` (`tract-venule.ts`):
none when the venule is shut, thinner as it narrows, back to full width toward the sinusoid so the join stays whole. The ink line thins with it. Drawing only; no solver input.

**To test.** PSVD talk, Lobule, Trichrome or Gross: the obliterated tract (lower right) has no inlet branch, the narrowed ones thin ones, the spared ones full width. `node --test tests/lobule-tract-venule.test.ts`.

Pushed, not yet seen. Not rendered: H&E and Reticulin (same code path).

**Gate follow-up.** The tract-axis pass (`inletAxis` in `lobule3d.ts`) ended in a bare `yield`, a step of unknown size (`micro-slices.test.ts`); it now counts its vertices on the build meter and yields through the pace. The two ink source ratchets (`ink-clamp`, `ink-radius`) now expect `inkR * tractK + infl`, the radius as the shader thins it; the clamp itself is unchanged. `npm run pre-push`: 81 tests, 0 failed.

# frame-cost-walk-cold-code

Logged: 18 Dec 2026 10:14 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `tests/frame-cost-walk` (quarantined since 80de8410f) failed on a different row each run. Nearly every spike was the same cause: code met for the first time in a frame, run slowly by the engine until it is hot, and the loops sat in big functions, generators or objects whose shape changed at the first real use.
**Fix:** each cost made cheaper at its cause, no ceiling raised, nothing polled slower.
- Coil blend (`camera: scene shapes`): `reshapeLerp`'s loops are small functions (`lerpSpan`, `unitSpan`); a 60,000-float span was 15 ms, now 2 to 3.
- First ascites pool (`disease: fluid`): the warm steps were 13 and 9 ms, now 2 to 5 (gut edge rows and smoothing in slices, `laySteps` yields every 4 columns, the hull's column loop is a method `layColumn`); the warm lays the hull twice so the first real lay is hot; the liver's normals loops are rehearsed on scratch while the liver is held (`LiverShape.rehearseNormals`).
- Circuit opening: `morphInto` does the turn's cosine and sine once a course, `revOf` is remembered per turn.
- Doppler: the search options are one shape for the live probe and the rehearsal (`newOpt`: numbers start as fractions, so no field changes kind at the first real search); `prepare` also lays the drawing ahead. First real fit 8.8 to 3.7 ms.
**What is not fixed:** the cold first frame of a procedure's catheter `draw` (15 to 17 ms, tips, brto, bato in the not-run walk) and the probes row in the background-made walk are still near their ceilings and move run to run (6 to 13 ms vs 7). The walk's three-try rule absorbs it; if it goes red again it is those two.
**To test:** `node --test tests/frame-cost-walk.test.ts` alone (about 9 min; passed both walks on 18 Dec after these changes), `node --test tests/circuit-morph-landing.test.ts tests/b11-devices.test.ts tests/doppler-pin.test.ts`.

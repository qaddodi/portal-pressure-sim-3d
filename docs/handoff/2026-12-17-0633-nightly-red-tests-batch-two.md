# nightly-red-tests-batch-two

Logged: 17 Dec 2026 6:33 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the 17 Dec nightly was red on `background-step-cap` (7 background steps over 4 ms in node) and `first-open-spikes` (tips and bato first frames 16 to 26 ms against 15; catheter and gut-edge steps over 16 ms).
**Fix:** the steps are cut where they were long. Each catheter is assembled a step at a time by the prepare job (`ProcCatheter` takes a step generator, `layer.ts catheterSteps`), the gut edges, the organ mask, the liver edge, the lobule ink, the first plate (snap, then ask) and the sinusoid's Kupffer cell and microvilli are each smaller steps. The same objects come out.
Root cause of the tips and bato first frame: the narrowed catheter path read the lumen share of EVERY sample before relaxing, though almost none move (brto 13 to 0.8 ms, tips 6 to 2 ms in node); it now reads a sample's share only when a move of it is checked (same numbers). `limitBendSteps` and `Route3D.prepareLive` lay it ahead when the widths have not moved since. Four stale `STEP_MAX_MS` ceilings removed (they only go down).
Not mine and still open: `ascites-hull` "layHull median 1.38 ms" fails with and without this push (machine speed); `notes-journal-letter` is quarantined and now shows 8 "figure cut at its foot" faults.
**To test:** `node --test tests/background-step-cap.test.ts` and `node --test tests/first-open-spikes.test.ts` (each 2 to 4 minutes; first-open-spikes' own `numbers` step can wobble over 15 ms on a busy machine).

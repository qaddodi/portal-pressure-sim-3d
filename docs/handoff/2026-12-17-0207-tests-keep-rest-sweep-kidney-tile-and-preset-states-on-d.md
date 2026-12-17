# tests keep rest sweep kidney tile and preset states on disk

Logged: 17 Dec 2026 2:07 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** slides-rest-with-no-input stepped the live engine four times 1.6 s for each of about 400 slides every run (605 s CPU); kidney-tile and the 23 files that read `tests/b4-presets.ts` settled the same presets again in every process.
**Fix:** each deterministic engine run is kept on disk under the engine's code and its input (`tests/disk-memo.ts`); the judging (`atRest`, every assertion) still runs live on the kept readings. kidney-tile also settles each preset once per file. Alone, CPU s before to after: slides-rest 605 to 4.5 (warm; cold 188), kidney-tile 79 to 13, b4-presets 78 to 8. Cold cache costs what it did.
**To test:** `node --test tests/slides-rest-with-no-input.test.ts tests/kidney-tile.test.ts tests/b4-presets.test.ts` twice; `PPS_NO_MEMO=1` runs them live.

# frame-walk-out-of-quarantine

Logged: 17 Dec 2026 10:46 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `tests/frame-cost-walk.test.ts` was quarantined: the first ask of several caches ran inside one frame (ascites pool 36 ms, FibroScan edge mask 29 ms, stent build 23 ms, first scarred liver apply 8 ms plus `warm` overshooting its slice by 4 to 8 ms).
**Fix:** root cause is scheduling, not slow code: cold JIT and lazy caches paid in the frame that asked. Each is now a generator run about 2 ms a frame with the visual held back until ready (pool eases in; FibroScan waits for its mask;
`buildStentSteps` and `mergeTubesSteps` yield every 2 wires/paths; `LiverShape.warm` looks at the clock every 32 vertices, not 256, and `rehearse` runs the apply body on scratch while the liver is held). Captures still lay everything in one frame (`captureStillOn`). Entry removed from `tests/quarantine.json`; no ceiling raised.
**To test:** `node --test tests/frame-cost-walk.test.ts` (about 5 minutes; ahead and race both ok), `node --test tests/liver-*.test.ts tests/ascites-parity.test.ts`.

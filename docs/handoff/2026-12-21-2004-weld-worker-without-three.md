# weld worker without three

Logged: 21 Dec 2026 8:04 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `tests/worker-math.test.ts` was red at f34ae760: the weld worker's bundle carried three.
**Fix:** the worker loads `skin/fine-axis.ts`, which had gained `projectAxes` and three with it. That function now lives in `skin/axis-place.ts`, loaded only by the drawing. The drawing itself is unchanged.
**To test:** `node --test tests/worker-math.test.ts`.

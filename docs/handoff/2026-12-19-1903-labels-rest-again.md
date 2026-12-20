# Labels rest again: the figure stops redrawing at rest

Logged: 19 Dec 2026 7:03 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** since 1802cae (the shared label core) the Anatomy labels never let go of the clock: ?perf showed "asking for frames: labels" on 721 of 724 idle frames, so the figure redrew at 60 fps with nothing moving (found by the speed thread).
**Fix:** the root cause was a self-wake. The shared wall list (figure-walls.ts) made the Anatomy label layer listen to the callouts' claim, which that same layer writes in its own frame; each solve moved a leader by a pixel as the figure drifted, which woke the next solve, for ever. `onFigureWalls` now takes the walls a layer writes itself (`ANATOMY_OWN_WALLS`: the callouts and the probe labels) and never wakes it on them; every other wall still wakes it.
**To test:** open any Anatomy slide with `?perf`, touch nothing for 5 s: "asking for frames" no longer names labels. `node --test tests/caption-layer.test.ts` (the new case fails without the fix).

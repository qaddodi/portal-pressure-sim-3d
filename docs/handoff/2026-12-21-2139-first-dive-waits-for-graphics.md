# first dive waits for graphics

Logged: 21 Dec 2026 9:39 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "when i go to sinusoid or lobule first itme, the screen goes black until it loads then comes back." The held dive began once the view was built, before its shapes, pictures and pipelines were on the chip, so the first dive did that work mid-flight, in the dark part of the zoom (measured headless: 126 buffers, 21 pictures and 22 new draw states sent while flying).
**Fix:** `DrawAhead` (scene/materials/warm.ts) draws every mesh of the view once into a 1 x 1 target, one unfinished draw at a time, while the current picture is up with "Preparing…"; the dive starts only after that (scene/parts/micro.ts, `drawStep`). Measured after: 9 buffers (0 KB), 3 textures, 8 draw states mid-flight. The black itself was not reproduced headless.
**To test:** reload, then tap Sinusoid or Lobule at once. The current picture should stay until the zoom starts. `node --test tests/dive-never-black.test.ts tests/pipeline-warm.test.ts`

# label collisions non-core notes

Logged: 17 Dec 2026 9:52 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** review of the 31 non-core talks (kind A): names left on vessels and tissue in nearly every figure, an organ's caption ("RIGHT ATRIUM") across the catheter's rod. Names never printed over each other (0 in the proof); the placer's calm-spot search stopped 3 lines from where the app set a name, so any rod or tissue broader than that kept the name on it.
**Fix:** names-dom.ts clearNames: a name with a point looks a calm spot up to FAR_LINES (8) away, led back by its leader; an organ caption up to CAPTION_FAR_LINES (4) and, if still on a stroke, in two lines (capBreak, one word per line); where tissue fills every spot, the quietest clear one (RELIEF). Names on strokes by the proof's rule 4, six non-core talks: 85 -> 47; core 12 figures at 100 mm: 243 -> 95; names on names 0 before and after. Lobule hexagons still stand on tissue (all of it counts as ink).
**To test:** `node --test tests/notes-names-off-strokes.test.ts`; `npm run notes-pages -- --talks first-tap --pages 1,3 --device letter` (Fig. 1 atrium and stomach captions off the rod, Fig. 4 "Right atrium 3" clear of it).

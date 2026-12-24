# organ shading map redrawn on every bleed frame

Logged: 24 Dec 2026 2:40 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his iPhone ?perf on 3570e22b (variceal bleed talk): organ map drawn 1861 times, kept 222. On a resting bleed slide the see-through shading's copy of the
organs was drawn again on every frame only because the stomach pool's level, ripple and stream opening move.
**Fix:** those three values no longer count as a change of the map (`POOL_MOVING`, organ-veil/organ-map.ts); it is still drawn at least every `KEEP_MAX` frames. Headless on a
resting bleed slide: 2 map draws in 133 frames, every frame before. No iPhone timing. The organs' own picture is still drawn every bleed frame (the ripple shows in it).
**To test:** `node --test --test-force-exit tests/organ-map-keep.test.ts`.

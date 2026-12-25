# perf-split-moving-idle

Logged: 19 Dec 2026 4:19 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** ?perf gave one median for every drawn frame. On a phone most frames are ambient ones the clock spaces itself (15 a second), so that median said nothing about the slow motion frames (review 19 Dec, B-7, "median about 24 fps").
**Fix:** `clock.stats().split` (src/clock/frame-split.ts) tells frames at the display's rate (a hold or an ordinary ask) from ambient-only ones. ?perf prints two lines, each with its count, work median / p95 / worst and fps from frame-to-frame gaps; a gap counts only after a frame of the same kind. The old line stays. Perf instrumentation only: no scene, UI or look change.
**To test:** `node --test tests/perf-meter.test.ts`; on the phone open ?perf, orbit the figure, then Copy: the "moving frames" and "idle frames" lines are the two figures.

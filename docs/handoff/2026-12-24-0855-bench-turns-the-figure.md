# bench turns the figure

Logged: 24 Dec 2026 8:55 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** ?perf's Bench could not settle why his iPhone slows: it held the figure straight on (a third of a turn's triangles), its 5 s steps could miss the chip meter ("chip 0.0"), and nothing tried 30 a second.
**Fix:** Bench turns the figure itself, times each step 10 s, holds 30 frames a second for the first three steps, puts "as set" between each cost taken off, and asks the screen to stay on. About 2 minutes. Only ?perf changes.
**To test:** `node --test --test-force-exit tests/perf-meter.test.ts`. On a phone: open with `?perf`, tap Bench, leave it 2 minutes, then Copy.

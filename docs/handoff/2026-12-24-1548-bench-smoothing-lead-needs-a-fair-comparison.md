# bench smoothing lead needs a fair comparison

Logged: 24 Dec 2026 3:48 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his Bench showed smoothing off at 59 fps against 16, but the next "as set" run was still fast (46 fps), so it could not say whether the 4x samples are the cost.
His figure was at 1x for that run, so its fewer-pixels step changed nothing.
**Fix:** the Bench takes smoothing off twice, with runs as set around each, adds a step that only makes the drawing surface again (same settings), then pixels and triangles.
Twelve steps, about 2:45, with the step and time left on the panel.
**To test:** phone rested, `?perf` on a bleed slide, Reload if offered, Bench, wait for "Bench finished", Copy.

# bench could not separate sharpness smoothing and triangles

Logged: 24 Dec 2026 3:12 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** he asked "you sure this is the problem?" about drawing the figure softer. ?perf's Bench could not say: it had no step that took triangles away, its "post off"
step also took the canvas's depth away (shapes overlapped in the wrong order, so it cost something different), and its frame rate was the median gap's, which jumps by whole display ticks.
**Fix:** the Bench warms the phone first, then takes away in turn pixels (canvas 1x), edge smoothing (the 4x samples only) and triangles (the organs' lighter shapes), each between
two runs as set, counts the frames drawn, prints the canvas size, samples and triangles of each step and a verdict line for each.
**To test:** open the preview with `?perf` on a slide, Reload if it says a newer build is out, tap Bench, leave the phone alone for about two minutes, tap Copy.

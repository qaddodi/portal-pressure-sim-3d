# iphone load path routes organ files

Logged: 22 Dec 2026 9:16 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** iPhone loading held the splash about 3.7 s; one frame under it took 355 ms. He asked for a smaller first download with no change in quality.
**Fix:** every catheter path was laid inside the first frame, so the worker's job was done twice; it now waits for the worker. Vessel layout math runs about three times faster.
Organ files store normals as steps from a guess: the same bits back, first load 3,875 to 3,703 kB.
**To test:** reload on the phone with ?perf and compare "lift"; organs and catheters look as before.

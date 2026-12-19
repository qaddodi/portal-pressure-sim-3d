# field-tiles-ahead-scar-blend

Logged: 19 Dec 2026 10:26 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on his iPhone, entering the zoomed-out field and switching NRH to Cirrhosis were slow and snapped.
**Root cause:** the sharp tile depended on the patient's state, so it was painted only after the state changed: a press waited for the engine to settle through 3 states, then a worker paint of the new state, then a timed morph; and on entry nothing was painted until the patient arrived and the camera locked.
**Fix:** the nodular field is now two tiles per look and stain (scar none, scar whole), painted in two parallel workers as soon as the patient is nodular, and blended in the shader by the patient's own eased scar (`uScar`). A press repaints nothing and starts at once; the scar grows out from the shut tracts over 1.1 s, and back. Plain states keep the old single tile and its morph.
**Timing record (headless, SwiftShader, so a slow machine):** `/mnt/project-files/nrh-field-19dec/timing/transition-timeline-headless-swiftshader.txt` (uScar sampled every 100 ms from the press: it moves at the first sample and runs 0 to 1 with no repaint) and `morph-frames-iphone-reticulin-clock-x0.1.png`. Not measured on a device.
**Could still be wrong:** the first tile pair still paints when the patient arrives, so a very slow phone can show the quiet tile a moment on entry; the pair is asked twice when the stain arrives a moment after the patient (the older answer is dropped).
**To test:** NCPH nodules slides: enter from the slide before, press Cirrhosis and back. `node --test tests/field-worker.test.ts tests/lobule-field-dive.test.ts`.

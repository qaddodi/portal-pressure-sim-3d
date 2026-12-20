# notes-figures-one-still-check

Logged: 20 Dec 2026 12:08 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** each printed-notes figure spent about 0.5 s "setting the slide" before it was drawn (Ascites, headless: 18 s of setting for 29 figures). The ask was to jump each
figure straight to its settled state instead of waiting for animations. Measured: the eases already land in one frame in the capture (page time at 100x, capture still mode);
the time was the page being proven still twice. The model step checked stillness after its pin (5.0 s of the 18 s), then the settle step ran the same check again.
**Fix:** in the static apply (the notes' capture and the audit's fast capture) the model step no longer runs its own still check; the settle step that always follows does it once
(`modelWaitsStill`, held-slide.ts; the same reasoning the held-slide path already used). Ascites, headless: setting the slide 601 ms a figure to 522 ms (two runs each), about 2.3 s a talk.
No real GPU was available, so no device number.
**Found on the way (not fixed here):** the body-view figures' organ veil (organs softening the veins behind them, docs/approved/organ-veil.md) prints on or off by timing in both
the old and new timing: the scene says veil on (strength 1) at the draw, yet some runs print the veins solid. The preview's notes at 40fa47d print it off; the notes before that and
this change mostly print it on, which is the designed look. Tested and not the cause on their own: the first-use caches, upload, texture and program warm-ups.
The organ map's kept second buffer set and the uploader's re-send of its targets were leads that did not hold up on repeat.
**To test:** open any talk's notes (Ascites is a good one). Figures should come a little faster; the body figures should show the veins softened where organs lie over them.
`node --test tests/held-slide.test.ts`.

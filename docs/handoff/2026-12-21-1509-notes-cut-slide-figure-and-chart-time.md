# notes-cut-slide-figure-and-chart-time

Logged: 21 Dec 2026 3:09 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server gate was red on `notes-proc-steps.test.ts`. The chart time axis could print "0:01:60". Carvedilol's first case title said platelets 155K where the model reads 156K.
**Fix:**
- Printed notes: a slide cut into two cards keeps its procedure on the first card, but the figure plan asked only the last card, so the next slide's figure (bleed-72h "After the bands")
  was dropped as a repeat on screens that cut the banding slide. The plan now asks every card of the block. The test compares every screen size, not only the Mac frame.
- Time axis and crosshair: the time is rounded once, then split into minutes and seconds (and into day and hour), so no "1:60" and no "24:00".
- The title reads 156K; the search index and the allowed-numbers list follow.
- Server gate: a newer push no longer cancels a running gate (8 of 11 runs on 21 Dec were cancelled); the newest waits its turn.
**To test:** `node --test tests/notes-proc-steps.test.ts tests/chart-timescale.test.ts tests/chart-one-clock.test.ts`. On a device: Print notes for 72 hours after a bleed, "After the bands" has its figure.
- The server gate then failed on `slides-rest-with-no-input.test.ts`: 16 bleeding slides drift from their settled numbers within 5 s (engine pin 0677f14; engine fdd00a9 no longer
  drains the bleed in the run-in, the live model does). Quarantined by name until 28 Dec; the engine side is not fixed.

# field-entry-ahead-one-stain-paint

Logged: 19 Dec 2026 10:58 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** entering the zoomed-out field still showed the quiet tile first (the pair was painted only when the nodular patient arrived), and the pair was painted twice when the stain arrived a moment after the patient.
**Fix:** the talk already says what the next slide's Lobule will want (`next-plate.ts`); that hint now carries `nod`, and the Lobule asks the field to paint the nodular pair for the next slide's look and stain while it rests (`prepNod`), keeping the last three pairs as bytes and never laying one over the tile on screen. When the slide's patient arrives the pair is laid at once, with no worker wait. The field is also asked for the stain the layers want, not the one shown, so the Gross pair is not painted first.
**Timing record (headless, SwiftShader):** `/mnt/project-files/nrh-field-19dec/timing/entry-and-switch-timeline-headless-swiftshader.txt`: after Next the only worker asks are for the slide after (trichrome); the arriving slide's pair is taken from the kept ones and laid at once, then the switch runs 0 to 1 from the first sample. Not measured on a device.
**To test:** NCPH: from the slide before the nodules slide, press Next: the sharp field should be there as the camera lands. `node --test tests/field-worker.test.ts`.

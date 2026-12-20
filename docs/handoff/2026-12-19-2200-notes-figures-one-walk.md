# Notes figures drawn in one walk; slow notes tests back under the limit

Logged: 19 Dec 2026 10:00 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his words: "make it load hopefully even faster". The wide views' figures (Anatomy across the stage) were a second walk in the figure frame, which opened the talk and prepared its states again (7 to 11 s headless). Three notes test files (notes-wrap, notes-wide-grow, notes-side-head) took 110 to 136 s and were quarantined.
**Fix:** one walk: the frame draws the Mac-size figures, asks the page to make it wide (`size`/`sized`, protocol.ts), and draws the wide ones without opening the talk again. Ascites headless: figures 192 s to 155 s, the same 32 figures. Tests: the test page model keeps each height until something under it changes (notes-wrap 108 s to 72 s); side-head and wide-grow check their page rules on the first full laying (`layTalk(..., { once })`, 133 s to 13 s, 120 s to 18 s). Quarantine entries removed.
**To test:** Print notes on a talk you have not printed on this device (Ascites): it reaches "Laying out the notes" sooner. `node --test tests/notes-figures-mounts.test.ts`.

# Comments no longer lean on "the original"

Logged: 19 Dec 2026 10:03 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the 2D retirement swapped "2D" for "the original" in about 3,800 comments, so each one still pointed at the retired app (owner, 19 Dec: retire it completely).
**Fix:** each comment now states its rule on its own (what the code does and why), across 1,220 files of src, tests, scripts and docs. Comment and test-name text only; no behaviour changed.
The guard in `tests/no-sibling-checkout.test.ts` now also fails a comment that says "the original" or "original's" (strings, regexes and quoted words are not comments and stay free).
Two tests that matched the old header words follow them (`tests/b3-copy.test.ts`, `tests/deck-phone-chrome.test.ts`).
**To test:** `node --test tests/no-sibling-checkout.test.ts`. On a device nothing should look different.

**Also in this push (review C-7):** the label controller's frame (`src/scene/labels/controller.ts` tick) is cut into named steps: trackDots, keptExtras, dropUnwanted, trackCatheter, pace, solveAtRest, stepFades, drawOut.
The same code in the same order; no behaviour change (all 648 label tests pass; `tests/label-restyle.test.ts` reads the fader step's new return line).
**To test (C-7):** labels in Anatomy behave as before: turn, pinch and stop, they settle; a catheter's cards ride the tip.

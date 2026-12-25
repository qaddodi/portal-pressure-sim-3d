# before after page

Logged: 22 Dec 2026 9:06 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** he wants one page of only the slides a push made look different, before and after, and no push may wait for it (22 Dec).
**Fix:** `npm run before-after` (`scripts/before-after/`, `docs/before-after.md`), run after a push and never by it: the snapshot tool's stills of every slide of the deployed preview against the last run's and against main's, published as one private page. Nothing in the app, the gate or the workflows changed.
**To test:** open the Before and after page from the project; swipe, tap a picture to flip.

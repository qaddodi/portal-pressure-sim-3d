# tiles2d eus pv tile

Logged: 18 Dec 2026 1:07 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** my push e1c921353 added a portal vein tile to the NCPH EUS slide and tests/tiles-2d.test.ts (a deep test the pre-push gate did not run) failed on it ("ncph/eus: which tiles").
**Fix:** the tile is named in that test's list of tiles the owner added beyond the 2D slide (ADDED_TILES, ncph/eus: pv), the same list the other added tiles are in. No app code changed.
**To test:** `node --test tests/tiles-2d.test.ts`.

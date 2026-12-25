# two server checks

Logged: 25 Dec 2026 12:41 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** server check red on fffe1f3f: `no-pop` (a node's `.remove()` had moved to a new file, card-recs.ts) and `charts-legible` (it read the painter's source, which now returns first for a leaving card).
**Fix:** `takeOut` is back in figure-cards.ts; the legible test calls the painter instead of reading it. Nothing changes on screen.
**To test:** `node --test tests/no-pop.test.ts tests/charts-legible.test.ts`.

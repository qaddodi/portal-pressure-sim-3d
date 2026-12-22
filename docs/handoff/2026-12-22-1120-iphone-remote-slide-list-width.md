# iphone remote slide list width

Logged: 22 Dec 2026 11:20 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the merge thread found tests/css-cascade.test.ts failing on the iPhone remote's slide list (`.rm-sheet`): a new element stretched by left and right with width auto.
**Fix:** the sheet is `left: 0; width: 100%`, the same size on screen. Nothing added to the allowed list.
**To test:** `node --test --test-force-exit tests/css-cascade.test.ts`.

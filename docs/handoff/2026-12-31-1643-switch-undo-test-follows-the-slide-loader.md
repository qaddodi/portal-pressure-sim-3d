# switch undo test follows the slide loader

Logged: 31 Dec 2026 4:43 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `switch-undo` test 53 failed: the slide loader now passes `isCurrent` beside `as: 'quiet'`.
**Fix:** the test matches the call as written; the app is unchanged.
**To test:** `node --test tests/switch-undo.test.ts`.

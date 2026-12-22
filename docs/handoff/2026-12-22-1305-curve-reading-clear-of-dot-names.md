# curve-reading-clear-of-dot-names

Logged: 22 Dec 2026 1:05 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server check went red: on a desktop card 420 wide, the large reading on a one-line curve stood over the dot name "Compensated".
**Fix:** the reading's block now treats another word or dot as taken, and goes further off before it covers one (`curve/solo.ts`). Before, a near spot with one overlap beat a clear spot farther away.
**To test:** `node --test tests/chart-content-in-box.test.ts`

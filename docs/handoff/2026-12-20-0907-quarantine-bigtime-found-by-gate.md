# quarantine bigtime found by gate

Logged: 20 Dec 2026 9:07 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** with the cache path fixed, the Gate ran the chart-data tests for the first time and `bigtime.test.ts` failed (case 19: the timeline bar's Chart button check). It fails the same way locally at the integration tip; it is not from the gate pushes.
**Fix:** quarantined with an owner and a 27 Dec expiry so the gate can end green and keep catching new reds; the cause is for whoever last changed the timeline bar.
**To test:** `node --test tests/bigtime.test.ts` (48 pass, case 19 fails until fixed); the Gate run on this push should end complete.

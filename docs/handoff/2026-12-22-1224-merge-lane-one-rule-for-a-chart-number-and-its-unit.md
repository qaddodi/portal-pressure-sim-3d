# merge lane one rule for a chart number and its unit

Logged: 22 Dec 2026 12:24 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the new one-line chart re-decided on its own when a unit sits tight against its number, so the one-rule test failed on the combined build.
**Fix:** it asks `tightUnit` and `withUnit` in `charts/fmt.ts` like every other chart. Same text on screen.
**To test:** `node --test tests/capture-94f3447-defects.test.ts`.

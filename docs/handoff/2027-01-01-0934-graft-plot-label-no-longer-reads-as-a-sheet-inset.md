# graft plot label no longer reads as a sheet inset

Logged: 1 Jan 2027 9:34 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server check failed on `sheet-one-half`: the graft plot's 'Nothing done' label sat at `left: 15%`, which the test keeps for the sheet column.
**Fix:** the label sits at 14% of the plot. It is a place inside a chart, not a sheet inset.
**To test:** `node --test tests/sheet-one-half.test.ts`.

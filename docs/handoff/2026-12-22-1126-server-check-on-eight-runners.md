# server check on eight runners

Logged: 22 Dec 2026 11:26 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the first fuller server run on the preview (6ea0b33a, a 251-file batch) took 21 minutes on four runners, and `slides-rest-with-no-input.test.ts` (18 minutes from a cold cache) timed out in it.
**Fix:** eight runners, and a file over 420 s on a runner (`GIANT_SECONDS`) runs there only when the change touches it: today that is slides-rest, lapse-starts-everywhere and variant-state, named in the run's summary.
**To test:** the next Gate run under Actions: about 8 minutes or less. No change in the app.

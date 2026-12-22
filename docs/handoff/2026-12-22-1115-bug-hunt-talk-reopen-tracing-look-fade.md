# Bug hunt: talk reopen, pressure tracing, look fade

Logged: 22 Dec 2026 11:15 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (1) A talk reopened while the person's patient was still being put back showed that patient under its slide. (2) A measurement slide showed a leftover tracing
at step 1, or "Ready" at step 5 of 5 after Back. (3) Turning the screen during a change of look raised an error.
**Fix:** the old talk's restore stops once a newer talk has the figure, and the new one keeps the person's patient to give back. The tracing follows where the
slide's procedure stands. An aborted view transition is no longer an unhandled rejection.
**To test:** `node --test tests/talk-start-newest-wins.test.ts tests/reading-tool-sleeps.test.ts tests/look-glide.test.ts`

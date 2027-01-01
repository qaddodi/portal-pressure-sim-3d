# The loading screen is back to how it was before e024212a

Logged: 1 Jan 2027 12:25 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "Loading screen sucks now? Cuz it doesn't blend nicely cleanly fade when the figure appears. You ruined it. The filling of the veins loading also sucks." (1 Jan, on e024212a)
**Fix:** e024212a reverted whole: cover script, its test and the sheet line. What in it caused each complaint is not yet known; mocks before any rebuild.
**To test:** `node --test tests/boot-splash.test.ts`.

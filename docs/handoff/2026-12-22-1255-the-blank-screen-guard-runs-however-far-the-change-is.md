# the blank screen guard runs however far the change is

Logged: 22 Dec 2026 12:55 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `app-boundary.test.ts` (the app's error screens, loaded in node) was red on the server (88ee4eeb) after two local pushes had passed without running it.
**Fix:** root cause: it is 7 imports from the changed file, and tests more than one link away share a 150 s budget, so it was named "NOT RUN" and left out. It now runs whenever a change reaches it at all (`ANY_DEPTH`, `scripts/pre-push-select.mjs`), locally and on the server.
**To test:** `node --test tests/pre-push-select.test.ts`.

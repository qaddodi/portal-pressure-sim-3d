# curve warm test

Logged: 24 Dec 2026 11:43 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Server check red on 233535b9: `tool-card-stable` read for `warmCurve(tl as never`, a cast the typed chart settings removed.
**Fix:** the test reads the call as it now is. No app code changed.
**To test:** `node --test tests/tool-card-stable.test.ts`.

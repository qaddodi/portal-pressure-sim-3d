# speed guard counts what the worker holds

Logged: 22 Dec 2026 11:24 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the speed guard stopped a batch for 4 MB more "whole app": the new loading screen's launch pictures, which the worker never holds (a device takes one).
**Fix:** the guard's whole-app size leaves out the files the worker never fetches (`isFallback`, scripts/pwa.mjs).
**To test:** `node --test tests/speed-guard.test.ts`

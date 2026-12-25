# teaching-content-sources-and-check

Logged: 24 Dec 2026 10:50 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** 22 facts had no source check, ascites facts named the Korean guideline first, printed-note entries copied slide words, and nothing linted the teaching words.
**Fix:** every fact has a check record (source checks by Claude, no clinician); AASLD 2021 is named where it says the same; 102 copies removed (paper unchanged); `scripts/content-check.mjs` runs in pre-push and fails only new findings.
**To test:** `node scripts/content-check.mjs --all`; `node --test tests/clinical-source.test.ts`.

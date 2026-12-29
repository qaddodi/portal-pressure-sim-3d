# printed trial means counted as typed

Logged: 29 Dec 2026 2:40 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server check went red on `paper-pressures-whole.test.ts`: the printed CSPH limit note says 14.7 and 14.8 mmHg (two published trial means), read as unrounded readings.
**Fix:** the test only. The note's numbers come from the facts table, so the test now counts them as typed quotes (his 14 Dec pick: published numbers print as typed). The note dates from 26 Dec; the test was not selected until a later change touched what it imports.
**To test:** `node --test tests/paper-pressures-whole.test.ts`.

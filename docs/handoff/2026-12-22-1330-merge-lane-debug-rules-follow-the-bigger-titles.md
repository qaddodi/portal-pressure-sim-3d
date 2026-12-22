# merge lane debug rules follow the bigger titles

Logged: 22 Dec 2026 1:30 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the debug limits test still held the old slide-title size, and `docs/debug.md` was behind, after the bigger card titles.
**Fix:** the test holds 1.458, the number in `docs/approved/slide-titles.md`, and the tables are written again from the code.
**To test:** `node --test tests/debug-core.test.ts tests/debug-doc.test.ts`.

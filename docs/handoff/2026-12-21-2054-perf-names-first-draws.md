# perf names first draws

Logged: 21 Dec 2026 8:54 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his iPhone report at f34ae760 has a 496 ms gap on entering the Lobule, with no main-thread block and "3 first draws", which names nothing.
**Fix:** `?perf` names the programs a frame drew for the first time (the first 8), so the next report says which. Nothing drawn changes, and the pause itself is not fixed.
**To test:** `node --test tests/perf-meter.test.ts`.

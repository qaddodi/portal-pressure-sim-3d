# perf meter self check

Logged: 22 Dec 2026 9:24 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a phone that was not hot (his words) read slow in ?perf. In WebKit each fence the meter makes, and each read of it, is a round trip to the GPU process; the meter read every 2 ms. Its chip times may be partly its own doing, and Safari signals a frame's fences together and late, so "chip busy 77%" is not to be trusted yet. Not proven.
**Fix:** none yet, a measurement. The meter now looks 3 s of every 10 and rests (no fence, no read) the rest; ?perf sets frame to frame at the display's rate "while it looks" beside "while it rests" and says what its own calls took.
**To test:** open ?perf, use the app a minute, Copy: the "does the meter slow the page?" line. `node --test tests/perf-meter.test.ts`.

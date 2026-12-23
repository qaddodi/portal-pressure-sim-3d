# perf says when the figure slowed

Logged: 22 Dec 2026 10:18 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his ninth iPhone ?perf (ddb249b4, black) read 14 figure frames a second against 20 the build before, the chip 64 ms against 18.
Timing the same view locally: the same work a frame in both builds and in the black and light looks, so neither is the cause; the report could not say when it slowed.
**Fix:** ?perf now prints the wait from one figure frame to the next for each ten seconds of the session, so a phone that slowed reads apart from one slow all along.
The figure itself is unchanged. The cause of the slow chip is still open (heat, power saving or other load on the phone are not visible to the page).
**To test:** `node --test tests/perf-meter.test.ts`. In a ?perf report read "figure frames through the session".

# the figure rest test waits for the liver to be laid

Logged: 22 Dec 2026 2:05 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `rest-frames.test.ts` failed on one server run of 0fdad48d and passed the other (169 frames asked while paused).
**Fix:** root cause: the scarred liver is laid a few ms of real time a frame (`scene/organs/layer.ts`), so a loaded runner was still laying it after the 10 s the test allows. The test now lays it first; what it asserts is unchanged. The app is not changed.
**To test:** `node --test tests/rest-frames.test.ts`.

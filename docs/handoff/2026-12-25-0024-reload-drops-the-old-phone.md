# reload drops the old phone

Logged: 25 Dec 2026 12:24 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the app says "To use a different one, reload this page", but after a reload the old phone came back by itself and kept the talk. Also, a phone already on the talk that was told another had it showed "Reconnecting…" for good.
**Fix:** the computer keeps which phone had the talk across a reload (`createSeat(before)`). That phone still comes back by itself; once he shows the code again (button or R), a different phone takes over and the old one is told. The phone's `drop()` now lets go of the line before hanging up, so "lost" no longer overwrites the computer's refusal. Only visible change: after a reload the code card can be shown although the old phone is connected.
**To test:** pair a phone, reload the computer, press R, scan with a second phone: the second runs the talk, the first says "Another phone is running this talk". `node --test --test-force-exit tests/remote-lecture.test.ts`. Run headless with two phone pages and a stand-in for the meeting service; not yet on real devices.

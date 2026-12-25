# remove phone on the talk remote

Logged: 25 Dec 2026 4:10 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** nothing on the computer said a phone was in, and the only way to change phones was a reload (mock A, approved 25 Dec).
**Fix:** R with a phone in shows which kind it is, when it joined, Remove phone and Hide. Remove phone gives the code a new key, tells the phone it was removed (also one that slept through it) and shows the new code. The seat is now kept over a reload until removed (`createSeat`), so the 25 Dec reload takeover is gone: after a reload only the same phone comes back.
**To test:** pair a phone, press R, Remove phone, scan the new code with another. `node --test --test-force-exit tests/remote-lecture.test.ts`. Run headless with up to three phone pages and a stand-in for the meeting service; not yet on real devices.

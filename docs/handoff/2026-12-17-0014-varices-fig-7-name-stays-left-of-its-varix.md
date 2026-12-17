# Varices Fig. 7 name stays left of its varix

Logged: 17 Dec 2026 12:14 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it). Status: pushed, not yet seen

**Problem:** on Varices p5 Fig. 7 "Varices 26 +17 vs healthy" was stacked in two lines on top of the varix vessels (the voids thread's before/after picture).
**Fix:** the cause was mine: my lobule push added a second trigger to names-dom.ts `settleMeets` (a one-line name whose far end is 6 lines from its point is set in two lines beside the point). It meant the Sites Fig. 8 venule, but it fired on any long name standing left of its point with a leader, and the two-line form stood on the vessels. 72155968a (circulation thread) had already taken the trigger out at 05:00 UTC while I was rebasing; this push pins Varices Fig. 7 with a test. Only a name nearer another name's point than its own is set again round its own point (`ownPlace`).
**To test:** `node --test tests/notes-names-own-structure.test.ts` (new case on varices/burst); `npm run notes-pages -- --talks varices --pages 5 --device letter --out <dir>`. Sites Fig. 8's venule name is back as it stood before the lobule push (one line over the hub); Fig. 10 keeps the fix.

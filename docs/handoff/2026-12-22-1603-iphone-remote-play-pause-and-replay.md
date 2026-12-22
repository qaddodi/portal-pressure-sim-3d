# iphone remote play pause and replay

Logged: 22 Dec 2026 4:03 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "Do all" to the list of phone remote ideas, one of which: play, pause and replay the time-lapses and procedures.
**Fix:** the iPhone remote has a button on slides that play something. A time-lapse can be paused (the model, the day counter and the landing all wait), resumed and played again from its start. A procedure's button does what its card's round button does.
**To test:** on the iPhone go to a time-lapse slide (the kidney talk, "Off diuretics, ascites full"), tap Pause, Resume, then Replay when it ends. On a procedure slide tap Play or Next step. `node --test --test-force-exit tests/remote-lecture.test.ts`

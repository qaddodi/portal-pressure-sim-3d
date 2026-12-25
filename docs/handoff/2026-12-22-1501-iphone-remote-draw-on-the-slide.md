# iphone remote draw on the slide

Logged: 22 Dec 2026 3:01 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** third of the phone controls he asked for: draw on the slide with a finger, cleared when the talk moves on.
**Fix:** "Draw" on the phone gives one finger a red pen; the strokes show on the computer and on the phone's picture; Erase, Next or Back clears them.
**To test:** tap Draw, draw on the picture, look at the computer. `node --test tests/remote-lecture.test.ts`.

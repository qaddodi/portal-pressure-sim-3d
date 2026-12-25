# iphone remote slide list with small pictures

Logged: 22 Dec 2026 4:39 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "Do all" to the list of phone remote ideas, one of which: jump to any slide from a list of small pictures, for questions at the end.
**Fix:** the iPhone's Slides list shows each slide's last picture from the big screen, kept on the phone. A slide not yet on screen has its number and title only; nothing is drawn ahead or downloaded.
**To test:** run a few slides, then tap Slides on the iPhone and tap a picture. `node --test --test-force-exit tests/remote-lecture.test.ts`

# finish-label-last-slide

Logged: 19 Dec 2026 5:29 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on a talk's last slide Next still looked like Next, and each way of going forward (button, arrow key, clicker, swipe, notes window) decided for itself what happens at the end; a stray swipe ended the talk.
**Fix:** one `advance()` (`src/ui/cards/advance.ts`) is the only Next. At the last stop the button cross-fades in place to a check mark (the word Finish under it on Mac and wide iPad, no width change). A press or key finishes; a swipe first eases the cards back, a second within 4 s finishes. Sheet: `docs/approved/finish-next.md`.
**To test:** open any talk, go to its last slide: the Next arrow becomes a check. Swipe once: the cards bump back. Swipe again: the talk ends. Press the check or the right arrow: it ends at once.

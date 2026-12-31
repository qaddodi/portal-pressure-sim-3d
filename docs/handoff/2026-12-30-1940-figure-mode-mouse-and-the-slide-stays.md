# figure mode mouse and the slide stays

Logged: 30 Dec 2026 7:40 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "V should also allow mouse controls of the figure just like usual, including touchpad like zoom touch stuff; and doesn't go to next slide until i disable it with V again".
**Fix:** In figure mode the mouse, trackpad and touch move the figure as in free play, and nothing leaves the slide until V (or Esc, Done): the store refuses every slide change (`figureKeeps`), whoever asks.
A slide's own steps still play. Sheet: docs/approved/figure-mode.md.
**To test:** `node --test tests/figure-mode.test.ts`. In a talk press V, drag and pinch the figure, then Space or a swipe: the slide stays.

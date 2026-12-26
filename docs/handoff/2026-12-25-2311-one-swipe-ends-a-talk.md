# one swipe ends a talk

Logged: 25 Dec 2026 11:11 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on a talk's closing quick check, the first swipe sprang back ("I always have to swipe twice").
**Fix:** that was the 19 Dec guard in `cards/advance.ts`: a first swipe past the end only armed the finish. One swipe now ends the talk, as a press does, in every talk.
**To test:** open any talk, go to its last card (the quick check), swipe left once: the talk closes.

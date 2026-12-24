# samples not stored

Logged: 24 Dec 2026 11:28 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his iPhone slows under steady redraw (Bench 24 Dec: held at 30 a second it still fell to 22).
**Fix:** after the frame's last resolve the 4x colour, depth and stencil samples are invalidated, so the phone need not write them out; three does this only for one headset's browser. Same pictures. The gain on an iPhone is unmeasured and likely small.
**To test:** `node --test tests/post-aa.test.ts`. On a phone: the figure looks the same, turning and at rest.

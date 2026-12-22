# First-visit algorithm gets its own slide

Logged: 22 Dec 2026 11:28 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on a short Mac window the Stiffness first-visit algorithm and its case's words stood on each other. Carvedilol's first-visit slide did the same. His pick: "sure", a slide of its own.
**Fix:** the screen-cut generator never tried words-first for a case slide. A path chart now takes the slide after the words. Wording unchanged; printed notes unchanged.
**To test:** on a 1440 x 780 window, Stiffness slide 10 then Next, and Carvedilol slide 2 then Next. `node --test tests/screen-cuts.test.ts`.

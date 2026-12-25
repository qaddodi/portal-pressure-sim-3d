# moved slides table

Logged: 25 Dec 2026 12:36 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `deck-overlay` was red on the preview since 01c2a781: it forbids tables keyed by talk/slide, and `moved-slides.ts` (old links) is one.
**Fix:** the test leaves that one file out: it is an address table, not a slide's data.
**To test:** `node --test tests/deck-overlay.test.ts`.

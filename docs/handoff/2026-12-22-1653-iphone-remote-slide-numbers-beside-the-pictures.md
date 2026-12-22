# iphone remote slide numbers beside the pictures

Logged: 22 Dec 2026 4:53 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the slide number sat on each small picture on its own filled chip, which the combined build's glass check refused.
**Fix:** the number stands beside the picture; nothing floats over it.
**To test:** `node --test --test-force-exit tests/glass.test.ts`; on the iPhone, open Slides.

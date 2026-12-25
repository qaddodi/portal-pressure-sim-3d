# stall test stub

Logged: 24 Dec 2026 2:25 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Server check red on 3570e22b: `scene-stall-rule` stubs the scene, and the frame part now reads `disease.bleed`.
**Fix:** the test's stand-in scene carries it. No app code changed.
**To test:** `node --test tests/scene-stall-rule.test.ts`.

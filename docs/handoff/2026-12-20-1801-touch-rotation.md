# touch rotation

Logged: 20 Dec 2026 6:01 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** The figure panned on drag and turned after a hold. Two fingers could tilt it.
**Fix:** The shared controller rotates on drag, pans after a stationary hold and follows the midpoint of two fingers while preserving pinch zoom.
**To test:** `node --test tests/scene-gesture-controller.test.ts tests/help-touch.test.ts`.

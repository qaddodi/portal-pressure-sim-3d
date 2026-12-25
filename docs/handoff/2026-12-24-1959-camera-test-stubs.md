# camera test stubs

Logged: 24 Dec 2026 7:59 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `scene-camera` and `scene-matrices-once` failed on 590d581c: their stand-in renderers had no `getContext`, which `dropSamples` now calls.
**Fix:** both stand-ins carry it. No app code changed; the real renderer always has it.
**To test:** `node --test tests/scene-camera.test.ts tests/scene-matrices-once.test.ts`.

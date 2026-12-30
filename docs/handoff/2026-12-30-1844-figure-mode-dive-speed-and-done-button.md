# figure mode dive speed and done button

Logged: 30 Dec 2026 6:44 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after figure mode, camera dives played far too fast and the Done button was under the tap size; the server check failed on four tests.
**Fix:** a comment tidy-up in `camera/rig.ts` had also removed `this.distNow = 0;` before the dive's zoom; restored. Done takes the full tap height and is listed as a plain action.
**To test:** `node --test tests/dive-speeds.test.ts tests/camera-one-owner.test.ts tests/capture-choosers.test.ts tests/tap-size.test.ts`.

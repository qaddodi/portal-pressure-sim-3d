# Sinusoid draws only what the screen shows

Logged: 22 Dec 2026 10:34 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the Sinusoid submitted about 770,000 triangles a frame with about 1 in 7 on screen (it is built 400 µm long), and shaded each pixel 2.2 times: the ground and the lumen were drawn first and painted over.
**Fix:** `micro3d/view-cull.ts` draws only the triangle runs and instanced copies inside the camera's window (240,000 to 330,000); the ground and lumens are drawn last (1.2 shades a pixel). Before and after captures match. The Lobule: nothing left to cut without changing its picture.
**To test:** `node --test tests/view-cull.test.ts`; on the phone, open Sinusoid, pan and pinch: nothing should be missing at the edges. Phone speed not measured.

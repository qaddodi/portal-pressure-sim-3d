# field-heat-dissolved-lobule

Logged: 19 Dec 2026 1:48 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "The phone becomes really hot and performance sucks" on the zoomed-out multi-lobule view (NRH and Cirrhosis slides, `lobule:field`).
**Fix:** root cause: under the wide field frame the 3D lobule is dissolved whole (`lobuleStays` = 0), yet `Lobule3D.update` still drew all ~550k of its triangles (every pixel discarded), stepped
its flow marks, and returned "moving", so the page ran ambient frames at 15 to 30 a second for ever; the hidden body's flow marks did the same, and the patient's engine drift kept easing `cur` toward `goal`.
Now a lobule dissolved whole hides its group and steps nothing (`gone`, lobule3d.ts), the flat view lands its eases at once under the field (view.ts), and the body's flow asks for no frame while the body is hidden (parts/frame.ts).
Measured on the real slide at rest (?perf, dev server, SwiftShader, 402x874): before 42 draw calls, 549k triangles, drawing every frame; after 3 draw calls, 4 triangles, "idle (nothing drawn)". No picture changes.
Guard: tests/lobule-field-dive.test.ts (fails without the fix).
**To test:** `node --test tests/lobule-field-dive.test.ts`; on the iPhone open the NCPH talk's "Are those nodules separated by scar?" slide, add `?perf`, and the strip should say idle at rest.

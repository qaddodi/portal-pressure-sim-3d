# organs kept and small charts

Logged: 25 Dec 2026 11:28 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** all 44 talks were walked at iPhone size in Safari's engine on a server. The slowest slides were all ones with a live tracing (HVPG, Doppler, FibroScan, vitals): 30 to 56 ms of page work
a frame, against about 10 on other slides. Two causes. The charts share one drawing surface as large as the phone's screen with four samples a pixel, and Safari's engine resolved all of it to hand over a
chart of any size. And a frame asked for by a chart, an instrument or an engine reading redrew every organ although nothing of them had changed (HVPG slide 10 redrew them in every frame at rest).
**Fix:** the surface has no samples of its own; charts are drawn in a sampled target as tall as they need and only their rows are resolved (`src/ui/charts/gl.ts`). The organs' kept picture stands whenever
the organ pass reads the same as a frame ago, whoever asked, and is kept again on the first still frame after a reading (`src/scene/organ-still.ts`, `src/scene/parts/render.ts`). No look changes.
**Trap:** WebKit hands over the picture BEFORE from a surface with neither samples nor `preserveDrawingBuffer`, so each chart would show the one before. Chromium does not show this.
**Proof:** charts, scope, stomach, Doppler and FibroScan pictures, old against new: identical in WebKit; in Chromium at most 1 step of 255 apart at edges. Kept organs against a whole redraw: no pixel
differs. HVPG slide 3 in WebKit: 33 ms of page work a frame to 13. Server readings, not his phone's.
**To test:** `node --test tests/charts-gl.test.ts tests/post-aa.test.ts tests/under-feedback.test.ts`.

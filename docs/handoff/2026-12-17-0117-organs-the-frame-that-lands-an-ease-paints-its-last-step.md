# Organs: the frame that lands an ease paints its last step

Logged: 17 Dec 2026 1:17 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after d69966545 the snapshot of Circulation slide 2 still came out grey in about a third of first runs. Found with a log: the organs' saturation eased from 0.15 to 1.00 in a frame well before the picture, yet the picture stayed grey. A frame that lands an ease returns "not moving" (Eased.to), and the organ layer repainted only when something moved, so that last step was never painted: the organs kept the colours of the frame before.
**Fix:** root cause in organs/layer.ts `update`: it compares the eased values before and after every frame, not only after a frame that lands at once, and repaints when they changed. A long frame (a hitch, the snapshot's fast clock) can no longer leave a lens's grey or a dim on screen. Slides 1 and 3 of Circulation (other lenses) now show the grey organs their lens asks for in every snapshot; they showed pink ones before, so earlier snapshot pictures of them had the wrong organ colour. Pinned in tests/b4-layers.test.ts (fails without the change).
**To test:** `node --test tests/b4-layers.test.ts`; `npm run snapshot -- --talk circulation --count 3 --device iphone`, repeated: the same colours every time.

# Snapshot: the organs land their lens colours before the picture

Logged: 17 Dec 2026 12:50 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `npm run snapshot` of Circulation slide 2 came out with grey organs in about half the runs and pink in the rest, with the same code (measured: 4 grey of 8 runs, pixel-identical within each colour). Slide 1 (blood origin) greys the organs; slide 2's pressure lens turns them back over 0.42 s, and the picture was drawn as the ease had barely started (saturation 0.15 of 1). The picture's "settle" counts a moving figure as decoration.
**Fix:** root cause: the snapshot lands the flow marks at once (`finishFlow`) but not the organs' and disease eases. It now lands them too, at the settle and again just before the commit draw (`landAtOnce`, `landEases`); the static capture already did this through `captureStillOn`. Learners' phones are not affected: their frames run the ease out. After the change 6 of 7 runs came out pink; one run (before the commit-time call was added) was still grey. Pinned in tests/b4-layers.test.ts (fails if landAtOnce does nothing).
**To test:** `node --test tests/b4-layers.test.ts`; `npm run snapshot -- --talk circulation --count 2 --device iphone` several times: slide 2's organs are pink every time.

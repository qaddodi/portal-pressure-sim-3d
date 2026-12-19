# Catheter tag search by cells; ?perf says when a browser signals a frame's fences together

Logged: 19 Dec 2026 12:58 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his iPhone ?perf (02f5defe): one 103 ms "LabelLayer place" frame, chip median 65 ms, all of it under "before this frame's draws". A tag's search (cath.ts placePills) tried up to 972 places and each asked all ~1,000 vessel bands: 8 to 14 ms in node, unsliced, in the frame. The "before" part is not a wait: parts after it read 0.0 at p95, so the browser signalled the frame's fences in one poll and the first part held the whole frame.
**Fix:** bands are filed by 24 px cell once, a place asks only its cells (same answer, tested against the full scan; node 8 to 14 ms down to 0.6). ?perf counts marked frames read in one poll and says so.
**To test:** `node --test tests/cath-tag-clear-of-wall.test.ts tests/perf-meter.test.ts`. On the phone: HVPG slide, wedge shown, ?perf "place" under 10 ms. Not seen; the 65 ms chip time itself is not explained.

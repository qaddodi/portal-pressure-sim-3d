# zone-backgrounds-square

Logged: 18 Dec 2026 11:04 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "the backgrounds should not have rounded rectangles; just normal rectangles" (the Prehepatic, Intrahepatic and Posthepatic tints behind the gut-to-heart pressure chart).
**Fix:** the profile chart cut its zone tints to a rounded plot and paper gave each tint a corner of its own. The zone rects now carry `square` (scene.ts), svg.ts draws them with no corner, and the profile no longer rounds its clip. The ladders' three zone tints (Sites 11 and the others) get the same. The fill under the line and the hatched RA block keep their corners (his 13 Dec rule stands for them). Narrows the 13 Dec rule for these tints only (docs/decisions.md).
**To test:** `node --test tests/charts-svg.test.ts tests/charts-ladder.test.ts`; open Print notes for HVPG, page 9, Fig. 16, or any ladder chart: the three tinted zones have square corners.

**Follow-up (same day, coordinator's call):** the fill under the line is square too (`square` on its bands in profile/frame.ts; svg.ts clips it with no corner), so it meets the square zones and the axis flush. Test: `tests/charts-svg.test.ts` (the zone case also checks the fill's clip has no `rx`).

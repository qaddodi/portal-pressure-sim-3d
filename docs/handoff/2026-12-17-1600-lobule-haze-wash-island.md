# Printed lobule: no brown haze round the hexagon

Logged: 17 Dec 2026 4:00 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his "wtf is this background stuff": Ascites notes p5 panel d (Budd-Chiari lobule) printed blurry brown-pink smudges radiating from every corner into the white page.
**Fix:** root cause was the island test (`wrap.ts islandSoft`). The neighbour tissue the app draws round the hexagon is a pale wash (ink 12-54 off the ground), wide enough to outweigh the drawing (share 0.54 against 0.6), so the figure was not cut to its shape and the wash only had its ground whitened. A lobule view (`view === 'lobule'`) now counts as an island when only wash lies outside its core (`WASH_INK` 64, `WASH_STRAY` 2% of firm ink); the cut, collar keep and fibre ends are unchanged. Units views (Portal, Acinus) keep their drawn neighbours: firm ink outside the core fails the test. Test: `tests/figure-ground.test.ts` "wide pale neighbour wash".
**To test:** `npm run notes-pages -- --talks ascites --pages 5 --device letter --out /tmp/x` (panel d clean), or Print notes of Ascites page 5.

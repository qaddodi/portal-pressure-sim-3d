# clean-look-on-the-two-line-graphs

Logged: 22 Dec 2026 9:51 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** he asked for a cleaner, more striking look for the pressure and flow charts, saw mocks, and said: "Lines over time, and pressure against flow; use A. otherwise NO CHANGES ok?"

**Fix:** look A on those two charts, on screen, on every slide that uses them.
- Lines over time: no panel, gridlines, y numbers or key. Each line's reading stands large beside where it ends, its name and unit under it (`flowtime/ends.ts`). Thicker lines; the start values stand by each start.
- Pressure against flow and the other parameter curves: no panel or gridlines, thicker lines. A one-line chart shows its case's reading large by its point (`curve/solo.ts`), and the header no longer repeats it.
- Unchanged: every other chart, card heights, and the printed notes (their frames compared identical before and after).
- Chart drawing code changed, so the baked chart data is made again.

**To test:** `?script=circuit&slideId=relation` (one line), any talk's `relation` slide, `?script=circuit&slideId=meal` (lines over time).
`node --test tests/charts-flowtime.test.ts tests/charts-curve.test.ts tests/flowtime-tween.test.ts tests/flowtime-heads-off-lines.test.ts`

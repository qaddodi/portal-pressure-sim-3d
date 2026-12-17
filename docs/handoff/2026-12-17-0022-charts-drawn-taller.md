# Charts drawn taller, their words kept (notes, kind C)

Logged: 17 Dec 2026 12:29 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it). Status: pushed, not yet seen

**Problem:** "figures should take up blank space when there isn't enough text". A chart in a column could only grow by being drawn at a narrower layout, which enlarges its words, and that stopped at the key line's size. His Sites p6 PDF had a gut-to-heart chart already at that cap, with blank under it.
**Fix:** each printed chart also carries itself drawn taller at its own layout width (1.15 to 2 times, never taller than it is wide), with its words kept. The page picks the tallest drawing that fits the column (`growTall`). Families take the asked height through `ChartCtx.paperH`. The profile (gut to heart) does now, by planning its plot at that height (`planOnPaper` atLeast). Other families draw as before and cost one extra render.
**To test:** Print notes, Sites p7: the gut-to-heart chart fills its column. `node --test tests/notes-tall-charts.test.ts`.

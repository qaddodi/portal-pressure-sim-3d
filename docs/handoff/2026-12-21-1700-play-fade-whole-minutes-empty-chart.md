# play-fade whole-minutes empty-chart

Logged: 21 Dec 2026 5:00 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his picks "do 3:1, 4:2, 6:1" on the 21 Dec mock sheets: the Play key's picture swapped in one frame; the Chart's minutes axis mixed "0:01:00", "2 min" and "Day 0 · 0:00"; an empty chart still drew its axis, live band and strip.
**Fix:** the key holds all its pictures and cross-fades (`SwapIcon`: transport bar, case bar, step rail). Under an hour inside one day the axis counts one clock in whole minutes, with no visit bead, and never names the day.
With no line chosen the plot, strip, scales and reading give way to "Nothing graphed" and What to graph (`bigtime/Empty.tsx`).
**To test:** tap Pause, then Play. Open Chart and wait two minutes. What to graph, Clear all, Chart.

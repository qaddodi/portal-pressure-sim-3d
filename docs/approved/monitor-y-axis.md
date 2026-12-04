# The pressure monitor keeps to its y axis (Mohammad, 4 Dec 2026)

**His words:** "Those monitor data card text and graphs should respect its left y axis" (iPhone 18 Pro, NCPH talk slide 9, EUS-PPG). On the card "where should the card's words start", his pick: **"At the axis line"**.

**Reference:** `/mnt/project-files/reviews/2026-12-04-monitor-y-axis/before-after-eus-iphone-axis-words.png` (before | after, mid result fade and result shown).

## Traits
- One y axis per monitor, `monitorAxis(w)` (`src/ui/tests/ir/monitor.ts`, `monitorAxisX` in the copied monitor): 4 px past the widest two-figure axis number's ink at the monitor's word size. It does not move as the scale changes.
- Every gridline begins on the axis. The axis numbers stand left of it (15 px in), as before.
- The graph stands right of it: the trace and its head (3 px clear), the drops, the level dashes, the joins, the target line, the time words.
- The header's words start on the axis: the monitor's reading word and the line beside it, and, on a slide's card, the card's own header (its title and readings row, `.pz-dh`), set in layout before the card is painted (`Monitor.tsx`, `headPad`). A header already right of the axis (a centred title) is left alone. The Tests pane's own head (Measure | TIPS) is not moved.
- The header line keeps the width and the form it had ("NEEDLE PRESSURE · mmHg" on an iPhone).
- The result's fade: the word that was fades out over the first half, the new one in over the second; the words beside them glide while the wider word is out of their way. No two header words ever stand on each other.

## Rejected
- The words at the axis numbers' left edge (the other option on his card).

## Built
4 Dec 2026. Test: `tests/monitor-y-axis.test.ts` (every script, HVPG catheter, seven sizes, every 20 ms).

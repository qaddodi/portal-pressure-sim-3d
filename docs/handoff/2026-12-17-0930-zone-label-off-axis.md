# zone-label-off-axis

Logged: 17 Dec 2026 9:30 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** in the printed notes a curve chart's zone name ("Response", Treatment Fig. 18 and its taller drawings) stood on the x axis. Pictures: /mnt/project-files/zone-label-axis-17dec/ (before, after).
**Fix:** two causes, both in the shared path. (1) `curve/frame.ts` offered the zone name only three rows above the axis; on a short chart the cut-off name "HVPG 5 mmHg" and the case's tick fill that foot, so no row was clear and the least-bad spot overlapped the cut-off's name. (2) `words-apart.ts` then parted the pair by the shortest step, which was straight down onto the axis. Now the zone name also tries rows every 0.1 line between those, inside the zone (under the zone's edge), and takes the first clear one; and `apartWords` never sets a word on a solid opaque straight rule (an axis) it was clear of. Of the 1977 printed chart drawings across all talks only the four Treatment relation ones changed. No engine, card or app-screen change (the frame code is shared with the app, and only this chart's label moved).
**To test:** `node --test tests/charts-words-apart.test.ts tests/notes-chart-labels.test.ts` (new cases: the axis guard; `wordOnAxis` over every picture of every talk, tall drawings included, failed before the fix). Real page: `npm run notes-pages -- --talks treatment --pages 10 --device letter --out DIR`, Fig. 18.

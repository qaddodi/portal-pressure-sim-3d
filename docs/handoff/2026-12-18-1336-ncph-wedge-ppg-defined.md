# ncph wedge ppg defined

Logged: 18 Dec 2026 1:36 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the wedge slide's words said "over the vena cava" while the chart beside them labelled the same bracket "PPG", so words and chart named one gradient two ways.
**Fix:** the line now says the portal vein reads {pv} and that over the vena cava that is a PPG of {ppg}, so the chart's bracket and the words agree and PPG is defined by its subtraction. The bracket label itself is the app-wide name (every talk, Tests card, notes), so it is left alone.
**To test:** NCPH talk, slide 3: the line and the red PPG bracket read the same number.

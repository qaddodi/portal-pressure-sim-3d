# Teaching card on top: Back and Next stay put

Logged: 22 Dec 2026 12:00 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem** (21 Dec): the bar stayed centred, so Back and Next slid sideways as the legend appeared or changed width. He left decisions overnight; the coordinator picked pinning them.

**Fix:** the buttons stand where the Pressure legend and the pill are centred as one and never move; other legends grow or shrink to their left. A slide with no legend shows the bar right of centre.

**To test:** step from the outline through a talk with the setting on.

# paper figure stent rule

Logged: 22 Dec 2026 9:32 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server gate failed Figure for a paper (278942ca): its pressures figure printed HVPG for a patient with a TIPS or a blocked hepatic vein, and `paper.css` sat outside a layer.
**Fix:** the printed line asks `hv-flag.ts`: a stented patient prints PSG, the healthy panel beside them PPG only; a blocked vein prints "HVPG not measurable". The sheet is in `@layer components`. Root cause: a new surface that asked neither rule.
**To test:** on a patient with a TIPS: Settings, Figure for a paper, Beside healthy and Pressures, Save figure.

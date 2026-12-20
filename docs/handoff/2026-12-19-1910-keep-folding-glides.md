# keep-folding-glides

Logged: 19 Dec 2026 7:10 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the 19 Dec review (I-13, G-7, E-8, G-18) asked for the folding animations to move by transform only.
**Fix:** nothing on screen changes. Measured headless: 24 menu groups folding while typing cost 40 ms of layout in all, under 1 ms a frame; the lag was style recalc from :has() rules (fixed in the push before). His ruling, recorded in docs/decisions.md: keep them.
**To test:** nothing to test; docs only.

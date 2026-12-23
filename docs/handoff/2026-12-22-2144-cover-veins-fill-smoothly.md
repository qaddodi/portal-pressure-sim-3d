# cover veins fill smoothly

Logged: 22 Dec 2026 9:44 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "the loading screen filling in the vessels looks segmented not nicely filling". The blood was 42 short pieces, each fading in on its own.
**Fix:** 9 windows lie along the veins and a soft front slides through each (transform only, so it keeps moving while the page is busy). Twigs start when the front reaches them; the vein walls are drawn again above the blood. First paint and launch pictures unchanged.
**To test:** reload and watch the veins fill. Chrome only so far, not Safari.

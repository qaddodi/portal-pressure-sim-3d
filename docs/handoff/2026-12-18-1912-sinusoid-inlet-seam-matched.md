# sinusoid-inlet-seam-matched

Logged: 18 Dec 2026 7:20 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "super rough transition in your capture still": comparing pixel columns either side of the junction, the inlet's lumen edge sat 4 px off the sinusoid's own, its dark lining line 2 px high and too dark, and the lumen's glow ran 3 rows long.
**Fix:** root cause was that the inlet was drawn to nominal widths, not to what the sinusoid's shell actually draws. The inlet's lumen now begins LIP inside the cut, the wall ends in the shell's own dark line and outer edge, and the glow is fitted to the sinusoid's; columns either side now differ by under 6 levels in the lumen.
**To test:** Sinusoid view, real PSVD patient, look along the junction on Mac and iPhone; only sub-pixel outline rows differ.

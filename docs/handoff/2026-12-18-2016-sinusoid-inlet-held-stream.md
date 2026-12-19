# sinusoid-inlet-held-stream

Logged: 18 Dec 2026 8:20 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "why are the blood cells and proteins disappearing between the constriction and the normal sinusoid?", plus a faint seam still at the junction's lining edge.
**Fix:** root cause: the share of beads that pass was read from the lumen's width at each x, so a bead stopped at the stenosis faded back in as the funnel widened and then went again. Now the keep is read at the narrowest lumen and held downstream, so a bead is either stopped at the stenosis or goes through whole, and none drops out in the taper (`inletFlux`, test updated). The wall's normals also flatten into the shell so its inner edge no longer lights darker.
**To test:** Sinusoid view, real PSVD patient: watch the funnel; cells and dots that pass the narrowing stay whole to the sinusoid, which is sparser than healthy by the lumen's share.

# bridge-mouth-over-wall

Logged: 18 Dec 2026 6:41 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Where the communication met the middle hepatic vein, the vein's wall line still ran across the mouth (the vein's rings are wider than the bridge, so its wall ink is only partly held back there), and the bridge's end left a lit-rim lobe on the tan slide.
**Fix:** The mouth rides 0.03 scene units toward the viewer and stops at 0.9 of the course, so its fill lies over the wall line and the end stays inside the vein's near half (bridge-vein.ts BRIDGE_LIFT, BRIDGE_END_T). A faint shading pad remains on the contrast slide.
**To test:** `node --test tests/anatomy-placed-devices.test.ts`; NCPH slides 8 to 10, join at the right.

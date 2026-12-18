# bridge-vein-both-sides-open

Logged: 18 Dec 2026 5:06 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** The hepatic vein communication still read as a seam where it meets the middle hepatic vein: the vein drew its outline straight across the mouth.
**Fix:** A vessel had only one weld mate, so the bridge saw the vein but the vein saw only its trunk. neighbour.ts `nbrMatesOf` now gives the middle vein the bridge as a second mate, so both sides open like any other branch.
The clot wall and the fade at the trunk (disease/host.ts) read only the vein's own ostium mate (`ostiumNeighbourAttr`), so they are unchanged.
**To test:** `node --test tests/anatomy-placed-devices.test.ts tests/junction-same-fade.test.ts`; NCPH slides 8 to 10, the join at the right.

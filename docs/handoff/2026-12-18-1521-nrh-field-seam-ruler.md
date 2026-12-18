# nrh-field-seam-ruler

Logged: 18 Dec 2026 3:21 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** faint horizontal seams at each lobule row in the NRH field. Root cause: the tract-to-tract line I drew along every lobule edge was a straight ruler on the horizontal edges (the ray starts there were already faded).
**Fix:** `field-nrh.ts`: those lines are now wandering S curves (random side offsets from the place seed), broken, lower alpha. Checked on a tile and in a full-size render at 2400 px.
**To test:** `node --test tests/lobule-field-dive.test.ts`; pictures in `/mnt/project-files/psvd-nrh-18dec/build/field-nrh-*.png` (forced nrh; real patient waits on engine PR 111).

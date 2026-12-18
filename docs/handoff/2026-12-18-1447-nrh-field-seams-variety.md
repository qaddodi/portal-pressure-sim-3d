# nrh-field-seams-variety

Logged: 18 Dec 2026 2:47 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the NRH field showed horizontal seams, and every nodule was the same size in the same place. Also two tests I turned red in aa4c510c6 (labels-ride, scene-lobule-view) were quarantined to me.
**Fix:** seams: the painter's random draws were seeded by lobule index, which differs between a tile and its repeat, so the tile edges disagreed; now seeded by place in the repeat (`canon`). Rays fade in from the lobule edge so two lobules' rays never end in a line. Nodules vary in size, stretch and drift from a fixed seed; thin tract-to-tract lines drawn. The two tests now expect the field camera and the names rule, and their quarantine entries are gone.
**To test:** `node --test tests/lobule-field-dive.test.ts tests/labels-ride.test.ts tests/scene-lobule-view.test.ts`. Pictures in `/mnt/project-files/psvd-nrh-18dec/build/` (forced nrh; the real nrh patient waits on engine PR 111).

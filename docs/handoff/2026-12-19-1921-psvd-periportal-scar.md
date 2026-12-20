# PSVD shows periportal scar in the lobule, lighter than schisto

Logged: 19 Dec 2026 7:21 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** since the engine's PSVD setting the lobule drew PSVD's portal tracts with almost no scar (tract area 0.00 in the spec test), against his 22 Nov cell "tract leads, lighter than schisto". He answered "PSVD yes" on 20 Dec.
**Fix:** `growGoal` takes the larger of the fibrosis slider and `PSVD_TRACT` (0.8) x `params.psvd` for the tract channel: PSVD reads a tract area of 0.80 against schisto's 0.91, no septa, nothing for the NRH preset (psvd 0.03). The spec's psvd row is `tract` again and decision 6 records his word. Picture: /mnt/project-files/talk-content-19dec/psvd-lobule-before-after.png (headless, trichrome).
**To test:** `node --test tests/fibrosis-growth.test.ts tests/pathology-spec.test.ts`; Lobule, Trichrome, patient PSVD.

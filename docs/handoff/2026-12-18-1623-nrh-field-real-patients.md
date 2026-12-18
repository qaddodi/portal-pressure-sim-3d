# nrh-field-real-patients

Logged: 18 Dec 2026 4:23 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** with the real nrh patient the field's nodules were faint, and a faint dash showed in Trichrome. Cause: the presets set nrh 0.8 (the engine's drawing upper end) and the painter scaled the lesion by nrh directly, so it never drew whole; the dash was an edge line with almost no bend.
**Fix:** `field-nrh.ts`: `NRH_FULL = 0.8` (nrh 0.8 draws the lesion whole); edge lines are always an S curve. Rendered from the real `nrh` and `psvd-nrh` presets (no forced nrh) and the cirrhosis preset beside.
**To test:** `node --test tests/lobule-field-dive.test.ts`; pictures in `/mnt/project-files/psvd-nrh-18dec/build/field-*.png`. No slide or button routes to `lobule:field` yet.

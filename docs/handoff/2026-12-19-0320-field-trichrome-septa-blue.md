# field-trichrome-septa-blue

Logged: 19 Dec 2026 3:20 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** judged against real histology (Masson trichrome: blue collagen, red cytoplasm, dark nuclei; NRH has no septa, cirrhosis has nodules walled by septa), the cirrhosis band read violet, not blue, at the app's scar level.
**Fix:** the band turns to collagen faster as the scar grows (`field-nrh.ts`, `sb`), so cirrhosis shows blue septa round red nodules and NRH a dark compressed band with blue only at the tracts. The app's own trichrome colours are unchanged.
**Checked (headless):** labelled iPhone and Mac frames in `/mnt/project-files/nrh-field-19dec/labelled/` (v3-*). Idle at rest (?perf: 3 draw calls, nobody asking for frames). Not seen on a device.
**To test:** NCPH "Where does the collagen lie on trichrome?": press Cirrhosis and back. `node --test tests/lobule-field-dive.test.ts`.

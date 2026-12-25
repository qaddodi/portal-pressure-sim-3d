# printed-notes-recipes

Logged: 22 Dec 2026 2:04 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the printed notes left more blank paper than his 16 Dec limits (`tests/notes-hole-ceiling.json`) in eight talks, and the check was set aside until 4 Jan (his 21 Dec card: keep the limits). Albumin's record was also out of date (real pages 3640 mm2 against 3004).

**Fix:** root cause: the page maker can find tighter pages, but only by trying far more layouts than its 15 s allowance lets it on a device. The search now runs ahead of time (`node scripts/notes-recipes.mjs <talk>`), its choices are kept in `src/ui/deck/notes-recipes.json` for nine talks, and the app lays that record in one pass. No wording changed and no limit rose. All nine measure within their limits on real Letter pages (Chromium, figures drawn afresh); the limits that could come down did; the check is off the set-aside list.

**To test:** on the preview, open a talk's Print notes (Presinusoidal portal hypertension, 18 pages; Portal vein thrombosis, 14) and look for large blank patches and for figures too small to read. `node --test tests/notes-real-blank.test.ts` checks the recorded pages.

**Could still be wrong:** Safari measures text a little differently, so an iPhone or iPad may miss a record and lay that sheet the old way (not tried). Three figures print smaller than before (NCPH pages 6 and 7, about 90 mm wide from 124; PVT page 6, 73 from 123), and the TIPS candidacy cover figure is 84 mm from 124. NCPH sets more words within 4 mm of a figure (40 from 20). After a deck's words change, run the recorder for that talk again and measure it.

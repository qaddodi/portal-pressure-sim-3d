# Printed notes: tighter recorded layouts for every talk

Logged: 24 Dec 2026 1:30 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after the notes were rewritten and 21 talks reshaped, recorded layouts and page records were stale, and 38 talks
left more blank paper than their limits (worst: half-empty pages in Measuring HVPG and PPG and the first 72 hours of a bleed).
**Fix:** all 44 talks laid and recorded again; 29 of the 43 with limits are still over (no limit changed). Two page-maker roots:
a trial layout of a sheet changed the pieces still to place, so the recorder's search could not be replayed; and a record that
lacked a talk's last sheets counted them as known, so it stayed stale. The test page model now reflects style and class.
**To test:** Print notes on any talk; or `node --test tests/notes-pages.test.ts`.
**Still open:** `tests/notes-real-blank.test.ts` stays set aside to 4 Jan. The spleen talk has no limit yet (23 blank patches, 3,306 mm2).
Last-page floors: seven talks came off `LAST_FILL_NOW`; outflow (33), kidney (12) and ascites (14) went on at today's share.

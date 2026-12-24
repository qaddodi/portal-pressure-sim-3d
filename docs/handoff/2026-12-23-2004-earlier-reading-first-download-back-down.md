# earlier reading first download back down

Logged: 23 Dec 2026 8:04 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server gate on c7125742 was red on two things from the earlier-reading push. The first download grew 46 kB (3,729 to 3,775 kB), and `ladder-for-tiles` failed on
Two lesions "together".
**Fix:** the figure's label link asked the data card's model (`src/ui/cards/tile-model.ts`) which earlier slide a change counts from, and that model brings the chart drawing with it. The rule is now a
light file of its own, `src/ui/cards/counts-from.ts`, read by the tiles, the teaching card and the labels; `tests/boot-entry.test.ts` keeps the card model out of the first download.
"together" compares with the slide before it, so it holds the Pressure colors on purpose: the test's "before" slide now has the held lens laid on, as it already had the controls.
**To test:** `node --test tests/boot-entry.test.ts tests/ladder-for-tiles.test.ts`, and `node scripts/speed-guard.mjs --base 3a3aec2c`. On the page: Treatment slide 2 to 5 reads as before.
**Still red, not from this:** `doppler-hv-waves` and `notes-journal-letter` (40 pages before and after; Prehepatic's differ by a few percent because its figures changed).

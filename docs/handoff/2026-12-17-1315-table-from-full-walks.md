# table-from-full-walks

Logged: 17 Dec 2026 1:15 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a full walk of all 43 decks on both iPhones (440 x 736 and 402 x 874) still found the last-resort zoom on the short phone for Albumin long and tap, Carvedilol low, Choose-treatment menu, Encephalopathy menu, Variceal bleed bridge and Gastric varices summary. The model passed them because the table's data-card heights were older than the page's (Albumin long 175 against 210, the menu 299 against 370, Variceal bleed bridge 288 against 319).
**Fix:** the table's inputs take the walked data card height where it is taller, for the slides the walk saw uncut or cut without a changed card; the table is made again: those slides are cut, the generator's list of slides no cut fits is empty on every class, and a summary table's words may come first with the table over the slides after (overlay.ts wordsFirst for `cardLast`). Walk after the change: both iPhones, the 18 decks it touches, no zoom.
**To test:** `node scripts/gen-screen-cuts.mjs --check`; Gastric varices summary on a short iPhone.

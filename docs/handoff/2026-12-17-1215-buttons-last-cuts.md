# buttons-last-cuts

Logged: 17 Dec 2026 12:15 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** with the table made honest, Ascites LVP, Tips-complete waist and Ascites Diuretics (short Mac) still had no cut: every part carries the compare row with the button's words (his pick of 17 Dec), so each part stood 354 px or more beside a card that left 297.
**Fix:** a last resort after the others: the buttons stand on the last part only (`buttonsLast`, overlay.ts, the generator tries it with and without the card-first cut). The table's list of slides no cut fits is now Landmark forest, Landmark predesci and Tips-complete reduce on a short iPhone only (the other thread's). The generator also throws now if a part's height is not a number.
**To test:** `node --test tests/screen-cuts.test.ts`; Ascites slide 7 (LVP) on a short iPhone.

# words-first-then-card-cuts

Logged: 17 Dec 2026 11:33 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a title and one sentence did not fit beside a tall card on an iPhone (Endoscopy "Red wale marks", Masld BMI, Day breath, Variceal bleed path and 12 more), and a sentence cut cannot go below one sentence, so the page zoomed the words down.
**Fix:** the split table may now end with a last part that holds the card with its title and no new sentence: the words first, then the card (screen-cuts `cardLast`, one more slide). Root cause: the table only cut between sentences, so a part could never be smaller than title plus one sentence. 16 slides on the short iPhone and 1 on the 18 Pro are cut; the generator's own list of slides no cut fits fell from 27 to 12 (short iPhone), 5 to 4 (iPhone), 12 to 7 (short Mac), 2 to 1 (Mac). Still zooming (not yet cut): question and procedure slides whose card plays with the first words (Tips-complete waist, Albumin tap, Ascites LVP, Tips-candidacy price), Kidney terli, three Landmark trials, Forest, Diuretics on a short Mac.
**To test:** open Endoscopy slide 3 on an iPhone: the words, then the scope card with its title. `node --test tests/screen-cuts.test.ts`.

# notes textbook voice all lectures

Logged: 23 Dec 2026 11:36 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the printed notes read badly because their paragraphs were speaker notes reworked by word-swap rules (his words, 22 Dec). He approved a physiology-textbook voice: "Do it. Every lecture".
**Fix:** the other 38 talks now have their own words for the printed notes (`src/decks/say/learner/<talk>.ts`). The slides and Presenter view keep theirs.
Added physiology names its published source. Sentences whose clinical meaning is in doubt were left as they are and are on a list for him.

**Also fixed, found by looking at the pages:**
- A slide that is cut into parts for a screen printed the talk's old words beside the new ones (23 sections, Ascites on the preview included). `learnerSlide` now gives a part of a slide that has its own words nothing more to say.
- A paragraph that opened with an abbreviation started in lower case, and an abbreviation inside another talk's quoted title was spelled out (`src/decks/say/glossary.ts`).
**Pages:** every talk's layout, first page, plan and real-page record were made again. Most talks now hold more blank patches than their ceiling (`tests/notes-hole-ceiling.json`). That test stays set aside to 4 January and no ceiling was raised.
**To test:** open any talk, print its Lecture notes and read two pages; or `node --test tests/notes-learner.test.ts tests/notes-glossary.test.ts tests/notes-no-repeats.test.ts`.
**Could still be wrong:** a few talks end on a nearly empty last page (Treating the cause, Preventing the next variceal bleed, One patient ten years, How we learned portal hypertension, Children with portal vein thrombosis). Safari was not tried.

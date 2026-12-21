# Case slides walked past their case card

Logged: 21 Dec 2026 1:17 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Landmark trials 6 (timolol / PREDESCI) was still cut at the bottom on a 1440 x 900 Mac. The per-screen split walk jumps forward to each stop and lands on a case slide's case card, so it never measured the slide's own words and data card, and the table never cut the 212 slides that open on a card.
**Fix:** the walk records the beat after the card too (`card-drift-probe.mjs --cases`, `beat` in each line); all six screens re-walked, `gen-screen-cuts.mjs --walks --merge`. Mac now cuts 17 more slides (one trial a part for Landmark 6). A test fails a case slide missing from any class's inputs. Still no cut for 14 on short screens (paper, path, scope cards).
**To test:** Mac 1440 x 900, Landmark trials slides 6 and 7 (each trial card whole), First paracentesis 3 to 13; `node --test tests/screen-cuts.test.ts`.

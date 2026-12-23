# The spleen talk: four server-check reds, and its open points checked against current guidance

Logged: 23 Dec 2026 4:46 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Two things in the new teaching talk "The spleen: stiffness, embolization and splenectomy" (id `spleen`).
1. After it reached the preview the server check was red on four tests. The embolization and splenectomy cards printed `{hvpg@procedure}` and `{hvpg}` as typed,
because a card prints a caveat without filling readings (lecture-export). `spleen/indications` was a tiles-only card (instrument-cards). Two titles needed three
lines on Mac and iPad landscape (title-two-lines). The confluence's name stood on a vessel on the Mac on slides 1, 11 and 16 (labels-everywhere, 58 against a budget of 57).
2. The notes' list of open clinical points (`spleen.needs.md`, 12 points) had not been checked against current guidance, and the vaccine schedule was read from copies.

**Fix:** 1. The two caveats say the fall is smaller without a reading (the tiles show the numbers). `spleen/indications` carries the flows instrument, as
gastric-varices/splenectomy does for the same claim. The titles are "Does partial splenic embolization lower portal pressure?" and "Why embolize the splenic
artery after some transplants?". The confluence's name is off the three slides. The screen-cut table was made again from an uncut walk of six screens.
2. Each point was looked up; the speaker notes and the printed notes now name what was found, and no card number changed:
- Vaccines: the entries match the CDC adult schedule read on cdc.gov (2025, revised 2 July 2025, amended 27 April 2026). The "2026 schedule" in the notes is the
  American Academy of Family Physicians' own; its asplenia entries are the same. The six facts now cite the CDC document and the card's rule line names it.
- Platelet drugs before a procedure: AASLD 2021 (full text read) and AGA 2021 advise against routine use, EASL 2022 case by case, ACG 2025 recommends them below 50K.
- Spleen stiffness on a beta-blocker: AASLD 2024 sees no role; a 2026 meta-analysis (Tambaki, 8 studies, 445 patients) gives an area of 0.79.
- Embolization for variceal bleeding: AASLD 2024 names splenic artery embolization only for isolated splenic vein thrombosis.
- Splenic artery aneurysm: EASL 2025 treats above 2 to 2.5 cm, the Society for Vascular Surgery 2020 above 3 cm (new fact `aneurysm.gt-3-cm`), AASLD 2021 says no
  size is agreed. All treat a woman who may become pregnant at any size, so the case stands.
- No guideline was found for the share of spleen to embolize or for anticoagulation after splenectomy; the notes already give the studies on both sides.

**To test:** `node --test tests/lecture-export.test.ts tests/instrument-cards.test.ts tests/title-two-lines.test.ts tests/labels-everywhere.test.ts tests/spleen.test.ts`.
On a device: The spleen, slide 8 and slide 11: the small line under the answer has no braces. Slide 14 has a bar "Through the liver or around it".

**Could still be wrong:** Two points need the owner's ruling and are unchanged on the cards: the aneurysm size the card shows (2 to 2.5 cm, EASL) against the US
3 cm, and whether the case keeps avatrombopag before ablation while US guidance is split. The Society for Vascular Surgery text was read in its guideline summary,
not the full paper. Printed notes: 16 Letter pages, 20 blank patches, still no blank-paper limit (handed to the thread that tightens the printed pages).
With the added sentences the last Letter page holds 44% of its page, under the 50% of rule L6 in `tests/notes-journal-letter.test.ts` (run by hand, 16 pass,
1 fail); the page-tightening thread lays this talk next.
The fact edit makes every talk's baked charts stale until the bake workflow runs.

# The spleen talk: the aneurysm size reads 2 to 3 cm, "at once" is out, and two more server reds are cleared

Logged: 23 Dec 2026 6:05 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** 1. The owner ruled on two cards (23 Dec): the size at which a splenic artery aneurysm is treated is shown as "2 to 3 cm, guidelines differ", and the
case keeps avatrombopag before ablation ("Keep it"). 2. His 23 Dec ruling on the notes (no "at once") had not reached this talk, which was written the same day.
3. The server check on 9274f34f was red on two tests about the talk: words-read-model (five typed numbers in questions and a vignette) and rule L6 of
notes-journal-letter (the last Letter page holds 44% of its page).

**Fix:** 1. New fact `aneurysm.gt-2-to-3-cm` (EASL 2025 above 2 to 2.5 cm, Society for Vascular Surgery 2020 above 3 cm) on the card row, which reads "A true
aneurysm larger than 2 to 3 cm, depending on the guideline". The speaker notes and printed notes already name each guideline. The case is unchanged.
2. "At once" is reworded on two cards, a summary row, the speaker notes and the printed notes ("immediately", "without delay", "Just after embolization").
3. The five numbers are not the slide patient's readings and are listed in `tests/words-numbers-allowed.json` with why (a patient of the question's own, the
aneurysm's size on CT, a study's cut-off). The talk is on `LAST_FILL_NOW` at 44%, as 15 other talks are: the page maker does not even out a short last page.
The screen-cut table (uncut walk of six screens; the aneurysm card is now cut in two on a 1440 x 900 screen) and the printed-notes records are made again.

**To test:** `node --test tests/words-read-model.test.ts tests/spleen.test.ts tests/clinical-facts.test.ts tests/screen-cuts.test.ts`, and by hand
`node --test tests/notes-journal-letter.test.ts` (13 minutes). On a device: The spleen, slide 17, fourth row of the card.

**Could still be wrong:** The last-page floor is a recorded shortfall, not a cure; the thread that tightens the printed pages lays this talk next. The Society for
Vascular Surgery text was read in its guideline summary. The fact edit makes every talk's baked charts stale until the bake workflow runs. The model's HVPG fall
after embolization and splenectomy is still far under the studies' (4% and 7% against 22% and 25%); the owner asked for model work, which starts in the engine.

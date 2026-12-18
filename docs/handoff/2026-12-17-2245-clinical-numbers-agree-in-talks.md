# Clinical numbers agree inside a talk

Logged: 17 Dec 2026 10:45 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the 18 Dec notes review found about 25 numbers that disagreed inside one talk: typed question numbers beside a different model reading (HVPG heart 21/20/19, same-gradient 140K), "another patient" questions that read as the slide's own, a print pair that said carvedilol lowered an HVPG measured before it, Treatment Figs 4 and 6 printing 16.6 to 14.5 under words that say 17 to 15, Albumin 12 "unchanged" under "falls", Day 6 resting readouts under a Valsalva.
**Fix:** words now read the model's token or say "another patient"; the trial chart prints whole on paper; a slide that changes nothing counts from its block start; a hold-to-strain slide prints no readout; the print pair is corrected. Figure-label items and albumin 0.4/0.5 wait for his ruling.
**To test:** `node --test tests/notes-readouts.test.ts tests/charts-trial.test.ts tests/words-read-model.test.ts`.

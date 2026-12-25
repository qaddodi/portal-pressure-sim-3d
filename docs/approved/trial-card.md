# Trial card (a landmark trial on a slide's data card, and the open trial in Tests › Trials)

Approved 3 Dec 2026: **D1** (owner: "Patients, Treatment, Outcome / I like D1, more mocks and variations", then "implement D1").
Reference: /mnt/project-files/reviews/2026-12-03-trial-cards/mocks/trial-cards-d1-variations.html, section "D1. As you liked it"
(the generator is the scratch `briefLayout` style D1; the built card draws the same texts and bars at the same places for PREDESCI, MACHT,
Early TIPS 2010 and HVPG-guided TIPS at the Mac and iPhone 440 widths: checked in node, 3 Dec 2026). Code: `trialLayout` in src/ui/charts/trial/model.ts;
words: each record's `card` in src/ui/charts/trial/trials.generated.ts; plan with every trial's four lines: /mnt/project-files/reviews/2026-12-03-trial-cards/PLAN.md.

Owner's words (3 Dec 2026): "Got to make clear what the intervention was! No difference in death MACHT. Of what??? What patients?? What intervention?";
"I want to be able to know what the trial shows better briefly, without so many wordiness"; "numbers more dramatic"; "Patients, Treatment, Outcome".

Traits:
- Three labelled lines, in his label words: **Patients** (who was enrolled), **Treatment** (what was given against what), **Outcome** (what was counted, and for how long).
  The label sits in its own column; on a card too narrow for that, over its words.
- Each arm's share **giant** (`trial.big`, 4.75 em, 1.9 times the old number), the arm's name over it, a **heavy bar** under it (1 em thick, the arm's colour on
  the 0 to 100% track). Side by side where every number and name fits its column; else one arm under the other at the same size (never smaller: CAVARLY's
  three arms, and decimal shares such as ATTIRE's 29.7% on an iPhone).
- A trial with no result per arm (MACHT) says its result large ("No difference"), then what it is about ("In complications or in death").
- The result in plain words with one number, in the card's title weight ("Fewer decompensated, mostly less ascites (hazard ratio 0.51)").
- On a slide, one line about the slide's patient, only when it can be answered: "This patient would qualify" (a tick) or "This patient would not qualify:
  HVPG 16.0" (a cross, with the patient's value for the first rule that keeps them out). When a rule cannot be checked, nothing is said.
- The foot: journal and year ("Lancet 2019"). Not in the Tests pane's open trial, which names its source itself.
- The header names the trial by its short name ("Early TIPS 2010"), so it stays one row (talk/tool-title.ts).

Rulings (3 Dec 2026):
- **No HVPG bar on a trial card** ("wtf is that HVPG bar in predesci I don't understand"). The slide's HVPG goes in the header row (Varices 9: HVPG, BP).
  The HVPG scale stays on the Treatment talk's beta-blocker slides, which have no trial.
- **Never mention "the model" on the cards** ("I don't like mentioning the model in those cards").
- Eligibility is judged on the patient before the trial's own treatment (tests/trial-fit-before-treatment.test.ts).
- "Hazard ratio" spelled out, never "HR" (the header's heart rate). CONFIRM says "Type 1 HRS (now HRS-AKI)".

Rejected (3 Dec 2026):
- X (one sentence about the patient at the foot) and Y (the trial's entry rules beside this patient): "too many words with no real teaching value".
- A, B, C (absolute difference per 100, number needed to treat, the previous card with more lines).
- P and Q (the four lines without the large numbers; P's label "Given" and "Counted" became "Treatment" and "Outcome").
- D2 (a heavy bar an arm with the share at its end), D3 (the absolute difference large over the bars).
- D1 variations a (bigger still), b (numbers in the arm's colour), c (standing columns), d ("vs" between the numbers): shown, D1 itself picked.
- The previous card (commit 83c1dd92): name and source line, endpoint, numbers at 2.5 em with keys and "n =", the effect line, the note, "Matches the modeled criteria" /
  "Cannot tell from the model" foot. Kept in git history only.

Tests: tests/charts-trial.test.ts (every record has the four lines, the card fits at 300 to 445 px on every look and device, no "model", no HVPG scale).

- 21 Dec 2026, his picks of mocks 45 and 65: a trial question card says the trial's approved lesson where its words were empty (every screen), and on a wide screen 820 px or taller the trial folds into that card (paper, arms with their counts, what was counted, result, patient, lesson, choice); shorter and narrower screens keep the data card. Code: `src/ui/cards/trial-merge.ts`.

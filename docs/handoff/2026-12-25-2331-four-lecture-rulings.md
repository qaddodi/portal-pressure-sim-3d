# four lecture rulings

Logged: 25 Dec 2026 11:31 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the lecture audit of 25 Dec found four places where a talk's teaching words did not match its source or its own patient, and the owner ruled on each on a card
(25 Dec, 9:55 PM ET; `docs/decisions.md`). This is medical teaching text for US physicians in a portal hypertension simulator; no model or engine code changed and the engine pin did not move.
1. Kidney talk, terlipressin for hepatorenal syndrome (HRS-AKI): the card led with Baveno VIII's infusion, not the dose a US physician can prescribe. Ruling: "US label first".
2. Variceal bleed talk: the first patient was given two units of red cells although after one unit his projected hemoglobin was already inside the 7 to 8 g/dL target the slide teaches. Ruling: "One unit only".
3. The patient with clinically significant portal hypertension (CSPH) reads an HVPG of 11.1 mmHg, milder than the patients of the trials the talks cite. Ruling: "Keep 11.1, say so plainly".
4. Ascites talk: the notes gave a thoracic duct flow of "8 to 20 L/day" with no source read. Ruling: "Drop the number".
**Fix:**
1. Kidney slide 9 (`kidney/terli`), its question, its speaker and printed notes, the say line and the talk's closing answer give the US label first: 0.85 mg IV every 6 hours, the boxed warning for
respiratory failure, not started while the oxygen saturation is under 90%; Baveno VIII's continuous infusion comes second. The Albumin and Treatment notes take the same order. Every figure is read from
the facts table (`terlipressin.label.*`), re-read against the FDA prescribing information for Terlivaz (revised June 2026, sections 2.2, 4 and the boxed warning). No fact changed.
2. `variceal-bleed/blood` gives no second unit (it holds the state after the first, `sameAs: 'oct'`), the flowsheet loses its "2 units" column, the summary its "Second unit" row, and the question is
reworded. As the app runs it he settles near 7.9 g/dL after one unit. The rows after it (banding, TIPS) are the model's readings for the new course: projected hemoglobin 8.4 where 8.8 stood.
3. A "Model limit" line, "This HVPG is below the trial patients' mean of 14.7 mmHg.", stands once in each of 12 talks, on the first slide that reads out his gradient (`src/decks/overlay/limits.ts`);
the printed notes name both trials. Two new facts hold the figures: 14.7 mmHg (Villanueva, Hepatology 2016, PMID 26422126) and 14.8 mmHg (PREDESCI placebo arm, Lancet 2019, PMID 30910320), each with
its quoted sentence in `src/clinical/signoff.json`. His card offered the line on every slide; once a talk is this build's choice because a caption line cuts a full card into two slides.
The Stiffness talk carries none: there the line cut one slide into four and a card grew after it showed. The patient's numbers did not move (HVPG 11.10, checked on the app as it runs).
4. `ascites/lymph` notes, speaker and printed, say the thoracic duct carries many times its normal flow in cirrhosis, with no figure.
**Also changed:** `src/decks/screen-cuts.generated.ts` was made again. The new line or the longer label words cut these cards into one more slide on some screens: `cause-treated/before` and
`where-resistance/a1` (Mac), `kidney/terli` (Mac and short phones), `day/fluid` (short phones). The table also changed for two slides this push did not touch (`ascites/fill`, `next-bleed/both`, Large text).
The facts table gained two facts, so every deck's chart bake is stale until the bake workflow runs.
**Tests that follow:** `hvpg-one-words` and `clinical-facts` now count a limit line as words of the one copy; `LAST_FILL_NOW` gains Kidney (its label paragraph spills the node-model plan
onto a ninth sheet holding 20%; Chromium lays the talk in 7 pages as before) and loses Varices and Two lesions, which now end past half a page.
**Not done:** the real-page blank record (`notes-real-blank`) was not re-measured. The older numbers path `src/decks/rw/numbers.ts` ignores `sameAs`, so `rw-numbers-3d.json` holds the bleed talk's `blood`
row with a second unit the app no longer gives (older than this push, not changed). The Ascites slide "What goes with a large-volume paracentesis?" is clipped by 22 px at Mac size in the headless walk, with the preview's own cut table too; this push changed no word of it.
**To test:** `node --test tests/hp-talk-words.test.ts tests/charts-vitals.test.ts tests/model-limits.test.ts tests/clinical-facts.test.ts tests/notes-textbook.test.ts`.

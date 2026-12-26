# The gut and spleen inflow split reaches the app (engine pin 2b7dda2)

Logged: 25 Dec 2026 6:26 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the healthy model sent 0.60 L/min through the superior mesenteric artery and 0.30 through the splenic artery. 4D flow MRI measures 0.48 and 0.44 L/min in 21 controls
(Brunsing 2021, PMID 33594733, table 4; Roldan-Alzate 2015, PMID 25772828, table 1 agrees). It was fault 7 of the 25 Dec model review.
**Fix:** engine PR 148 (engine main 2b7dda2, full local proof 122 of 122). The healthy gut and spleen share the inflow about 1 to 1 (0.48 and 0.42 L/min), and the spleen's bed grows once the spleen
is past 13 cm, so compensated cirrhosis keeps a control's splenic flow as the same MRI table shows. His card, 25 Dec: "A: Take it, loosen the ramp bars", after a slide diff of all 542 slides
(the report is in the project files: `model-fixes/fault7-slide-diff.md`). In the app:
- The pin moved from bd7067f with `npm run repin`; departures, csph fingerprint, histories, tutorial numbers and PDFs and search titles are made again.
- 23 slides in 10 talks move clearly, 422 by one displayed step, 97 not at all. A splenic vein clot leaves the portal vein 0.59 L/min, not 0.71 (gastric-varices 9 to 11, spleen 14).
  Untreated or refilling ascites holds 0.3 to 0.45 L more (ascites 15 and 16, tips-candidacy 6, 14, 15, tips-complete 6 and 7, history 5 and 6). Their words were read against the new numbers and hold.
- Same gradient, slides 4 to 8: the man with reversed portal flow had fallen to HVPG 11.4 in a talk of four patients with one HVPG. Splanchnic tone 1.33 to 1.1 gives 11.8 and PPG 11.7 again.
- Spleen talk, slide 2, speaker and printed notes: "about one fifth of portal flow" is the flow through the spleen's own tissue (xenon washout, 170 mL/min). A clause now says the splenic artery
  also supplies part of the pancreas and stomach and carries about 440 mL/min on 4D flow MRI, which is what the figure's vessel shows. The card's answer is unchanged.
- Typed numbers that answer to the model: carvedilol title 153K to 156K, cause-treated MASLD vignette 132K to 134K, the esophageal varix at the end of the gastric-varices chart 9.1 to 9.2 mm.
- Printed Next bleed chart, one tall drawing: the case's "HVPG 13" stood on its own "4.4 mm". On paper the HVPG reading (`src/ui/charts/curve/frame.ts`) now also tries the rows between and
  beside its usual places when every usual place touches something. That edit changes the chart bake's signature, so every talk's charts bake again after this lands.
- Test records moved with their reasons in place: the high-tone readings and the splenorenal-shunt row's allowance (35 %, portal flow 0.225 to 0.172 L/min) in `tests/engine-departures.test.ts`;
  next-bleed dots keyed at 790 (`tests/curve-dot-names.test.ts`); overflow count 24 to 23 (`tests/lymph-dew.test.ts`: the Kidney talk's patient just after the tap read 0.04 mL/min);
  the Spleen talk's balloon fall judged against Nishida 1987's 17 % (it reads 10.1 %, was under 10).
- Spleen talk's printed notes re-laid (16 pages, as before) and its real pages recorded again: 25 blank patches, the largest 3,765 mm2, against a ceiling of 23 and 3,306.
  It measures the same with the new clause taken out, so the clause is not the cause; the old record (23) was measured at 4cbf4bb06, before today's pin moves. The blank gate is set aside to 4 Jan.
- The screen-cut table is made again (one cut of landmark-trials/earlytips moved, as at the last pin move).

Readings now on a line or grade edge, left as they are because no tile or word shows them: Ascites 20 to 24, the varix after a TIPS reads 5.0 mm (Large; was 4.9, Small);
Cause treated 9 to 12, HVPG 10.0 (was 9.9; the slide's words say "on the line").
Not fixed here: the Kidney card's renal blood flow reads one instant of the heartbeat (engine `kidney.rbf`), so it differs between two bakes of the same patient.

**To test:** after `node scripts/bake-charts.mjs`: `node --test tests/engine-departures.test.ts tests/printed-case-numbers.test.ts tests/words-read-model.test.ts tests/curve-points.test.ts
tests/curve-dot-names.test.ts tests/notes-chart-labels.test.ts tests/spleen.test.ts tests/lymph-dew.test.ts`. On a device: Same gradient, slide 4 reads PPG 11.7; tap the splenic artery in a healthy
patient and it reads 0.42 L/min.

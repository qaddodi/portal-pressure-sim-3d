// The printed Lecture notes read as a textbook, never as a tour of the app (owner, 14 Dec 2026: "Need to review the content so it doesn't refer to a 'card' or something weird like that
// or a tile or whatever. The notes need to read like a medical textbook"). The talks' own words stay as they are on the slides and in the Presenter view, where the speaker stands beside the
// card, the tile and the button they name; the printed notes take the textbook wording here instead (handout.ts textbook()). Every clinical fact, number and citation is kept as written: only
// the wording that points at the app changes, or a sentence that only tells the speaker what to press goes.
//
// TEXTBOOK: each pair is the talk's own words (a whole sentence, or the part of one that points at the app) and the words the notes print in its place; '' leaves it out. The pairs match the
// words wherever they are written, so a slide copied into a script of your own prints the same. tests/notes-textbook.test.ts holds every pair to words a talk still has, and every printed
// word of every built-in talk to the textbook register (NOT_TEXTBOOK). APP_PHRASES is the general pass for words no pair covers (a script of your own): it drops a sentence that only tells
// the speaker what to press or ask, keeps the finding after "Tap X:", and turns a talk's cross-reference into a plain one.
import { isExaggerated } from '../exaggerated.ts';
import type { Deck, Slide } from '../schema.ts';
import { PLAIN, PLAIN_DROP } from './plain.ts';
import { PROSE, withPrintLimits } from './prose.ts';
import { spellOut } from './glossary.ts';
import { learnerSlide } from './learner.ts';

/** The talks' words and the notes' textbook words in their place, in the order they apply. */
export const TEXTBOOK: readonly (readonly [string, string])[] = [
  // "In this case": a textbook's case reads "in this patient"
  // (the parts of sentences that carry a clinical number: the number stays in the talk's own words, src/clinical/facts.ts, and only the words around it change)
  ['In this case the HVPG is {hvpg}', 'In this patient the HVPG is {hvpg}'],
  ['In this case the liver injury continues', 'In this patient the liver injury continues'],
  ['The serum albumin tile rises', 'The serum albumin rises'],
  ['; the card\'s', '; the drawn'],
  ['The slider increases the fibrosis, so the HVPG rises toward', 'As the fibrosis increases, the HVPG rises toward'],
  ['Drag Fibrosis to carry her through the chart: her LSM crosses', 'As fibrosis advances, her LSM crosses'],
  ['On the chart, body weight falls', 'In the graph, body weight falls'],
  ['The chart includes covered stents', 'The graph includes covered stents'],
  // Measuring HVPG and PPG
  // Inside the lobule
  [', and the “MASLD and portal hypertension” talk takes it up.', ' (see “MASLD and portal hypertension”).'],
  // Portal vein thrombosis
  ['Drag Clot size on the previous slide to see the Doppler change as the lumen narrows.', ''],
  [
    'In the model he responds to a beta-blocker less than most patients do, which the Carvedilol slide shows.',
    'He responds to a beta-blocker less than most patients do (see variceal prophylaxis before anticoagulation, below).',
  ],
  ['; the slides that follow are for a bland clot.', '; what follows concerns a bland clot.'],
  [' (the portal vein velocity tile reads it)', ''],
  ['Tap Pressure drop: a second, smaller drop appears at the thrombus, beside the larger sinusoidal one.', 'A second, smaller pressure drop lies at the thrombus, beside the larger sinusoidal one.'],
  ['The course on one chart', 'The course on one graph'],
  ['The chart plots portal pressure, WHVP, FHVP and the HVPG at each step.', 'The graph plots portal pressure, WHVP, FHVP and the HVPG at each step.'],
  // Non-cirrhotic portal hypertension
  // Congestion: SOS, the heart and the IVC
  ['The chart\'s line is the CSPH cut-off', 'The horizontal line is the CSPH cut-off'],
  ['; drag Respiratory depth to see the waveform vary with each breath.', ', so the waveform varies with each breath.'],
  // Pregnancy
  ['so she begins it at this visit and the slides that follow show her on it.', 'so she begins it at this visit and stays on it through the pregnancy.'],
  ['Press Untreated to see the flow and the pressure without it: both are higher.', 'Without propranolol, both the flow and the pressure are higher.'],
  ['; press Untreated to see it enlarge.', '; untreated, it enlarges.'],
  // Children with portal vein thrombosis
  ['The tiles compare with the child before the operation.', 'The values are compared with the child before the operation.'],
  [
    'The buttons switch the child between the three operations, and the tiles compare with the child before any of them.',
    'The three operations are compared in the same child, each against the child before any operation.',
  ],
  [
    'In the model the shunt drains through the splenic vein, and the buttons compare it with the bypass in the same child.',
    'The shunt drains through the splenic vein; it is compared with the bypass in the same child.',
  ],
  // Budd–Chiari, a day of portal pressure, Doppler
  ['The next slides take the steps one at a time in the same patient.', 'The sections that follow take the steps one at a time in the same patient.'],
  ['These fasting values are the baseline for the next slides.', 'These fasting values are the baseline for what follows.'],
  ['The “Doppler ultrasound of TIPS” talk covers the stent itself.', 'The stent itself is covered in “Doppler ultrasound of TIPS”.'],
  // Preventing the next variceal bleed
  ['is managed differently: the “Gastric varices” talk covers it.', 'is managed differently (see “Gastric varices”).'],
  [', as on the “Collaterals and varices” talk.', ' (see “Collaterals and varices”).'],
  ['The “TIPS: indication to follow-up” talk follows the TIPS itself.', 'The TIPS itself is covered in “TIPS: indication to follow-up”.'],
  ['or a TIPS (the “Gastric varices” talk).', 'or a TIPS (see “Gastric varices”).'],
  // Resuscitating an acute variceal bleed
  ['The trace on the right runs live, beat by beat, for the rest of the talk.', ''],
  ['The “Landmark trials, replayed on the model” talk replays this trial.', 'This trial is also covered in “Landmark trials in portal hypertension”.'],
  ['Child–Pugh points in this case:', 'Child–Pugh points in this patient:'],
  ['The next slides show the bridge and the salvage TIPS.', 'The bridge and the salvage TIPS follow.'],
  // How we learned portal hypertension
  ['Let the room choose before you go on.', ''],
  ['Most pick lower.', ''],
  ['The same man as the slide before, now on propranolol.', 'The same man as above, now on propranolol.'],
  ['Wait for the room to choose; most expect a few bleeds.', ''],
  // The first 72 hours
  ['Have the room add up his Child–Pugh score from the card:', 'His Child–Pugh score adds up from'],
  // Same pressure, different kidney
  ['Why can no pressure on the card replace a renal assessment before a TIPS for ascites?', 'Why can none of these pressures replace a renal assessment before a TIPS for ascites?'],
  ['The other button shows the man with schistosomiasis.', 'He is compared with the man with schistosomiasis.'],
  ['The next two slides are the studies that separated the two pressures.', 'The next two sections are the studies that separated the two pressures.'],
  ['; the “Inside the lobule: the site of each disease” talk shows where each lesion lies.', ' (where each lesion lies: see “Inside the lobule: the site of each disease”).'],
  [
    'The tile is not the renal perfusion pressure either, which is the renal artery pressure minus the renal vein pressure.',
    'The APP is not the renal perfusion pressure either, which is the renal artery pressure minus the renal vein pressure.',
  ],
  [
    '; this is the one slide that shows it, because the decisions that follow read the blood pressure and the creatinine, not the APP.',
    '; it is shown only here, because the decisions that follow depend on the blood pressure and the creatinine, not the APP.',
  ],
  [', as in the “Ascites: why it forms and how it is treated” talk.', ' (see “Ascites: why it forms and how it is treated”).'],
  ['The tiles compare with the state on carvedilol.', 'The values are compared with the state on carvedilol.'],
  ['The other button shows the same infusion without terlipressin.', 'It is compared with the same infusion without terlipressin.'],
  ['No pressure on the card can do this.', 'None of these pressures can do this.'],
  ['Which treatment in this talk acts on the MAP, and which on the IAP?', 'Which treatment acts on the MAP, and which on the IAP?'],
  // Albumin
  ['so the slides that follow show what it can:', 'so what follows shows what it can:'],
  ['which the buttons compare: an early trend,', 'compared with and without albumin: an early trend,'],
  ['so this is a slide about the evidence,', 'so this section is about the evidence,'],
  // Ascites
  [
    'The chart in the card follows sinusoidal pressure and ascites volume day by day; the next slide shows the fluid balance.',
    'The graph follows sinusoidal pressure and ascites volume day by day; the fluid balance follows.',
  ],
  ['more than on the first lymph slide,', 'more than in the first lymph section,'],
  ['Compare the first lymph slide, where the same lymphatics drained almost all the filtrate.', 'Compare the first lymph section, where the same lymphatics drained almost all the filtrate.'],
  ['In the card\'s lymph gauge the leak is the amber part.', ''],
  ['What reabsorption does not return is the daily accumulation of ascites, the value under the gauge.', 'What reabsorption does not return is the daily accumulation of ascites.'],
  ['The four buttons are four patients with a similar portal vein pressure.', 'The four patients have a similar portal vein pressure.'],
  ['Press each in turn and read the lobule:', 'In the lobule'],
  [
    'The card\'s lymph gauge sets the lymph the liver and the gut make against what the lymphatics can carry.',
    'The lymph made by the liver and the gut is compared with what the lymphatics can carry.',
  ],
  ['The lymph gauge reads well under capacity in schistosomiasis.', 'Lymph flow is well under capacity in schistosomiasis.'],
  ['Left, the schistosomiasis patient of the lobule slide;', 'Left, the schistosomiasis patient of the lobule section;'],
  ['The buttons let a day pass after the paracentesis (an early trend:', 'A day after the paracentesis (an early trend:'],
  ['The kidney tiles read the end of the four weeks:', 'At the end of the four weeks:'],
  ['so only the TIPS is shown on the figure, on a later slide.', 'so only the TIPS is shown, later.'],
  ['The kidney tiles show the other half:', 'The renal measurements show the other half:'],
  ['so this card lists them.', 'so they are listed here.'],
  ['The ascitic PMN cut-off and the albumin dose for LVP are on the earlier slides.', 'The ascitic PMN cut-off and the albumin dose for LVP are given above.'],
  [
    '; the “Same pressure, different kidney” talk shows the MAP and the abdominal perfusion pressure (MAP − IAP) that carvedilol and hemorrhage change.',
    '; the MAP and the abdominal perfusion pressure (MAP − IAP) that carvedilol and hemorrhage change are covered in “Same pressure, different kidney”.',
  ],
  ['to {asc} at the end of the chart.', 'to {asc} at the end.'],
  ['The chart follows the model\'s patient day by day.', 'The graph follows one patient day by day.'],
  ['so the chart draws no grade lines.', 'so the graph draws no grade lines.'],
  ['and the chart shows the order of events and the size of each effect.', 'and the graph shows the order of events and the size of each effect.'],
  // Ten years
  ['and the later slides take them in turn.', 'and the later sections take them in turn.'],
  ['they are set for this man so the score follows his story, and the card names them.', 'they are set for this man so the score follows his story.'],
  ['What is the first decompensation in this case?', 'What is the first decompensation in this patient?'],
  ['The MELD on the card has changed too.', 'The MELD has changed too.'],
  ['The MELD on the card is higher.', 'The MELD is higher.'],
  ['Ten years on one chart', 'Ten years on one graph'],
  ['Which treatment lowered the portal pressure the most in this case?', 'Which treatment lowered the portal pressure the most in this patient?'],
  // Tipping into decompensation
  [
    'The next slides cover what Baveno VIII names: a second liver injury, an infection and surgery, then the antibiotic question; each is shown on ' +
    'carvedilol, with a button for the same course without it.',
    'The sections that follow cover what Baveno VIII names: a second liver injury, an infection and surgery, then the antibiotic question; each is shown ' +
    'on carvedilol and compared with the same course without it.',
  ],
  ['The next slide gives the Baveno VIII advice and the question his protein raises.', 'The Baveno VIII advice and the question his protein raises follow.'],
  ['with a low ascitic protein, which the next slide takes up.', 'with a low ascitic protein, which is taken up next.'],
  ['The same man as the slide before, five months on.', 'The same man as above, five months on.'],
  // TIPS: indication to follow-up
  ['The next slides say who should have the stent and what it costs.', 'The sections that follow say who should have the stent and what it costs.'],
  ['The circuit view of the same idea is in the “Portal pressure as a circuit” talk.', 'The same idea as a circuit is in “Portal pressure as a circuit”.'],
  ['The buttons compare the same patient with and without the stent.', 'The same patient is compared with and without the stent.'],
  ['Who qualifies, patient by patient, is taught in the “Who should get a TIPS” talk.', 'Who qualifies, patient by patient, is taught in “Who should get a TIPS”.'],
  ['Each of the next slides takes one.', 'Each of the next sections takes one.'],
  [
    '; the “Budd–Chiari syndrome, step by step” talk shows the DIPS used when no hepatic vein can be reached.',
    '; the DIPS used when no hepatic vein can be reached is shown in “Budd–Chiari syndrome, step by step”.',
  ],
  [
    '; the last slides compare it with balloon-occluded retrograde transvenous obliteration (BRTO).',
    '; the last sections compare it with balloon-occluded retrograde transvenous obliteration (BRTO).',
  ],
  ['; the “Who should get a TIPS” talk shows each on a patient.', '; “Who should get a TIPS” shows each on a patient.'],
  ['Surgical shunts are compared in the “Children with portal vein thrombosis” talk.', 'Surgical shunts are compared in “Children with portal vein thrombosis”.'],
  ['Which treatment on the chart lowers the gradient the most, and what is its downside?', 'Which treatment lowers the gradient the most, and what is its downside?'],
  ['The buttons compare the same patient with the stent open and with the waist.', 'The same patient is compared with the stent open and with the waist.'],
  ['The buttons compare the TIPS and the DIPS in the same patient.', 'The TIPS and the DIPS are compared in the same patient.'],
  ['The “Gastric varices” talk plays both procedures.', 'Both procedures are described in “Gastric varices”.'],
  ['The buttons compare the two in the same patient.', 'The two are compared in the same patient.'],
  ['The DIPS patient has Budd–Chiari syndrome and a table of her own in that talk.', 'The DIPS patient has Budd–Chiari syndrome and a table of her own.'],
  // The first paracentesis
  ['Ask the room before showing the answer, and wait.', ''],
  [
    'The figure is a healthy patient with no ascites: this slide is about the paracentesis, and the map on the card is empty until the first fluid comes back.',
    'The patient has no ascites yet: this section is about the paracentesis itself.',
  ],
  ['; the numbers on the card are the model\'s.', '; the numbers shown are illustrative.'],
  ['Ask the room when this is not spontaneous:', 'When the infection may not be spontaneous:'],
  // The hyperdynamic circulation
  ['and the blood volume on this slide is the result.', 'and the blood volume here is the result.'],
  ['The Kidney tab of the Tests card shows both.', ''],
  ['The slider sets the splanchnic arteriolar tone.', 'Here the splanchnic arteriolar tone is varied.'],
  [
    'On the chart, the lower panel shows the splanchnic arterial inflow and the portal pressure rising together from healthy, and dragging the slider moves a ring off the last state.',
    'In the graph, the lower panel shows the splanchnic arterial inflow and the portal pressure rising together from healthy.',
  ],
  ['and the chart\'s blood volume ends above baseline.', 'and the blood volume ends above baseline.'],
  // Landmark trials
  ['How do you read a ratio on this chart?', 'How do you read a ratio on a forest plot?'],
  // Carvedilol
  ['The three buttons set the strength of her HVPG response:', 'Three strengths of her HVPG response are compared:'],
  // Encephalopathy
  ['; the risk index stays as on the last slide.', '; the risk index stays as above.'],
  ['so the slide shows only the velocity and leaves the thrombosis risk to this note.', 'so only the velocity is shown, and the thrombosis risk is left to this note.'],
  ['The next slide shows the state two months later.', 'The state two months later follows.'],
  [
    'The flow lens on the figure shows the extra portal blood reaching the liver again, and less of it bypassing the liver than before the closure; '
    + 'the risen pressure drives the remaining collaterals, so the risk index is a little above its value just after the plug.',
    'More portal blood reaches the liver again, and less of it bypasses the liver than before the closure; '
    + 'the risen pressure drives the remaining collaterals, so the risk index is a little above its value just after the plug.',
  ],
  // Gastric varices
  ['(9, as the bleed algorithm later in this talk says)', '(9, as the bleed algorithm below says)'],
  ['so the fundal varix shows only as its tile.', 'so the fundal varix is given only as a number.'],
  ['The shunt is the route BRTO uses, later in this talk.', 'The shunt is the route BRTO uses, described below.'],
  ['The buttons compare the shunt open and closed.', 'The shunt is compared open and closed.'],
  ['The varix obliterated on the previous slide stays occluded.', 'The varix obliterated above stays occluded.'],
  [
    'The ring is the patient of the first slide, shunt open; the other two rings show what closing the shunt would do at the same HVPG.',
    'The ring is the patient of the first section, shunt open; the other two rings show what closing the shunt would do at the same HVPG.',
  ],
  // Lowering portal pressure
  ['The full management sequence is in the “Resuscitating an acute variceal bleed” talk.', 'The full management sequence is in “Resuscitating an acute variceal bleed”.'],
  ['each drug alone is taught on the slides before.', 'each drug alone is taught above.'],
  [
    'The “TIPS: indication to follow-up” and “Doppler ultrasound of TIPS” talks cover the stent, its flow and its cost.',
    'The stent, its flow and its cost are covered in “TIPS: indication to follow-up” and “Doppler ultrasound of TIPS”.',
  ],
  ['Where does the pressure fall in each ladder?', 'Where does the pressure fall in each profile?'],
  ['Each ladder is one treatment, from the gut to the right atrium.', 'Each pressure profile is one treatment, from the gut to the right atrium.'],
  ['Read each ladder against the first: the red block is the fall across the sinusoids,', 'Read each profile against the first: the red block is the fall across the sinusoids,'],
  ['and shift the whole ladder down on the gut side.', 'and shift the whole profile down on the gut side.'],
  [': see the slide before.', ': see above.'],
  ['Where does the pressure fall in every ladder, and what does a TIPS change?', 'Where does the pressure fall in every profile, and what does a TIPS change?'],
  ['Across the liver, in every ladder.', 'Across the liver, in every profile.'],
  // Where is the resistance?
  ['Six ladders, six levels of resistance', 'Six pressure profiles, six levels of resistance'],
  ['The largest pressure drop on the ladder identifies the level', 'The largest pressure drop in the profile identifies the level'],
  // Who should get a TIPS
  // Recompensation
  ['The next slides take him down to the third and back.', 'The sections that follow take him down to the third and back.'],
  ['The button shows the same year without the drug.', 'It is compared with the same year without the drug.'],
  ['Press No carvedilol to see the same year without it.', 'Compare the same year without carvedilol.'],
  ['Press Off carvedilol.', 'Off carvedilol, the HVPG is read again.'],
  ['so the HVPG on the card is an on-drug reading;', 'so the HVPG here is an on-drug reading;'],
  ['The chart that follows shows why the pressure stays high.', 'The graph that follows shows why the pressure stays high.'],
  ['Two years on one chart', 'Two years on one graph'],
  [
    'The chart plots the HVPG at each step, shades the period on diuretics, and names the first ascites and abstinence above the line.',
    'The graph plots the HVPG at each step, shades the period on diuretics, and names the first ascites and abstinence above the line.',
  ],
  // What the scope sees
  ['The “Gastric varices” talk follows one patient with a fundal varix.', '“Gastric varices” follows one patient with a fundal varix.'],
  ['The model has no gastric mucosa, so the card carries the difference.', 'The model has no gastric mucosa, so the difference is described rather than drawn.'],
  ['The model draws the varix, not the ulcer, so the card carries the steps.', 'The model draws the varix, not the ulcer, so the steps are described rather than drawn.'],
  // Choosing a treatment
  ['The “Preventing the next variceal bleed” talk follows this plan step by step.', 'This plan is followed step by step in “Preventing the next variceal bleed”.'],
  // Portal circulation
  ['On the figure, in the origin view, each vein keeps the color of its source,', 'Colored by origin, each vein keeps the color of its source,'],
  ['The ladder runs from the splanchnic veins to the right atrium,', 'The pressure profile runs from the splanchnic veins to the right atrium,'],
  ['The dashed line is the healthy reference, used on every slide.', 'The dashed line is the healthy reference, used throughout.'],
  ['; the “Measuring HVPG and PPG” talk explains it.', ' (see “Measuring HVPG and PPG”).'],
  ['; the “Ascites: why it forms and how it is treated” talk returns to it.', ' (see “Ascites: why it forms and how it is treated”).'],
  ['The “Decompensation and recompensation” talk follows the stages in order.', 'The stages are followed in order in “Decompensation and recompensation”.'],
  ['The ring is the patient with CSPH from the previous slide.', 'The ring is the patient with CSPH described above.'],
  // Liver stiffness
  ['Drag Fibrosis to carry his LSM across the four values.', ''],
  ['Drag Fibrosis to move her across the cut-offs.', ''],
  ['The lit branches are her path.', 'Her path runs through the algorithm.'],
  ['The chart is Baveno VIII Fig. 1, for a patient with suspected cACLD.', 'The algorithm is Baveno VIII Fig. 1, for a patient with suspected cACLD.'],
  ['; the chart follows the statement.', '; the algorithm here follows the statement.'],
  // Collaterals and varices
  ['On the flow view, vessels that carry little blood in health fill as the collaterals open.', 'Vessels that carry little blood in health fill as the collaterals open.'],
  ['On the flow view, the varices and the azygos vein carry flow they barely carry in health.', 'The varices and the azygos vein carry flow they barely carry in health.'],
  ['How each sign is graded at endoscopy is taught in the “What the scope sees” talk.', 'How each sign is graded at endoscopy is taught in “What the scope sees”.'],
  [
    'Who gets it, and when, is taught on one patient in the “Carvedilol, from the first visit to stopping” talk.',
    'Who gets it, and when, is taught on one patient in “Carvedilol, from the first visit to stopping”.',
  ],
  [
    'The first days of the bleed are taught in the “Resuscitating an acute variceal bleed” talk, and what follows it in the “Preventing the next variceal bleed” talk.',
    'The first days of the bleed are taught in “Resuscitating an acute variceal bleed”, and what follows it in “Preventing the next variceal bleed”.',
  ],
  // Doppler ultrasound of TIPS
  ['Tap Proximal, Mid or Distal to move the Doppler gate; that third of the stent is lit.', ''],
  ['Tap Baseline down: shifting the baseline', 'Shifting the baseline'],
  ['The tile compares with the patent stent.', 'The values are compared with the patent stent.'],
  ['Tap Proximal, Mid or Distal to move the stenosis along the stent; the gate follows it.', ''],
  ['; a longer narrowing mid stent is the Waist on the stent card.', '; a longer narrowing mid stent is a waist.'],
  ['Drag Stent stenosis toward Patent and watch the branch turn back toward the stent.', 'As the stenosis is relieved, flow in the branch turns back toward the stent.'],
  ['Tap the buttons to compare the stenosed and the dilated stent.', 'The stenosed and the dilated stent are compared.'],
  // Cause treated
  // Sites and causes
  // (on paper nothing lights: the numbers stand on the figure at once)
  // (TIPS complete 17: the table reads 6.8 against 2.7 mmHg, not "only a little lower"; his pick on the PSG card, 14 Dec 9:18 AM ET, which carried this rewording)
  ['and a 12 mm stent only a little lower,', 'and a 12 mm stent lower still,'],
  // (the notes print this slide's figure colored by congestion, so a sentence about the pressure-drop coloring described a figure the reader cannot see (Sites 7, 14 Dec))
  ['Tap Normal heart and the whole profile returns to the dashed healthy line.', 'With a normal heart, the whole profile lies on the dashed healthy line.'],
  ['Tap a patient to see the pressure from gut to heart.', ''],
  ['Read each ladder from gut to heart: the biggest drop marks the resistance.', 'Read each profile from gut to heart: the biggest drop marks the resistance.'],
  [
    'The “Where is the resistance?” talk gives six unnamed patients to place on these same sites, as practice after this one.',
    'Six unnamed patients to place on these same sites, as practice, are in “Where is the resistance?”.',
  ],
  // Portal pressure as a circuit
  ['Drag Stent width and the ring follows.', ''],
  ['Drugs that lower Q or R are covered in the “Lowering portal pressure” talk.', 'Drugs that lower Q or R are covered in “Lowering portal pressure”.'],
  ['The meal plays over a few seconds here.', ''],
  ['The figure plays PARTO;', 'The figure shows PARTO;'],
  ['Switch to propranolol. What happens to the portal vein pressure, and why?', 'If the patient is switched to propranolol, what happens to the portal vein pressure, and why?'],
  ['With hepatologists, skip the question.', ''],
  // Two inflows
  ['Switch the buffer off', 'Without the buffer'],
  // The printed sentence names the figure, not the machine (same line count as the screen's words, so sheet 7 keeps its 13 gaps).
  ['and 40% without it in the model.', 'and 40% without it, as the two lines show.'],
  // MASLD
  // Same gradient, two lesions
];

/** Words a textbook never uses for its own pages: the app's things (card, tile, button, slider, lens, view), what the speaker does with them (tap, drag, press), the talk and its slides,
 *  the room, and "in this case" for the patient of a case. The notes of every built-in talk print none of them (tests/notes-textbook.test.ts). Case matters for "app" and "lens", so the APP
 *  (abdominal perfusion pressure) and Lens (an author) stay. */
export const NOT_TEXTBOOK: readonly RegExp[] = [
  /\b(?:cards?|tiles?|buttons?|sliders?|tap|drag(?:ging)?|press(?:ed|es)?|click(?:ing)?|toggle|talks?|decks?|deck['’]s|slides?|charts?|ladders?|lit|the room|on screen|in this case)\b/i,
  /\b(?:origin|flow|first-pass|pressure drop|endoscopic|side|circuit) view\b/i,
  /\b(?:the app|app's|lens|lenses)\b/,
  // (what the screen does over time: a printed figure has every number at once (Sites 1, 14 Dec: "The numbers light in turn along the route"))
  /\b(?:lights?|lighting) (?:up|in turn)\b/i,
];

/** The general pass, after TEXTBOOK, for words no pair covers (a script of your own, a talk's new words): a sentence that only tells the speaker what to press, drag or ask goes, and the
 *  finding after "Tap X:" stays on its own; "the “X” talk" becomes "“X”". A sentence that carries a number is never dropped whole: it waits for its own pair (the test names it). */
const DIRECTION = /^(?:Tap|Drag|Press|Click)\b/;
const NEXT_KEY = /\b(?:[Pp]ress|[Tt]ap|[Cc]lick|[Hh]it|[Uu]se)\s+(?:the\s+)?Next\b|\bNext\s+(?:key|button|arrow|slide|card)\b/;
/** The common app phrases of a script of your own, said the way a textbook says them, before any sentence is judged: these keep the clinical sentence instead of losing it or printing "the card". */
const OWN_SCRIPT: readonly (readonly [RegExp, string])[] = [
  [/\b(?:[Oo]n|[Ii]n) (?:this|the) (?:slide|card)\b/g, 'here'],
  [/\b[Tt]he (?:card|tile|slide) (shows|reads|gives|says|displays)\b/g, 'the figure $1'],
  [/\b[Tt]his (?:slide|card) (shows|reads|gives|says|displays)\b/g, 'the figure $1'],
  [/\b[Ss]ee the (?:slide|card)\b/g, 'see the figure'],
  [/\b(?:[Ii]n|[Dd]uring) this (?:talk|lecture)\b/g, 'here'],
  [/\b(?:[Oo]n|[Oo]n the) screen\b/g, 'in the figure'],
];
/** What the print pass did to a script of your own: the words as printed, each sentence taken out whole, and each printed sentence still carrying an app word (so a preview can say so). */
export function textbookReport(t: string): { printed: string; dropped: string[]; leftover: string[] } {
  const printed = textbook(t);
  const sentences = (x: string): string[] => x.split(/(?<=[.?!])\s+(?=[A-Z(“])/).map((y) => y.trim()).filter(Boolean);
  const kept = new Set(sentences(printed));
  const dropped = sentences(t).filter((x) => plainSentence(x) === '' && !kept.has(x));
  return { printed, dropped, leftover: sentences(printed).filter((x) => NOT_TEXTBOOK.some((re) => re.test(x))) };
}
const ROOM = /\b(?:the room|Ask the room|Wait for the room)\b/;
function plainSentence(s: string): string {
  const t = s.trim();
  // (a sentence that only says what the simulation leaves out: plain.ts)
  if (PLAIN_DROP.some((re) => re.test(t))) return '';
  // (a sentence that names the Next key is the speaker's alone: handout.ts forSpeaker; "Next, start carvedilol" is the clinical sequence and stays, 19 Dec review J-4)
  if (NEXT_KEY.test(t)) return '';
  if (DIRECTION.test(t)) {
    const after = /^[^:]{1,60}:\s+(.+)$/.exec(t)?.[1];
    if (after) return after[0]!.toUpperCase() + after.slice(1);
    return /\d/.test(t) ? s : '';
  }
  if (ROOM.test(t) && !/\d/.test(t)) return '';
  return s;
}

/** The guidelines whose figures the words cite. */
const GUIDELINES = /Baveno VIII|AASLD 2024/g;
/** A figure of a guideline is never read as this handout's own ("Fig. 3" of the notes is the one the page prints, numbered by the page maker: notes-pages.ts renumber). Every "Fig. N" in the words
 *  is the source's, so it says whose: "(Fig. 3)" after the guideline is named in its sentence is "(its Fig. 3)", any other (a "footnote of Fig. 3") is "Baveno VIII Fig. 3", the guideline last named
 *  before it. A "Sources:" line names its guideline first and is left as written; a reference already carrying its source ("Baveno VIII Fig. 5", "its Fig. 3") is left. Said once, for every talk
 *  and every surface (tests/notes-words.test.ts, tests/notes-fig-refs.test.ts). */
export function guidelineFigures(t: string): string {
  return t.replace(/\bFigs?\. \d/g, (m, at: number) => {
    const before = t.slice(0, at), start = [...before.matchAll(/(?<!Figs?)[.?!]\s/g)].at(-1)?.index ?? 0;
    const sentence = before.slice(start);
    if (/(?:Baveno VIII|AASLD 2024|its|supplement) ?$/.test(before) || /^\W*Sources?:/.test(sentence)) return m;
    const named = [...sentence.matchAll(GUIDELINES)].at(-1)?.[0], last = named ?? [...before.matchAll(GUIDELINES)].at(-1)?.[0];
    if (!last) return m;
    return named && /\($/.test(before) ? `its ${m}` : `${last} ${m}`;
  });
}

/** The notes' words for a talk's words: TEXTBOOK's pairs, then the general pass, sentence by sentence. Text with no app words comes back as it was. */
export function textbook(t: string): string {
  if (!t) return t;
  // (the captions that say where the engine parts from patients take their print wording, whole, before any pair reads the words: prose.ts)
  let out = withPrintLimits(t);
  for (const [from, to] of TEXTBOOK) if (out.includes(from)) out = out.split(from).join(to);
  for (const [from, to] of PLAIN) out = typeof from === 'string' ? out.split(from).join(to) : out.replace(from, to);
  for (const [from, to] of PROSE) out = typeof from === 'string' ? out.split(from).join(to) : out.replace(from, to);
  out = out.replace(/\b[Tt]he “([^”]+)” talks?\b/g, "“$1”");
  // (house style is US: the British forms a source's words carry)
  for (const [re, to] of US_SPELLING) out = out.replace(re, to);
  for (const [re, to] of TYPOGRAPHY) out = typeof to === 'string' ? out.replace(re, to) : out.replace(re, to);
  // (a figure of the guideline is never read as this handout's own: "Baveno VIII (Fig. 3)" is "Baveno VIII (its Fig. 3)", "(9.10a, Fig. 5)" is "(9.10a, Baveno VIII Fig. 5)")
  out = guidelineFigures(out.replace(/(\(\d+\.\d+[a-z]?, )(Figs?\. \d)/g, '$1Baveno VIII $2'));
  for (const [re, to] of OWN_SCRIPT) out = out.replace(re, to);
  const parts = out.split(/(?<=[.?!])\s+(?=[A-Z(“])/).map(plainSentence).filter((x) => x.trim());
  return parts.join(' ').replace(/\s{2,}/g, ' ').trim();
}

/** A talk with every word the notes print in its textbook form (textbook()): the slides' kickers, titles, lines, cases, questions, cautions, notes and questions for the room, and the
 *  talk's summary, aims, sections and closing questions. Everything else (ids, the patient, the figure) is the talk's own, so the notes' numbers and figures are the slides'. */
export function textbookDeck(d: Deck): Deck {
  const tb = <T extends string | undefined>(t: T): T => (t ? textbook(t) : t) as T;
  // (a question the notes have no words for, one about the simulation itself, goes with its answer)
  const askOf = (a: Slide['ask']): Slide['ask'] => (a && textbook(a[0]) ? [textbook(a[0]), textbook(a[1])] : undefined);
  // (a slide the deck itself calls a deliberate exaggeration prints no reading from its state: a textbook gives no number that was made to be too big, and says the point in words)
  const real = (s: Slide): Slide => { if (!isExaggerated(s)) return s; const { tiles: _tiles, ...rest } = s; return rest; };
  // (a slide cut into cards (overlay.ts SPLIT_PAGES) hands each card the same note; the notes print it once, with the first card, whatever the words become after the pairs:
  //  "The next slides show the bridge and the salvage TIPS." became a sentence under 40 letters, which `once` keeps, and Variceal bleed page 11 printed it twice)
  const baseOf = (id: string): string => id.replace(/-\d+$/, '');
  const slides = d.slides.map((s0, i): Slide => {
    const prev = d.slides[i - 1], twin = !!prev && baseOf(prev.id) === baseOf(s0.id) && prev.id !== s0.id;
    // (the same, or only sentences the card before already says: Same gradient's second card carries the first sentence of the first card's line)
    const sentences = (t: string): string[] => t.split(/(?<=[.?!])\s+/).map((x) => x.trim()).filter(Boolean);
    const same = (k: 'line' | 'caveat' | 'notes' | 'vignette'): boolean => twin && !!s0[k] && !!prev![k] && sentences(s0[k]!).every((x) => sentences(prev![k]!).includes(x));
    const drop = (k: 'line' | 'notes' | 'caveat' | 'vignette'): object => (same(k) ? { [k]: k === 'line' ? '' : undefined } : {});
    const own = { ...s0, ...drop('line'), ...drop('notes'), ...drop('caveat'), ...drop('vignette') };
    const s = real(learnerSlide(d.id, own));
    return {
    ...s, kicker: textbook(s.kicker), title: textbook(s.title), line: tb(s.line), caveat: tb(s.caveat), notes: tb(s.notes), cite: tb(s.cite), vignette: tb(s.vignette), question: tb(s.question),
    caseQ: tb(s.caseQ), ask: askOf(s.ask), interact: s.interact ? { ...s.interact, prompt: textbook(s.interact.prompt) } : s.interact,
  }; });
  once(slides);
  return spellOut({
    ...d, slides, title: textbook(d.title), summary: textbook(d.summary), objectives: d.objectives.map(textbook), checks: d.checks.map(([q, a]) => [textbook(q), textbook(a)] as [string, string]),
    sections: d.sections?.map(([name, keys]): [string, string[]] => [textbook(name), keys.map(textbook)]),
  });
}

/** The words of a block that prints no figure: a sentence that points at "the figure" or at a view of it ("In cross-section,", "Colored by oxygen,") says nothing where there is none.
 *  A sentence "The figure shows X; Y" keeps what follows its semicolon; a clause about the figure inside a longer sentence
 *  ("and by less than the figure shows") goes with its comma. Said by the generator, once, for every talk (G3, 14 Dec). */
const FIG_VERB = String.raw`(?:and the map )?(?:shows?|compares?|draws?|plays?|is|lets)\b`;
const FIG_SENTENCE = new RegExp(String.raw`^(?:In the \w+ view, |On the figure, )?[Tt]he (?:flow lens on the )?figure ${FIG_VERB}`);
export function withoutFigureWords(t: string): string {
  if (!/figure|[Cc]olored by|[Ii]n cross-section/.test(t)) return t;
  // (a paragraph of a learner's notes, say/learner.ts PARA, may open on such a sentence: each paragraph is read on its own)
  if (t.includes('¶')) return t.split('¶').map((p) => withoutFigureWords(p.trim())).filter(Boolean).join(' ¶ ');
  const parts = t.split(/(?<=[.?!])\s+(?=[A-Z(“])/).map((s) => {
    if (FIG_SENTENCE.test(s)) {
      const rest = /;\s+(.+)$/.exec(s)?.[1];
      return rest ? rest[0]!.toUpperCase() + rest.slice(1) : '';
    }
    return s.replace(/^(?:In cross-section|Colored by \w+|In the origin view|In the flow view),\s+(\w)/, (_m, c: string) => c.toUpperCase())
      .replace(/,? (?:and )?by less than the figure shows/, ' ');
  });
  return parts.filter((x) => x.trim()).join(' ').replace(/\s+([.,;])/g, '$1').replace(/\s{2,}/g, ' ').trim();
}

/** The British spellings a copied source may carry, and their US forms (house style, G2): the printed notes never carry them. */
export const US_SPELLING: readonly (readonly [RegExp, string])[] = [
  [/\boestrogen/g, 'estrogen'], [/\bOestrogen/g, 'Estrogen'],
  [/\baetiolog/g, 'etiolog'], [/\bAetiolog/g, 'Etiolog'], [/\boedema/g, 'edema'], [/\bOedema/g, 'Edema'],
  [/\b([Hh])aem(o(?!philus)|a)/g, '$1em$2'], [/\banaemi/g, 'anemi'], [/\bischaemi/g, 'ischemi'], [/\boesophag/g, 'esophag'], [/\bdiarrhoea/g, 'diarrhea'],
  [/\btumour/g, 'tumor'], [/\bcolour/g, 'color'], [/\bcentre\b/g, 'center'], [/\bcaesarean/g, 'cesarean'], [/\bCaesarean/g, 'Cesarean'], [/\bpaediatric/g, 'pediatric'], [/\bfoetal/g, 'fetal'],
];

/** The linking openers a sentence sets off with a comma ("Instead of" and "In addition to" open a phrase and take none). */
const LINKING = [
  'In practice', 'In contrast', 'In addition(?! to)', 'For example', 'For instance', 'Of note', 'By contrast', 'At present', 'In general', 'In short', 'As a result',
  'Instead(?! of)', 'Otherwise', 'However', 'Therefore', 'Moreover', 'Furthermore', 'Overall', 'Importantly', 'Similarly', 'Conversely', 'Meanwhile', 'Consequently', 'Nevertheless',
];
/** The notes' one set of typographic rules for words and numbers (15 Dec 2026, the prose audit of every talk), said once here so no talk is patched by hand:
 *   - "non" and "re" close before a lower-case word, as an American medical text sets them: "noninvasive", "nonobese", "retitrate";
 *     "post" keeps its hyphen before a procedure ("post-banding", "post-TIPS", "post-paracentesis");
 *   - a span of percent says its unit once, like every other unit ("40 to 80%", as "62 to 70 mmHg"); a change from one value to another keeps both ("from 100% to 88%");
 *   - an axis is "x-axis", a number and its percent sign stand together ("34%"), and a span of weeks or days in figures says "to" ("2 to 4 weeks"), as the rest of the notes do. */
export const TYPOGRAPHY: readonly (readonly [RegExp, string | ((m: string, ...g: string[]) => string)])[] = [
  [/\b([Nn]on|[Rr]e)-(?=[a-z]{3})/g, '$1'],
  [/\b([Pp])ostbanding\b/g, '$1ost-banding'],
  // (a sentence that opens with a linking adverb or phrase sets it off with a comma, every time: "In practice, the diagnosis is made on imaging.")
  [new RegExp(String.raw`(^|[.?!:;] |\n)(${LINKING.join('|')})(?= [A-Za-z{(“])`, 'g'), '$1$2,'],
  // (an author's name is spelled one way in a talk's citations: "Ginès" and "García-Tsao" as the first author writes them, never with the accent dropped in one place)
  [/\bGines\b/g, 'Ginès'],
  [/\bGarcia-(Tsao|Pagán)\b/g, 'García-$1'],
  [/(\bfrom )?(\d+(?:\.\d+)?)% to (\d+(?:\.\d+)?)%/g, (m: string, from: string | undefined, a: string, b: string) => (from ? m : `${a} to ${b}%`)],
  [/\b([xyz]) axis\b/g, '$1-axis'],
  [/(\d) %/g, (_m: string, n: string) => `${n}%`],
  [/(\d)–(\d+(?:\.\d+)?)(?= (?:weeks?|days?|months?|years?|hours?|minutes?|mmHg|kPa|mL|L|g\/dL|mg\/dL)\b)/g, '$1 to $2'],
];

/** A sentence the cards of one part (the run of slides under one kicker) repeat prints once,
 *  with the first card that needs it ("The numbers are for this one patient, not trial results." stood under each
 *  card of Treatment's compared slides; the coordinator's ruling, 15 Dec: the same rule as the shared caveat).
 *  Only whole sentences of 40 letters or more, in a card's line, caveat or note. */
function once(slides: Slide[]): void {
  let part = '', seen = new Set<string>(), last = new Set<string>(), mine = new Set<string>();
  const cut = (t: string | undefined): string | undefined => {
    if (!t) return t;
    const out = t.split(/(?<=[.?!])\s+(?=[A-Z(“])/).filter((x) => {
      const k = x.trim();
      if (k.length < 40) return true;
      if (seen.has(k) || last.has(k)) return false;
      seen.add(k);
      mine.add(k);
      return true;
    });
    return out.join(' ');
  };
  slides.forEach((s, i) => {
    // (a new part starts afresh, but never repeats what the card just before it printed: two cards in a row are one page's reading)
    if (s.kicker !== part) { part = s.kicker; seen = new Set(); }
    mine = new Set();
    slides[i] = { ...s, ...(s.line ? { line: cut(s.line)! } : {}), ...(s.caveat ? { caveat: cut(s.caveat) } : {}), ...(s.notes ? { notes: cut(s.notes) } : {}) };
    last = mine.size ? new Set([...mine, ...seen]) : last;
  });
}

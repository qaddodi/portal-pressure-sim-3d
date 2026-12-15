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
import { PROSE, withoutLimits } from './prose.ts';

/** The talks' words and the notes' textbook words in their place, in the order they apply. */
export const TEXTBOOK: readonly (readonly [string, string])[] = [
  // "In this case": a textbook's case reads "in this patient"
  ['In this case there is clinically significant portal hypertension (CSPH).', 'In this patient there is clinically significant portal hypertension (CSPH).'],
  ['In this case the injury is never removed,', 'In this patient the injury is never removed,'],
  ['In this case the liver injury continues,', 'In this patient the liver injury continues,'],
  ['In this case the fall is small;', 'In this patient the fall is small;'],
  // (the parts of sentences that carry a clinical number: the number stays in the talk's own words, src/clinical/facts.ts, and only the words around it change)
  ['In this case the HVPG is {hvpg}', 'In this patient the HVPG is {hvpg}'],
  ['Each point is one patient from this talk,', 'Each point is one of the patients above,'],
  [', with the app\'s cut-offs (HVPG', ', against the cut-offs used throughout (HVPG'],
  ['and the small varices on the lower row are the slide\'s own assumptions, not the model\'s;', 'and the small varices in the lower row are given with the case;'],
  ['spontaneous portosystemic collaterals, or the sign on the slide)', 'spontaneous portosystemic collaterals, or the sign in this patient)'],
  [', and the app marks', ', and the graph marks'],
  ['The trap: the room carries over the primary prophylaxis response', 'The pitfall is to carry over the primary prophylaxis response'],
  ['The serum albumin tile rises', 'The serum albumin rises'],
  ['The slider sets the intraluminal (esophageal) pressure from insufflation, from', 'The intraluminal (esophageal) pressure from insufflation runs from'],
  ['; the card\'s', '; the drawn'],
  ['The slider increases the fibrosis, so the HVPG rises toward', 'As the fibrosis increases, the HVPG rises toward'],
  ['Each button is a whole geometry (an', 'Each is a single shape (an'],
  ['), so the order in which they are pressed makes no difference;', ');'],
  ['lost on the previous slide, and the tiles compare with the prebleed state.', 'lost above, and the values are compared with the prebleed state.'],
  ['Drag Fibrosis to carry her through the chart: her LSM crosses', 'As fibrosis advances, her LSM crosses'],
  ['stenosis of the preceding slides.', 'stenosis above.'],
  ['On the chart, body weight falls', 'In the graph, body weight falls'],
  ['The meal plays over a few seconds, for the ', 'The response takes '],
  [' minutes it takes in a patient, without advancing the disease.', ' minutes in a patient, and the disease does not advance meanwhile.'],
  ['is the slide\'s own figure.', 'is the authors\' own figure.'],
  [
    ' read the same card, so the room can watch one man\'s liver function slip while his portal pressure is treated.',
    ' repeat the same scores, so one man\'s liver function can be followed as it slips while his portal pressure is treated.',
  ],
  // Measuring HVPG and PPG
  [
    'The card shows the five measurement sites, and each gradient as a bracket between its two; the drops along the way appear once the pressures are measured.',
    'Each gradient spans two of the five measurement sites.',
  ],
  // Inside the lobule
  ['Each disease in this talk adds resistance', 'Each disease discussed here adds resistance'],
  ['The slides that follow show where each disease lays the collagen down, not a stage.', 'The sections that follow show where each disease lays the collagen down, not a stage.'],
  [', and the “MASLD and portal hypertension” talk takes it up.', ' (see “MASLD and portal hypertension”).'],
  ['; this talk follows the blood with it.', '; these notes follow the blood with it.'],
  // Portal vein thrombosis
  ['Drag Clot size on the previous slide to see the Doppler change as the lumen narrows.', ''],
  [': the cavernous transformation of a later slide.', ': the cavernous transformation described below.'],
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
  [
    'On the slide the model gives the spleen stiffness; the biopsy and the associated conditions are the case\'s own facts.',
    'The biopsy and the associated conditions are facts of the case.',
  ],
  // Congestion: SOS, the heart and the IVC
  ['The chart\'s line is the CSPH cut-off', 'The horizontal line is the CSPH cut-off'],
  ['; drag Respiratory depth to see the waveform vary with each breath.', ', so the waveform varies with each breath.'],
  // Pregnancy
  ['so she begins it at this visit and the slides that follow show her on it.', 'so she begins it at this visit and stays on it through the pregnancy.'],
  ['not from the portal hypertension guidelines this talk cites.', 'not from the portal hypertension guidelines cited here.'],
  [
    'She is on propranolol from this slide on, so dragging Weeks of gestation shows the varix held down; the Untreated button on the next two slides shows what pregnancy does without the drug.',
    'From here on she takes propranolol, which holds the varix down as gestation advances; the next two sections compare the course without the drug.',
  ],
  ['Press Untreated to see the flow and the pressure without it: both are higher.', 'Without propranolol, both the flow and the pressure are higher.'],
  ['; press Untreated to see it enlarge.', '; untreated, it enlarges.'],
  ['so she started propranolol at her first visit and the model has her on it from slide 2.', 'so she started propranolol at her first visit and remains on it throughout.'],
  ['and this talk applies them to cirrhosis.', 'and these notes apply them to cirrhosis.'],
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
  ['Everything on the next slides comes from the model: ', ''],
  ['The tile shows the mean (time-averaged) velocity,', 'The velocity given is the mean (time-averaged) velocity,'],
  ['The “Doppler ultrasound of TIPS” talk covers the stent itself.', 'The stent itself is covered in “Doppler ultrasound of TIPS”.'],
  // Preventing the next variceal bleed
  ['follows another path: the “Gastric varices” talk takes it.', 'follows another path (see “Gastric varices”).'],
  ['This man is a clear responder, as the fall on the response tile shows; many patients respond less.', 'This man is a clear responder, with a large fall in the HVPG; many patients respond less.'],
  ['; the next slide has the paper.', '; the paper follows.'],
  ['The response tile is the third tile on this slide because the fall is the point of it.', ''],
  [
    'This is the chart of Baveno VIII 4.8 to 4.10 for a patient recovering from an esophageal variceal bleed who is not eligible for rescue or preemptive TIPS, lit for the man on the slide.',
    'This is the algorithm of Baveno VIII 4.8 to 4.10 for a patient recovering from an esophageal variceal bleed who is not eligible for rescue or preemptive TIPS, applied to this man.',
  ],
  ['4.10 does not withdraw carvedilol and EVL, which the next slides follow.', '4.10 does not withdraw carvedilol and EVL, which the sections that follow take up.'],
  ['He can take both treatments, which the chart takes from the case.', 'He can take both treatments, a fact of the case.'],
  [', as on the “Collaterals and varices” talk.', ' (see “Collaterals and varices”).'],
  ['The dots are this talk\'s visits, in two walks.', 'The dots are his visits, in two series.'],
  ['The “TIPS: indication to follow-up” talk follows the TIPS itself.', 'The TIPS itself is covered in “TIPS: indication to follow-up”.'],
  ['or a TIPS (the “Gastric varices” talk).', 'or a TIPS (see “Gastric varices”).'],
  // Resuscitating an acute variceal bleed
  ['The trace on the right runs live, beat by beat, for the rest of the talk.', ''],
  ['The kidney tiles show the cost of the blood loss early:', 'The renal measurements show the cost of the blood loss early:'],
  ['The order of the card is a usual bedside sequence, not a ranking by the guideline.', 'This order is a usual bedside sequence, not a ranking by the guideline.'],
  ['The “Landmark trials, replayed on the model” talk replays this trial.', 'This trial is also covered in “Landmark trials in portal hypertension”.'],
  ['(5.23, 5.24, on the slide before)', '(5.23, 5.24, above)'],
  [
    'The ring on the varices opens the endoscopic view: it shows the bleeding as the slide arrives, and the jet fades as the bands are placed.',
    'At endoscopy the varix is bleeding, and the jet stops as the bands are placed.',
  ],
  ['serves as a bridge to a salvage TIPS, which the last section of this talk follows.', 'serves as a bridge to a salvage TIPS, taken up in the last section.'],
  [
    'This is the acute variceal bleeding algorithm of Baveno VIII (Fig. 3), lit for the patient on the slide.',
    'This is the acute variceal bleeding algorithm of Baveno VIII (Fig. 3), applied to this patient.',
  ],
  [
    'The Child–Pugh score, active bleeding, control of the bleed and fitness for TIPS are facts of the case, so the chart takes them from the slide.',
    'All four are given with the case.',
  ],
  ['Child–Pugh points in this case:', 'Child–Pugh points in this patient:'],
  ['A TIPS that misses the window is the next slide (5.32).', 'A TIPS that misses the window follows (5.32).'],
  [
    'The figure shows the same man as on the algorithm slide, after band ligation and with no stent yet, because the model has no late stent of its own.',
    'The figure shows the same man as in the algorithm above, after band ligation and with no stent yet.',
  ],
  ['so this slide omits the repeat banding to show ongoing bleeding.', 'so the repeat banding is omitted here to show ongoing bleeding.'],
  ['The same algorithm, lit for the second patient.', 'The same algorithm, applied to the second patient.'],
  ['The next slides show the bridge and the salvage TIPS.', 'The bridge and the salvage TIPS follow.'],
  [
    'The model draws the tube, with the esophageal balloon as a second step on the varices card; it has no stent.',
    'The figure shows the tube, with the esophageal balloon as a second step.',
  ],
  ['so the day-3 rebleed on this slide is a salvage TIPS.', 'so the day-3 rebleed here calls for a salvage TIPS.'],
  ['uses the word for an early rebleed as well, which the talks do not.', 'uses the word for an early rebleed as well, which these notes do not.'],
  // How we learned portal hypertension
  ['Let the room choose before you go on.', ''],
  ['Most pick lower.', ''],
  ['The same man as the slide before, now on propranolol.', 'The same man as above, now on propranolol.'],
  ['Wait for the room to choose; most expect a few bleeds.', ''],
  ['after a bleed, the paper on the next slide set the bar higher.', 'after a bleed, the next paper set the bar higher.'],
  ['Each row is a slide of this talk.', 'Each row is one of the papers above.'],
  // The first 72 hours
  ['Have the room add up his Child–Pugh score from the card:', 'His Child–Pugh score adds up from'],
  ['The hemoglobin on the card has now caught up with the blood he lost.', 'The hemoglobin has now caught up with the blood he lost.'],
  ['; the talks follow Baveno VIII,', '; these notes follow Baveno VIII,'],
  ['The profile card compares his pressures before and after the stent.', 'His pressures are compared before and after the stent.'],
  // Same pressure, different kidney
  ['Why can no pressure on the card stand in for a renal assessment before a TIPS for ascites?', 'Why can none of these pressures stand in for a renal assessment before a TIPS for ascites?'],
  ['The other button shows the man with schistosomiasis.', 'He is compared with the man with schistosomiasis.'],
  ['The next two slides are the studies that separated the two pressures.', 'The next two sections are the studies that separated the two pressures.'],
  ['; the “Inside the lobule: the site of each disease” talk shows where each lesion lies.', ' (where each lesion lies: see “Inside the lobule: the site of each disease”).'],
  ['which is why the two men on the first slide differ.', 'which is why the two men in the first section differ.'],
  ['Every decision in this talk reads this blood pressure:', 'Every decision here reads this blood pressure:'],
  [
    'The tile is not the renal perfusion pressure either, which is the renal artery less the renal vein.',
    'The APP is not the renal perfusion pressure either, which is the renal artery pressure minus the renal vein pressure.',
  ],
  [
    '; this is the one slide that shows it, because the decisions that follow read the blood pressure and the creatinine, not the APP.',
    '; it is shown only here, because the decisions that follow read the blood pressure and the creatinine, not the APP.',
  ],
  [', as in the “Ascites: why it forms and how it is treated” talk.', ' (see “Ascites: why it forms and how it is treated”).'],
  [
    '; the “Carvedilol, from the first visit to stopping” talk walks through when to dose-reduce, stop and restart it (Baveno VIII 4.6, 4.7).',
    '; when to dose-reduce, stop and restart it (Baveno VIII 4.6, 4.7) is covered in “Carvedilol, from the first visit to stopping”.',
  ],
  ['The tiles compare with the state on carvedilol.', 'The values are compared with the state on carvedilol.'],
  ['The other button shows the same infusion without terlipressin.', 'It is compared with the same infusion without terlipressin.'],
  ['No pressure on the card can do this.', 'None of these pressures can do this.'],
  ['Which treatment in this talk acts on the MAP, and which on the IAP?', 'Which treatment acts on the MAP, and which on the IAP?'],
  // Albumin
  ['; the doses on the card are AASLD 2021:', '; the doses given are AASLD 2021:'],
  ['so the slides that follow show what it can:', 'so what follows shows what it can:'],
  ['which the buttons compare: an early trend,', 'compared with and without albumin: an early trend,'],
  ['so this is a slide about the evidence,', 'so this section is about the evidence,'],
  ['The abstract gives no result per arm, so the chart has no row for it.', 'The abstract gives no result per arm, so it has no row.'],
  ['the four indications of the first slide stand.', 'the four indications above stand.'],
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
  ['The card\'s lymph gauge sets the lymph the liver and the gut make against what the lymphatics can carry.', 'The lymph the liver and the gut make is set against what the lymphatics can carry.'],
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
  [', shown as the ring on the plane in the data card,', ','],
  ['and the later slides take them in turn.', 'and the later sections take them in turn.'],
  ['they are set for this man so the score follows his story, and the card names them.', 'they are set for this man so the score follows his story.'],
  ['Year 2 has no card of its own:', 'Year 2 has no score of its own:'],
  ['The tile shows the percent fall from the previous measurement.', 'The percent fall is from the previous measurement.'],
  ['Carvedilol management is on the next slide.', 'Carvedilol management follows.'],
  ['What is the first decompensation in this case?', 'What is the first decompensation in this patient?'],
  ['The MELD on the card has moved too.', 'The MELD has moved too.'],
  ['The MELD on the card is higher.', 'The MELD is higher.'],
  ['The same chart as at year 0, with the last stage lit.', 'The same algorithm as at year 0, at its last stage.'],
  ['Where does the chart place him at year 10, and what does it advise?', 'Where does the algorithm place him at year 10, and what does it advise?'],
  ['Ten years on one chart', 'Ten years on one graph'],
  [
    'The chart plots the HVPG at each step, shades the treatments while they were on, and names the milestones above the line.',
    'The graph plots the HVPG at each step, shades the treatments while they were on, and names the milestones above the line.',
  ],
  ['The dots are this talk\'s visits.', 'The dots are his visits.'],
  ['; in this case it never happened.', '; in this patient it never happened.'],
  ['Which treatment lowered the portal pressure the most in this case?', 'Which treatment lowered the portal pressure the most in this patient?'],
  // Tipping into decompensation
  [
    'The next slides cover what Baveno VIII names: a second liver injury, an infection and surgery, then the antibiotic question; each is shown on ' +
    'carvedilol, with a button for the same course without it.',
    'The sections that follow cover what Baveno VIII names: a second liver injury, an infection and surgery, then the antibiotic question; each is shown ' +
    'on carvedilol and compared with the same course without it.',
  ],
  ['The next slide gives the Baveno VIII advice and the question his protein raises.', 'The Baveno VIII advice and the question his protein raises follow.'],
  ['covered by AASLD 2021 and taken up on the next slide.', 'covered by AASLD 2021 and taken up next.'],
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
  ['The chart puts the shunted share of the blood across.', 'The shunted share of the blood runs across.'],
  ['Surgical shunts are compared in the “Children with portal vein thrombosis” talk.', 'Surgical shunts are compared in “Children with portal vein thrombosis”.'],
  ['Which treatment on the chart lowers the gradient the most, and what is its downside?', 'Which treatment lowers the gradient the most, and what is its downside?'],
  ['The card shows where it is lost and the peak velocity Doppler would read.', 'The profile shows where it is lost and the peak velocity Doppler would read.'],
  [
    'The side view draws the stent to scale in centimeters, with the narrowest lumen in millimeters and the peak velocity at each of the three Doppler ' +
    'points, the same numbers the Doppler card prints.',
    'Drawn to scale in centimeters, the stent shows its narrowest lumen in millimeters and the peak velocity at each of the three Doppler points.',
  ],
  ['The buttons compare the same patient with the stent open and with the waist.', 'The same patient is compared with the stent open and with the waist.'],
  ['The buttons compare the TIPS and the DIPS in the same patient.', 'The TIPS and the DIPS are compared in the same patient.'],
  ['The “Gastric varices” talk plays both procedures.', 'Both procedures are described in “Gastric varices”.'],
  ['The buttons compare the two in the same patient.', 'The two are compared in the same patient.'],
  ['Four states of decompensated cirrhosis, each from its slide.', 'Four states of decompensated cirrhosis, each from its section above.'],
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
  ['Every later slide changes these values.', 'Every later section changes these values.'],
  ['The chart plots each later state against this one:', 'The graph plots each later state against this one:'],
  ['In the flow view, the figure shows a higher flow through the dilated splanchnic arteries.', 'Flow through the dilated splanchnic arteries is higher.'],
  ['in health, and {map:mean} ÷ {co} in this case, clearly lower.', 'in health, and {map:mean} ÷ {co} in this patient, clearly lower.'],
  ['and the blood volume on this slide is the result.', 'and the blood volume here is the result.'],
  ['The Kidney tab of the Tests card shows both.', ''],
  ['The slider sets the splanchnic arteriolar tone.', 'Here the splanchnic arteriolar tone is varied.'],
  [
    'On the chart, the lower panel shows the splanchnic arterial inflow and the portal pressure rising together from healthy, and dragging the slider moves a ring off the last state.',
    'In the graph, the lower panel shows the splanchnic arterial inflow and the portal pressure rising together from healthy.',
  ],
  ['and the chart\'s blood volume ends above baseline.', 'and the blood volume ends above baseline.'],
  // Landmark trials
  ['The card ticks each entry rule the model can read from this man:', 'Of the entry rules, the model can read three from this man:'],
  ['Throughout this talk the model shows the mechanism,', 'Throughout, the model shows the mechanism,'],
  ['Each trial\'s own numbers are on its card.', 'Each trial\'s own numbers are given with it.'],
  ['The three buttons set how strongly this patient responds.', 'Three strengths of response are compared in this patient.'],
  [
    '(the “Resuscitating an acute variceal bleed” talk shows it), so this slide shows his blood pressure and heart rate instead.',
    '(see “Resuscitating an acute variceal bleed”), so his blood pressure and heart rate are shown instead.',
  ],
  ['The chart is the model\'s:', 'The graph is the model\'s:'],
  ['so the chart never pools them into one number.', 'so they are never pooled into one number.'],
  ['are two of the largest differences in this talk.', 'are two of the largest differences in these notes.'],
  ['How do you read a ratio on this chart?', 'How do you read a ratio on a forest plot?'],
  ['and those numbers are on the trial cards.', 'and those numbers are given with each trial.'],
  // Carvedilol
  [
    'The chart shows the first visit as Baveno VIII draws it, lit for her own LSM and platelet count.',
    'The algorithm is the first visit as Baveno VIII draws it, applied to her LSM and platelet count.',
  ],
  ['so the first-visit algorithm, lit for her new LSM and platelet count, now ends at carvedilol.', 'so the first-visit algorithm, applied to her new LSM and platelet count, now ends at carvedilol.'],
  ['The three buttons set the strength of her HVPG response:', 'Three strengths of her HVPG response are compared:'],
  ['The renin and urine sodium tiles show what her kidney is doing about the ascites.', 'The renin and urine sodium show what her kidney is doing about the ascites.'],
  ['HRS-AKI comes on the next slide.', 'HRS-AKI follows.'],
  ['The kidney tiles show why a large bleed puts the kidney at risk:', 'The renal measurements show why a large bleed puts the kidney at risk:'],
  ['The chart reads her blood pressure from the model;', 'The algorithm reads her blood pressure from the model;'],
  ['Carvedilol is still on in the model on this slide, which is the state that triggers the rule.', 'Carvedilol is still on in the model here, which is the state that triggers the rule.'],
  ['; the chart takes the held drug as the case\'s own facts.', '; the held drug is a fact of the case.'],
  ['so the chart also lights that TIPS and liver transplant may be considered (4.10, weak).', 'so the algorithm also shows that TIPS and liver transplant may be considered (4.10, weak).'],
  ['; the next slide stops the drug for a month.', '; next, the drug is stopped for a month.'],
  // Encephalopathy
  ['In the first-pass view, orange is splanchnic venous blood', 'In the first-pass coloring, orange is splanchnic venous blood'],
  ['(the encephalopathy risk tile, an index and not a clinical score)', '(the encephalopathy risk, an index and not a clinical score)'],
  ['; the risk index stays as on the last slide.', '; the risk index stays as above.'],
  ['The order of treatment is the deck\'s own teaching;', 'The order of treatment is the authors\' teaching;'],
  ['so the slide shows only the velocity and leaves the thrombosis risk to this note.', 'so only the velocity is shown, and the thrombosis risk is left to this note.'],
  ['The next slide shows the state two months later.', 'The state two months later follows.'],
  [
    'The flow lens on the figure shows the extra portal blood reaching the liver again, and less of it bypassing the liver through shunts.',
    'More portal blood reaches the liver again, and less of it bypasses the liver through shunts.',
  ],
  ['The model\'s encephalopathy risk tile is High at both diameters', 'The model\'s encephalopathy risk is High at both diameters'],
  ['calculated by the model from the state on screen;', 'calculated by the model from the current state;'],
  ['so this chart shows the shunted share of the blood beside the PSG.', 'so this graph shows the shunted share of the blood beside the PSG.'],
  // Gastric varices
  ['(9, as the bleed algorithm later in this talk says)', '(9, as the bleed algorithm below says)'],
  ['so the fundal varix shows only as its tile.', 'so the fundal varix is given only as a number.'],
  ['The shunt is the route BRTO uses, later in this talk.', 'The shunt is the route BRTO uses, described below.'],
  [
    'This is the gastric half of the acute variceal bleeding algorithm of Baveno VIII (Fig. 3), lit for the patient on the slide.',
    'This is the gastric half of the acute variceal bleeding algorithm of Baveno VIII (Fig. 3), applied to this patient.',
  ],
  [
    'The Child–Pugh score and fitness for TIPS are facts of the case, so the chart takes them from the slide: she is fit.',
    'The Child–Pugh score and fitness for TIPS are facts of the case: she is fit.',
  ],
  ['The next slide carries out the TIPS.', 'The TIPS follows.'],
  ['Does the chart send him to a TIPS?', 'Does the algorithm send him to a TIPS?'],
  ['because this slide reads it just after the TIPS:', 'because it is measured just after the TIPS:'],
  ['The buttons compare the shunt open and closed.', 'The shunt is compared open and closed.'],
  ['The varix obliterated on the previous slide stays occluded.', 'The varix obliterated above stays occluded.'],
  [
    'The ring is the patient of the first slide, shunt open; the other two rings show what closing the shunt would do at the same HVPG.',
    'The ring is the patient of the first section, shunt open; the other two rings show what closing the shunt would do at the same HVPG.',
  ],
  // Lowering portal pressure
  ['The tile shows the percent fall from the untreated patient;', 'The percent fall is from the untreated patient;'],
  ['The full management sequence is in the “Resuscitating an acute variceal bleed” talk.', 'The full management sequence is in “Resuscitating an acute variceal bleed”.'],
  ['; the APP tile is the MAP minus the intra-abdominal pressure', '; the APP is the MAP minus the intra-abdominal pressure'],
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
  [
    'Read each case and its pressure ladder and locate the resistance; one tap then shows where the pressure is lost.',
    'Read each case and its pressure profile and locate the resistance, then where the pressure is lost.',
  ],
  ['Locate the resistance from a short case and its pressure ladder', 'Locate the resistance from a short case and its pressure profile'],
  ['Why are varices rare in this case?', 'Why are varices rare in this patient?'],
  ['; on the ladder the pressure drop is one station further downstream.', '; in the pressure profile the drop is one station further downstream.'],
  [
    'The ladder shows the difference: the pressure drop is at the thrombus in case 2 and in the portal venules in case 5.',
    'The pressure profile shows the difference: the drop is at the thrombus in case 2 and in the portal venules in case 5.',
  ],
  [
    'On the ladder the pressure drop is at the thrombus in case 2 and in the portal venules in case 5.',
    'In the pressure profile the drop is at the thrombus in case 2 and in the portal venules in case 5.',
  ],
  ['Six ladders, six levels of resistance', 'Six pressure profiles, six levels of resistance'],
  ['Read the ladders in order of level.', 'Read the profiles in order of level.'],
  ['and portal vein Doppler distinguishes them, as the next slide shows.', 'and portal vein Doppler distinguishes them, as follows.'],
  ['The largest pressure drop on the ladder identifies the level', 'The largest pressure drop in the profile identifies the level'],
  [
    'The “Sites and causes of portal hypertension” talk teaches the same six sites in order, one per slide; this talk is its case-based counterpart.',
    'The same six sites are taught in order in “Sites and causes of portal hypertension”; these notes are its case-based counterpart.',
  ],
  [
    'Tap Pressure drop: the sinusoids light up and the veins upstream and downstream of them stay pale.',
    'The pressure drop lies across the sinusoids; the veins upstream and downstream of them carry none.',
  ],
  [
    'Tap Pressure drop: nothing lights up, because no vessel between the splanchnic bed and the heart carries the resistance.',
    'No vessel between the splanchnic bed and the heart carries a pressure drop, because none of them carries the resistance.',
  ],
  ['Tap a case to see its pressure from gut to heart.', ''],
  // Who should get a TIPS
  ['read the shares on the card, not a number from memory.', 'read the shares as given, not a number from memory.'],
  ['inside the windows the card lists for Child–Pugh C and for Child–Pugh B with active bleeding,', 'inside the windows given for Child–Pugh C and for Child–Pugh B with active bleeding,'],
  ['; the talks keep the Baveno VIII meaning.', '; these notes keep the Baveno VIII meaning.'],
  ['The bridge itself is in the “Resuscitating an acute variceal bleed” talk.', 'The bridge itself is in “Resuscitating an acute variceal bleed”.'],
  ['; the card gives its numbers.', '; its numbers are given with it.'],
  ['The kidney tiles show why the fluid stops forming:', 'The renal measurements show why the fluid stops forming:'],
  ['and a high MELD makes a poor candidate (next slide).', 'and a high MELD makes a poor candidate (next section).'],
  [
    'His heart is the model\'s Right heart failure with tricuspid regurgitation patient, here on top of his cirrhosis;',
    'His heart is that of right heart failure with tricuspid regurgitation, here on top of his cirrhosis;',
  ],
  ['(the “Congestion: SOS, the heart and the IVC” talk)', '(see “Congestion: SOS, the heart and the IVC”)'],
  ['The card is the rifaximin trial,', 'This is the rifaximin trial,'],
  // Recompensation
  ['What lowered the portal pressure most in this case?', 'What lowered the portal pressure most in this patient?'],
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
  ['What lowered the HVPG in this case?', 'What lowered the HVPG in this patient?'],
  // What the scope sees
  ['The app grades a varix by size alone.', 'Here a varix is graded by size alone.'],
  ['The endoscopic view draws the difference.', ''],
  [
    'The Small button shows the patient with clinically significant portal hypertension (CSPH); the Large button returns to the decompensated patient the slide opens on.',
    'The small varix is in the patient with clinically significant portal hypertension (CSPH); the large one is in the decompensated patient.',
  ],
  ['Every slide in this talk keeps that patient.', 'The same patient is used throughout.'],
  ['; the switch overrides that rule only to show that red wale marks and size are separate findings.', '.'],
  ['so this slide shows the fundus from outside.', 'so the fundus is shown from outside.'],
  ['The “Gastric varices” talk follows one patient with a fundal varix.', '“Gastric varices” follows one patient with a fundal varix.'],
  ['The model has no gastric mucosa, so the card carries the difference.', 'The model has no gastric mucosa, so the difference is described rather than drawn.'],
  ['The model draws the varix, not the ulcer, so the card carries the steps.', 'The model draws the varix, not the ulcer, so the steps are described rather than drawn.'],
  // Choosing a treatment
  ['Five cases, one slide each:', 'Five cases, one section each:'],
  ['The “Preventing the next variceal bleed” talk follows this plan step by step.', 'This plan is followed step by step in “Preventing the next variceal bleed”.'],
  ['The same man as the slide before, four weeks after the TIPS.', 'The same man as above, four weeks after the TIPS.'],
  ['The fluid card divides hepatic lymph formation', 'The fluid balance divides hepatic lymph formation'],
  ['The same man as the slide before, six months after anticoagulation started.', 'The same man as above, six months after anticoagulation started.'],
  ['; the next slide shows the chart.', '; the algorithm follows.'],
  ['The same woman as the slide before, six months after anticoagulation started.', 'The same woman as above, six months after anticoagulation started.'],
  // Portal circulation
  ['On the figure, in the origin view, each vein keeps the color of its source,', 'Colored by origin, each vein keeps the color of its source,'],
  ['The ladder runs from the splanchnic veins to the right atrium,', 'The pressure profile runs from the splanchnic veins to the right atrium,'],
  ['The dashed line is the healthy reference, used on every slide.', 'The dashed line is the healthy reference, used throughout.'],
  ['; the “Measuring HVPG and PPG” talk explains it.', ' (see “Measuring HVPG and PPG”).'],
  ['; the “Ascites: why it forms and how it is treated” talk returns to it.', ' (see “Ascites: why it forms and how it is treated”).'],
  ['In this case of compensated cirrhosis, the HVPG is {hvpg}.', 'In this patient with compensated cirrhosis, the HVPG is {hvpg}.'],
  ['The “Decompensation and recompensation” talk follows the stages in order.', 'The stages are followed in order in “Decompensation and recompensation”.'],
  ['The ring is the CSPH liver of the slide before.', 'The ring is the CSPH liver above.'],
  // Liver stiffness
  ['Drag Fibrosis to carry his LSM across the four values.', ''],
  ['Drag the slider to move the fibrosis and watch the septa thicken as the LSM and the HVPG rise.', 'As fibrosis advances, the septa thicken and the LSM and the HVPG rise.'],
  ['Drag Fibrosis to move her across the cut-offs.', ''],
  ['The lit branches are her path.', 'Her path runs through the algorithm.'],
  ['The chart is Baveno VIII Fig. 1, for a patient with suspected cACLD.', 'The algorithm is Baveno VIII Fig. 1, for a patient with suspected cACLD.'],
  ['She is a new patient, not the woman of the spleen slides, whose platelets are lower.', 'She is a new patient, not the woman of the spleen sections, whose platelets are lower.'],
  ['; the chart follows the statement.', '; the algorithm here follows the statement.'],
  ['Congestion and obesity, on the earlier slides,', 'Congestion and obesity, above,'],
  // Collaterals and varices
  ['On the flow view, vessels that carry little blood in health fill as the collaterals open.', 'Vessels that carry little blood in health fill as the collaterals open.'],
  ['On the flow view, the varices and the azygos vein carry flow they barely carry in health.', 'The varices and the azygos vein carry flow they barely carry in health.'],
  [
    'On the scope the marks run lengthwise along the varix, where its wall is thinnest; with the wall stress on the last slide,',
    'At endoscopy the marks run lengthwise along the varix, where its wall is thinnest; with the wall stress above,',
  ],
  ['How each sign is graded at endoscopy is taught in the “What the scope sees” talk.', 'How each sign is graded at endoscopy is taught in “What the scope sees”.'],
  ['The card sets two trials of carvedilol against banding side by side', 'Two trials set carvedilol against banding'],
  [
    'Who gets it, and when, is taught on one patient in the “Carvedilol, from the first visit to stopping” talk.',
    'Who gets it, and when, is taught on one patient in “Carvedilol, from the first visit to stopping”.',
  ],
  [
    'The first days of the bleed are taught in the “Resuscitating an acute variceal bleed” talk, and what follows it in the “Preventing the next variceal bleed” talk.',
    'The first days of the bleed are taught in “Resuscitating an acute variceal bleed”, and what follows it in “Preventing the next variceal bleed”.',
  ],
  ['The ring is decompensated cirrhosis; the point is CSPH, the first slide\'s patient.', 'The ring is decompensated cirrhosis; the point is CSPH, the patient of the first section.'],
  // Doppler ultrasound of TIPS
  ['(Bolondi and colleagues, Radiology 1991; the “Doppler of the portal system” talk shows it)', '(Bolondi and colleagues, Radiology 1991; see “Doppler of the portal system”)'],
  ['Tap Proximal, Mid or Distal to move the Doppler gate; that third of the stent is lit.', ''],
  ['Tap Baseline down: shifting the baseline', 'Shifting the baseline'],
  ['The tile compares with the patent stent.', 'The values are compared with the patent stent.'],
  ['Tap Proximal, Mid or Distal to move the stenosis along the stent; the gate follows it.', ''],
  ['; a longer narrowing mid stent is the Waist on the stent card.', '; a longer narrowing mid stent is a waist.'],
  ['Drag Stent stenosis toward Patent and watch the branch turn back toward the stent.', 'As the stenosis is relieved, flow in the branch turns back toward the stent.'],
  ['Tap the buttons to compare the stenosed and the dilated stent.', 'The stenosed and the dilated stent are compared.'],
  ['; the jet itself is the reading on the stenosis slide.', '; the jet itself is the reading in the stenosis section.'],
  // Cause treated
  ['in the studies on the previous slide most patients', 'in the studies above most patients'],
  ['The same man as the slide before.', 'The same man as above.'],
  ['and the chart is read on its HVPG branch alone.', 'and the algorithm is read on its HVPG branch alone.'],
  ['The same woman as the slide before, on the plane of the CSPH criteria.', 'The same woman as above, on the plane of the CSPH criteria.'],
  ['The four patients on one chart, the HVPG over two years against the CSPH line.', 'The four patients on one graph, the HVPG over two years against the CSPH line.'],
  ['The hepatitis C patients are the deck’s own slides.', 'The hepatitis C patients are the ones above.'],
  ['The MASLD and alcohol patients have one year in the deck;', 'The MASLD and alcohol patients have one year above;'],
  // Sites and causes
  // (on paper nothing lights: the numbers stand on the figure at once)
  ['The numbers light in turn along the route, through both lobes;', 'The numbers follow the route, through both lobes;'],
  // (TIPS complete 17: the table reads 6.8 against 2.7 mmHg, not "only a little lower"; his pick on the PSG card, 14 Dec 9:18 AM ET, which carried this rewording)
  ['and a 12 mm stent only a little lower,', 'and a 12 mm stent lower still,'],
  ['The profile in the data card runs from the splanchnic veins to the right atrium:', 'The pressure profile runs from the splanchnic veins to the right atrium:'],
  // (the notes print this slide's figure colored by congestion, so a sentence about the pressure-drop coloring described a figure the reader cannot see (Sites 7, 14 Dec))
  ['On the pressure drop view, the thrombosed veins stand out.', ''],
  ['Tap Normal heart and the whole profile returns to the dashed healthy line.', 'With a normal heart, the whole profile lies on the dashed healthy line.'],
  ['Tap a patient to see the pressure from gut to heart.', ''],
  ['Read each ladder from gut to heart: the biggest drop marks the resistance.', 'Read each profile from gut to heart: the biggest drop marks the resistance.'],
  // (the key line above says it: "Read each profile from gut to heart")
  ['Read each ladder from left to right. ', ''],
  [
    'The “Where is the resistance?” talk gives six unnamed patients to place on these same sites, as practice after this one.',
    'Six unnamed patients to place on these same sites, as practice, are in “Where is the resistance?”.',
  ],
  // Portal pressure as a circuit
  ['The same meal in cirrhosis follows two slides later.', 'The same meal in cirrhosis follows two sections later.'],
  ['The tiles compare with the healthy liver on the first slide;', 'The values are compared with the healthy liver of the first section;'],
  ['The buttons apply two drugs to this liver.', 'Two drugs are applied to this liver.'],
  [
    'The chart draws the PSG and the shunted share of the blood at each stent width, and the ring is this stent:',
    'The graph draws the PSG and the shunted share of the blood at each stent width, and the ring is this stent:',
  ],
  ['Drag Stent width and the ring follows.', ''],
  ['read off the chart.', 'read off the graph.'],
  ['Drugs that lower Q or R are covered in the “Lowering portal pressure” talk.', 'Drugs that lower Q or R are covered in “Lowering portal pressure”.'],
  ['The meal plays over a few seconds here.', ''],
  ['The figure plays PARTO;', 'The figure shows PARTO;'],
  ['The ghost reading is the pre-TIPS study,', 'The earlier reading is the pre-TIPS study,'],
  ['In the EVL walk,', 'In the EVL series,'],
  ['Switch to propranolol. What happens to the portal vein pressure, and why?', 'If the patient is switched to propranolol, what happens to the portal vein pressure, and why?'],
  ['With hepatologists, skip the question.', ''],
  // Two inflows
  ['Later slides show hepatic artery Doppler,', 'Hepatic artery Doppler, described later, shows'],
  ['The Oxygen button shows portal blood only slightly darker than arterial blood;', 'Colored by oxygen, portal blood is only slightly darker than arterial blood;'],
  ['The Oxygen button shows the sinusoids brightening.', 'Colored by oxygen, the sinusoids brighten.'],
  ['With the Oxygen button on, the saturation of blood entering the sinusoids rises', 'The saturation of blood entering the sinusoids rises'],
  ['Switch the buffer off', 'Without the buffer'],
  ['The lines end at the values of the patient on the clot slide,', 'The lines end at the values of the patient with the clot,'],
  // MASLD
  ['On the chart the missing share is the vertical gap between the lines.', 'In the graph the missing share is the vertical gap between the lines.'],
  ['so the SSM tile does not decide her case.', 'so the SSM does not decide her case.'],
  ['The model has no drug for this, so the card holds the rules.', 'The model has no drug for this, so the rules are given in words.'],
  // Same gradient, two lesions
  ['every other number on the next slides is what the model then gives.', 'every other number that follows is what the model then gives.'],
  ['Read each ladder from the gut at the left to the right atrium at the right.', 'Read each profile from the gut at the left to the right atrium at the right.'],
  ['Which part of the ladder does the HVPG read?', 'Which part of the profile does the HVPG read?'],
  [
    'The talk adds a portal vein clot, then right heart failure with tricuspid regurgitation, then takes each away.',
    'A portal vein clot is added, then right heart failure with tricuspid regurgitation, then each is taken away.',
  ],
  ['The chart starts at the patient before the clot.', 'The graph starts at the patient before the clot.'],
  ['Put both lesions back and press the buttons.', ''],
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
const ROOM = /\b(?:the room|Ask the room|Wait for the room)\b/;
function plainSentence(s: string): string {
  const t = s.trim();
  // (a sentence that only says what the simulation leaves out: plain.ts)
  if (PLAIN_DROP.some((re) => re.test(t))) return '';
  // (a sentence that names the Next key is the speaker's alone, as the notes always left it: handout.ts forSpeaker)
  if (/\bNext\b/.test(t)) return '';
  if (DIRECTION.test(t)) {
    const after = /^[^:]{1,60}:\s+(.+)$/.exec(t)?.[1];
    if (after) return after[0]!.toUpperCase() + after.slice(1);
    return /\d/.test(t) ? s : '';
  }
  if (ROOM.test(t) && !/\d/.test(t)) return '';
  return s;
}

/** The notes' words for a talk's words: TEXTBOOK's pairs, then the general pass, sentence by sentence. Text with no app words comes back as it was. */
export function textbook(t: string): string {
  if (!t) return t;
  // (the captions that say where the engine parts from patients go whole before any pair reads the words: prose.ts)
  let out = withoutLimits(t);
  for (const [from, to] of TEXTBOOK) if (out.includes(from)) out = out.split(from).join(to);
  for (const [from, to] of PLAIN) out = typeof from === 'string' ? out.split(from).join(to) : out.replace(from, to);
  for (const [from, to] of PROSE) out = typeof from === 'string' ? out.split(from).join(to) : out.replace(from, to);
  out = out.replace(/\b[Tt]he “([^”]+)” talks?\b/g, "“$1”");
  // (house style is US: the British forms a source's words carry)
  for (const [re, to] of US_SPELLING) out = out.replace(re, to);
  // (a figure of the guideline is never read as this handout's own: "Baveno VIII (Fig. 3)" is "Baveno VIII (its Fig. 3)", "(9.10a, Fig. 5)" is "(9.10a, Baveno VIII Fig. 5)")
  out = out.replace(/Baveno VIII \((Figs?\. \d)/g, 'Baveno VIII (its $1').replace(/(\(\d+\.\d+[a-z]?, )(Figs?\. \d)/g, '$1Baveno VIII $2');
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
  const slides = d.slides.map((s0): Slide => { const s = real(s0); return {
    ...s, kicker: textbook(s.kicker), title: textbook(s.title), line: tb(s.line), caveat: tb(s.caveat), notes: tb(s.notes), cite: tb(s.cite), vignette: tb(s.vignette), question: tb(s.question),
    caseQ: tb(s.caseQ), ask: askOf(s.ask), interact: s.interact ? { ...s.interact, prompt: textbook(s.interact.prompt) } : s.interact,
  }; });
  once(slides);
  return {
    ...d, slides, title: textbook(d.title), summary: textbook(d.summary), objectives: d.objectives.map(textbook), checks: d.checks.map(([q, a]) => [textbook(q), textbook(a)] as [string, string]),
    sections: d.sections?.map(([name, keys]): [string, string[]] => [textbook(name), keys.map(textbook)]),
  };
}

/** The words of a block that prints no figure: a sentence that points at "the figure" or at a view of it ("In cross-section,", "Colored by oxygen,") says nothing where there is none.
 *  A sentence "The figure shows X; Y" keeps what follows its semicolon; a clause about the figure inside a longer sentence
 *  ("and by less than the figure shows") goes with its comma. Said by the generator, once, for every talk (G3, 14 Dec). */
const FIG_VERB = String.raw`(?:and the map )?(?:shows?|compares?|draws?|plays?|is|lets)\b`;
const FIG_SENTENCE = new RegExp(String.raw`^(?:In the \w+ view, |On the figure, )?[Tt]he (?:flow lens on the )?figure ${FIG_VERB}`);
export function withoutFigureWords(t: string): string {
  if (!/figure|[Cc]olored by|[Ii]n cross-section/.test(t)) return t;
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
  [/\b([Hh])aem(o|a)/g, '$1em$2'], [/\banaemi/g, 'anemi'], [/\bischaemi/g, 'ischemi'], [/\boesophag/g, 'esophag'], [/\bdiarrhoea/g, 'diarrhea'],
  [/\btumour/g, 'tumor'], [/\bcolour/g, 'color'], [/\bcentre\b/g, 'center'], [/\bcaesarean/g, 'cesarean'], [/\bCaesarean/g, 'Cesarean'], [/\bpaediatric/g, 'pediatric'], [/\bfoetal/g, 'fetal'],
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

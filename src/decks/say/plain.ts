// The printed Lecture notes state the medicine, never the machine behind the figures (owner, 14 Dec 2026: "the notes keep saying 'on this model' who fucking cares. Just speak about
// facts medical. Don't say in this model albumin raises whatever… just say what albumin does. Don't mention the model in the notes or stuff like that. Humanized medical textbook").
// The talks keep their own words on the slides and in the Presenter view, where the speaker stands beside the running patient; the notes take these words after TEXTBOOK's (textbook.ts).
//
// PLAIN: each pair is the words after TEXTBOOK and the notes' words in their place, in the order they apply; '' leaves them out. A sentence whose behaviour is the patient's own
// physiology says it as fact ("In the model a meal causes" becomes "A meal causes"). A sentence that only says what the simulation leaves out, or where its numbers part from patients,
// goes whole (PLAIN_DROP): a textbook does not describe the limits of a machine it never mentions. A number is never typed here (src/clinical/facts.ts): the pairs key on the words
// around it, and a regular expression stands in where the words sit on both sides of one. The validated risk models of the guidelines (ANTICIPATE) stay "validated models".
export const PLAIN: readonly (readonly [string | RegExp, string])[] = [
  // The graphs: each point is one degree of cirrhosis, not "the model's cirrhosis"
  ["the model's cirrhosis from", 'cirrhosis from'],
  [/ ?One model patient(?: per point)?[;:] real \w+ vary far more\./g, ''],
  ["as a fraction of the model's tear stress", 'as a fraction of the tear stress'],
  ["The numbers are the model's for this one patient", 'The numbers are for this one patient'],
  ['; in the model it follows the pressure at once', ''],
  ["timed to the model's heart rate, not a modeled ECG", 'timed to the heart rate, not a recorded ECG'],
  ["timed to the model's heartbeat, not a modeled ECG", 'timed to the heartbeat, not a recorded ECG'],
  ["The model's endoscope stays", 'The endoscope here stays'],
  ['Neither guideline gives a figure for it; the numbers are the model\'s', 'Neither guideline gives a figure for it; the numbers shown are illustrative'],
  ["Neither guideline gives a figure for these effects; the numbers are the model's", 'Neither guideline gives a figure for these effects; the numbers shown are illustrative'],
  [", so these numbers are the model's", ', so these numbers are illustrative'],
  // The encephalopathy risk: an index, named as one
  ['and a model HE risk index', 'and an HE risk index'],
  ["The model's HE risk index", 'The HE risk index'],
  ['the model’s HE risk index', 'the HE risk index'],
  ["the model's index of encephalopathy risk", 'an index of encephalopathy risk'],
  // Measuring HVPG and PPG; inside the lobule; where the resistance lies
  ['In the model the stain shows', 'The stain shows'],
  // Portal vein thrombosis
  // (a reading he qualified as the simulation's, 20 Dec, prints as this patient's course: the qualification stays, the machine is not named)
  ['In the untreated simulation the vein stays blocked', "Left untreated, this patient's vein stays blocked"],
  ['The model does not draw the percentage; it is read', 'The percentage is read'],
  ['What does the model show for the thrombus and the HVPG?', 'What happens to the thrombus and the HVPG?'],
  ['The model has no collaterals yet at this point, as in recent PVT', 'No collaterals have formed yet, as in recent PVT'],
  // Non-cirrhotic portal hypertension
  // Congestion: SOS, the heart and the IVC
  ['Which heart disease congests the liver', 'Which heart disease causes hepatic congestion'],
  // Pregnancy
  ['The model returns to baseline at once; in patients it takes about', 'After delivery the circulation returns to baseline over about'],
  // The next bleed
  // The hyperdynamic circulation
  ['In the model the kidney does retain sodium: its urine sodium', 'The kidney retains sodium: urine sodium'],
  ['In the model, eight units of red cells', 'Eight units of red cells'],
  ['; the model compresses it to show its direction', ''],
  // Meso-Rex bypass
  ['The model is adult-sized: read its numbers as', 'The numbers are adult values: read them as'],
  ['In the model the cavernoma', 'The cavernoma'],
  ['In the model liver stiffness stays normal', 'Liver stiffness stays normal'],
  ['the model reads above normal hepatic flow', 'hepatic flow is above normal'],
  ['In the model this takes months', 'This takes months'],
  ['The rows compare the child before and after, and the other shunts, with the same model', 'The rows compare the child before and after, and with the other shunts'],
  // MASLD; same gradient, different patients
  ['In the model fibrosis regresses evenly', 'Here fibrosis regresses evenly'],
  ['In the model, a ', 'A '],
  // The kidney
  ["The model's kidney reads the sinusoidal gradient", 'The kidney responds to the sinusoidal gradient'],
  ['In the model the kidney reads this underfilling: its renin', 'The kidney senses this underfilling: its renin'],
  [': the model has no GFR or creatinine, and no guideline', ', and no guideline'],
  ['In the model, renin falls as', 'In this patient, renin falls as'],
  ['In patients, tense ascites also', 'Tense ascites also'],
  ['; the model has no GFR or creatinine and does not diagnose HRS-AKI', ''],
  [', which the model, with no creatinine, does not show', ''],
  ['In the model the albumin raises', 'The albumin raises'],
  // Landmark trials
  ['Landmark trials, replayed on the model', 'Landmark trials in portal hypertension'],
  ['; say which the model cannot check', ' and say which rest on the history alone'],
  ['The model shows the pressure and flow each treatment changes', 'Pressure and flow show how each treatment works'],
  ['What can the model show about a trial, and what can it not?', 'What can pressure and flow show about a trial, and what can they not?'],
  ['It shows the mechanism, such as the fall in pressure; it cannot show how many', 'They show the mechanism, such as the fall in pressure; they cannot show how many'],
  // Albumin
  ['In the model a second and third albumin', 'A second and third albumin'],
  [
    "The model's kidney has no filtration rate or creatinine, so it shows no AKI; what it shows after the paracentesis is the sodium balance and renin a day later, compared with and without albumin",
    'The figure compares the sodium balance and renin a day after the paracentesis, with and without albumin',
  ],
  ['In the model a higher serum albumin', 'A higher serum albumin'],
  [
    "The model has no filtration rate or creatinine, and its time course is not a patient's: it sets the serum albumin at its target at once, " +
      'where in patients repeated infusions raise it slowly and by less',
    'In patients repeated infusions raise the serum albumin slowly, and by less than the figure shows',
  ],
  ['In the model, what does', 'What does'],
  ['In the model, two more albumin infusions', 'Two more albumin infusions'],
  ["This is the model's behavior, not a guideline statement", 'No guideline statement addresses it'],
  ['In the model each extra albumin', 'Each extra albumin'],
  // Ascites
  ['In the model the liver makes', 'Here the liver makes'],
  [
    'The model generates ascites from sinusoidal pressure and serum albumin; its kidney balances sodium and has no filtration rate or creatinine',
    'Ascites forms as the sinusoidal pressure rises and the serum albumin falls',
  ],
  ["The time-lapse runs the model's disease clock over two months", 'The time-lapse covers two months'],
  ['In the model a healthy liver makes', 'Here a healthy liver makes'],
  [', and in the model only those patients develop ascites', ', and only those patients develop ascites'],
  ['Resistance in the hepatic veins congests a liver that is not yet fibrotic', 'A block in the hepatic veins leaves the liver congested before any fibrosis forms'],
  [/ ?The abdominal perfusion pressure is [^(]*\(the model's kidney balances sodium and has no filtration rate or creatinine\)\./g, ''],
  ['In the model, albumin raises', 'Albumin raises'],
  [
    "The model's kidney balances sodium but has no serum sodium, filtration rate or creatinine, so no AKI or hyponatremia shows, and in patients",
    'In patients',
  ],
  ['In the model, diuretics act', 'Diuretics act'],
  [
    'The model\'s kidney has no filtration rate or creatinine, and no systolic pressure is set, so these values are set for the case, not read from the model',
    'These values are given with the case',
  ],
  [
    "The timing is the model's, not a patient's; its kidney has no filtration rate or creatinine, and the graph shows the order of events and the size of each effect",
    'It shows the order of events and the size of each effect, not the exact timing in a patient',
  ],
  // Budd–Chiari
  ['; the model does not simulate the cause', ''],
  ['In the model it lowers portal pressure', 'It lowers the portal pressure'],
  ['; the model has no laboratory values', ''],
  // Carvedilol
  [' (model values)', ''],
  // Treating the cause
  // (H5 item 1: the case is on carvedilol, so print drops the model's note rather than state it as a clinical fact)
  [' Note: in the model the patient is off carvedilol, so the changes that follow come from treating the cause alone.', ''],
  [' The model shows him off carvedilol throughout.', ''],
  [' In the model she is off carvedilol, so the changes that follow come from treating the cause alone.', ''],
  [', and the LSM line comes from the model', ''],
  // Choosing a treatment
  ['The model leaves the anticoagulant off here', 'The anticoagulant is left off here'],
  // The circuit; the circulation; a day of portal pressure; Doppler
  ["The fibrosis axis is the model's own scale", 'The fibrosis axis is a relative scale'],
  ['The model has no daily rhythm, so its fasting value is a baseline', 'The fasting value here is a baseline'],
  ['In the model a meal causes', 'A meal causes'],
  [' of model time', ''],
  ['The model calculates its HVPG from mean pressures', 'The HVPG is calculated from mean pressures'],
  ['In the model, when held, the strain builds', 'When held, the strain builds'],
  ['In the model, saline and breathing', 'Saline and breathing'],
  // Encephalopathy
  [
    'In the model the varices enlarge as soon as the shunt closes and ascites accumulates within days; in patients the varices take weeks to months, and the ascites is slower too',
    'After the shunt closes, the varices enlarge and ascites accumulates over weeks to months',
  ],
  // What the scope sees; gastric varices
  [': in the model a varix follows a falling gradient over weeks', ': a varix follows a falling gradient over weeks'],
  ["; at her gradient the model's esophageal varix does not grow", '; at her gradient the esophageal varix does not grow'],
  [
    '; the model closes the same gastrorenal shunt for all three, so the fundal varix and the PPG follow BRTO identically, and it does not draw a remnant varix',
    '; all three close the same gastrorenal shunt',
  ],
  ['In the model the gastrorenal shunt stays open', 'The gastrorenal shunt stays open'],
  [', and in the model the esophageal varix runs', ', and the esophageal varix runs'],
  // Sites
  ['The model gives sinusoidal obstruction syndrome a protein-rich ascites; in patients it varies, and of', 'In sinusoidal obstruction syndrome the ascitic protein varies, and of'],
  // Liver and spleen stiffness
  ['In the model, SSM falls within days', 'SSM falls within days'],
  // Collaterals and varices; treatment
  ['Over six months in the model (years in a patient)', 'Over years'],
  [
    'The model shows the HVPG response; the fall in decompensation is a trial result the model does not simulate',
    'The figure shows the HVPG response; the fall in decompensation is a trial result',
  ],
  [/; the model holds each drug's effect and draws this as a smaller fall \([^)]*\),/g, ','],
  ['In the model propranolol lowers the HVPG', 'Here propranolol lowers the HVPG'],
  ["are the model's peak and first-minutes effects, not their", 'show their peak effect of the first minutes, not their'],
  ["its size here is the model's fitted peak, from small studies", 'its size here is the peak from small studies'],
  [' and the model has the dot back at the ring within a quarter of an hour', ', and the dot is back at the ring within a quarter of an hour'],
  ['Of the drugs, the model has carvedilol lowering it furthest, and trials find it', 'Of the drugs, carvedilol lowers it furthest here, and trials find it'],
  [', in patients and in the model,', ','],
  // TIPS Doppler
  ['Under the trace, the model draws the hepatic vein triphasic', 'The hepatic vein waveform is triphasic'],
  [/In the model the patent stent reads about [^;]*; in patients the three/g, 'In patients the velocities at the three sites'],
  ['The model draws a stenosis as', 'The figure draws a stenosis as'],
  ['In this simulated shunt, the PSG', 'As a shunt like his narrows, the PSG'],
  // Acute variceal bleed; two inflows; recompensation; ten years
  ['The model illustrates hemodilution over', 'In this patient hemodilution develops over'],
  ['as plasma volume recovers. In patients, the timing varies.', 'as plasma volume recovers; the timing varies between patients.'],
  ['In the model carvedilol lowers the HVPG', 'Carvedilol lowers the HVPG'],
  ['; the model washes the drug out over a month to show the off-drug reading', '; a month off the drug gives the off-drug reading'],
  ['; the curve is the model off the drug', '; the curve is off the drug'],
  ["Off the drug the model's CSPH persists", 'Off the drug his CSPH persists'],
  ['fibrosis advances steadily in the model.', 'fibrosis advances steadily.'],
  ['or a model such as ANTICIPATE', 'or a validated model such as ANTICIPATE'],
  [', from the model; the bilirubin, INR and creatinine are set for this man', '; the bilirubin, INR and creatinine are given with the case'],
  // Tipping points
  ['In the model the injury is', 'Here the injury is'],
  ['The model does not tell the causes apart, and its two weeks are one course: a real flare', 'A flare'],
  [
    "The model has no infection and no inflammation: it shows only the vasodilation, as a lower arterial tone, and the model's reflexes keep",
    'Only the vasodilation of infection is shown, as a lower arterial tone, and the reflexes keep',
  ],
  [', so in the model the pressure falls', ', so the pressure falls'],
  ['A real infection can take the MAP lower and cause AKI, which the model does not show', 'Infection can take the MAP lower still and cause AKI'],
  ['; the model has no oral cavity', ''],
  ['In the model fibrosis progresses', 'Here fibrosis progresses'],
  // Two lesions; TIPS candidacy; TIPS from indication to follow-up
  ['In this simulation the portal pressure falls', 'In this patient the portal pressure falls'],
  ['In the model, urine sodium rises and renin falls', 'In this patient, urine sodium rises and renin falls'],
  [/; the app's rating of it \([^)]*\) is its own/g, ''],
  [' (the model draws no chest)', ''],
  // The first paracentesis; history; the first 72 hours
  ["The figure shows the model's cirrhotic sinusoid; the numbers shown are illustrative", 'The figure shows a cirrhotic sinusoid'],
  ["the model's congested sinusoid", 'a congested sinusoid'],
  ["the model's thrombosed hepatic veins", 'the thrombosed hepatic veins'],
  ['The model has no peritoneum to seed, so its portal pressures stay normal, it makes no ascites, and this fluid', 'Her portal pressures are normal, and this fluid'],
  [", not the model's", ''],
  [': the model has no peritoneum', ''],
  ['The model has no white cells and no bacteria, so the figure and the map show his fluid as it was', 'The figure and the map show his fluid as sampled'],
  [
    "The three filled points are the model's patients; the two open ones are samples the model cannot make",
    "The filled points follow from the patients' pressures; the open ones are measured samples",
  ],
  ['The model shows the drug slowing the heart and lowering the HVPG; it cannot count bleeds', 'The figure shows the drug slowing the heart and lowering the HVPG'],
  ['The model shows the pressures each paper turned on', 'Each paper turned on these pressures'],
  ['The model shows the hemoglobin it will settle to beside', 'The hemoglobin it will settle to is shown beside'],
];

/** A sentence that only says what the simulation leaves out, or that its numbers part from patients' (owner, 14 Dec 2026): the notes leave it out whole. */
export const PLAIN_DROP: readonly RegExp[] = [
  /^(?:Note: )?[Tt]he model (?:has no|does not|cannot|can't|gives every|gives a single|calls any|resolves it|loses one|reads only|simulates)\b/,
  /^The model (?:keeps carvedilol|shows her off|gives the paracentesis|draws the varix)\b/,
  /^The model's (?:kidney|heart) (?:balances sodium (?:and|but) )?has no\b/,
  /^Model limit:/,
  /^One model patient\b/,
  /^Throughout, the model shows\b/,
  /^The model shows the pressures\./,
  /^In the model (?:every infusion is worth|velocity falls|a varix grows|a TIPS changes nothing)/,
  /^In the model, SSM is calculated\b/,
  /^With the buffer switched off in the model\b/,
  /\bis not modeled\b/,
  /\bthat slope is the model's own estimate\b/,
  /^The case uses the model/,
  /\bthe model has neither\b/,
  /\bare not in the model\b/,
  /\bis not in the model\b/,
  /^These are the model's own terms\b/,
  /^Porto-sinusoidal vascular disorder behaves like schistosomiasis in the model\b/,
  /^The points are the model's patients\b/,
  /\bnot model outputs\b/,
  /^The albumin is the model's\b/,
  /\bso it cannot repeat the trial\b/,
  /^Note: the model has no\b/,
  /\bdoes the model show best\b/,
  // (the summary table's own words: the printed notes carry the facts, not a table the reader cannot see)
  /^Each pair is a control and its treatment\b/,
  /^The HE column\b/,
];

/** The words of the notes with no word for the machine behind them (PLAIN_DROP's sentences already gone). The guidelines' validated risk models are the one "model" the notes keep. */
export const NOT_PLAIN = /\b(?:models?|model['’]s|modell?ed|modell?ing|simulat\w*)\b/i;
export const PLAIN_KEEP = /\bvalidated models?\b/g;

// The printed Lecture notes read like a textbook written by a hepatologist (owner, 14 Dec 2026: "Humanized medical textbook", and on one of the notes' sentences, "wtf kind of language
// is that"). TEXTBOOK (textbook.ts) took the app's words out and PLAIN (plain.ts) took the model's; what both leave behind is the prose of a talk that was written to be said beside a
// figure: a speaker's cue ("Ask what goes in before the endoscope."), a pointer to a part of the app or the talk ("two sections later", "the forces strip", "the rail"), a half sentence
// whose other half went with the model's words. PROSE says each of those once more, as the sentence a textbook would print. The talks keep their own words on the slides and in the
// Presenter view.
//
// Each pair is the words after TEXTBOOK and PLAIN and the notes' words in their place, in the order they apply; '' leaves them out. A number is never typed here (src/clinical/facts.ts):
// the pairs key on the words around it. tests/notes-textbook.test.ts holds every pair to words a talk still has.
import { LIMIT_WORDS, LIMIT_LEAD, LIMIT_PRINT } from '../../clinical/model-limits.ts';

export const PROSE: readonly (readonly [string | RegExp, string])[] = [
  // (words that read the printed figure wrong, or do not parse once a clause went: Dec 15 render of Treatment and The hyperdynamic circulation)
  ['adds inflow and retains sodium, water', 'adds inflow and retains sodium and water'],
  [/gradient, and the blood volume (?:here|on this slide) is the result\./g, 'gradient; the blood volume is the result.'],
  ['The red blocks mark where the pressure falls.', 'The blocks mark where the pressure falls.'],
  // (no word of how the talk was built or read in print: "(abstract read)", what only a title gave, the day a status was checked; the notes state the medicine, not the reading of it)
  [/ \(abstract read\)/g, ''],
  [/ \(abstract read, (PMID \d+)\)/g, ' ($1)'],
  [/ ?None of those three has an abstract on PubMed, so only their titles were read and none of their details are given here\./g, ''],
  [/ That status was checked on \d+ \w+ \d{4} and changes quickly\./g, ' That status changes quickly.'],
  [/\bThe abstract gives\b/g, 'The paper gives'],
  // (a formula in brackets is not an apposition between two commas: Two inflows and Doppler, 17 Dec review of the other talks)
  ['the resistive index, (peak systolic − end-diastolic velocity) / peak systolic, falls', 'the resistive index (peak systolic − end-diastolic velocity) / peak systolic falls'],
  ['A pulsatility index, (Vmax − Vmin) / Vmax, of', 'A pulsatility index (Vmax − Vmin) / Vmax of'],
  // (a paper named by its title alone, and a sentence about a picture the notes do not print: Endoscopy 4 and 5, 17 Dec; the source is listed under the words)
  [' (Clinicopathological features and treatment of ectopic varices with portal hypertension)', ''],
  [' The figure shows the rectal veins carrying portal flow to the systemic veins.', ' Rectal varices carry portal flow to the systemic veins.'],
  // (the talk's own beats are not a textbook's words: History 4)
  ['The question beat shows his HVPG before the drug; the answer shows it at 3 months,', 'His HVPG before the drug and at 3 months:'],
  // Ascites
  ['Compare the first lymph section, where the same lymphatics drained almost all the filtrate.', 'Earlier, the same lymphatics drained almost all the filtrate.'],
  [', more than in the first lymph section,', ', more than before,'],
  [
    'The forces strip below it shows the net filtration pressure across the sinusoidal wall: the hydrostatic pressure driving fluid out minus the oncotic pressure of plasma protein.',
    'The net filtration pressure across the sinusoidal wall is the hydrostatic pressure driving fluid out minus the oncotic pressure of plasma protein.',
  ],
  [
    'At this time point the two nearly match; a wider gap between them, as after a paracentesis, is what makes it grow or shrink fast.',
    'At this point the two nearly match; a wider gap between them, as after a paracentesis, makes the ascites grow or shrink fast.',
  ],
  ['Left, the schistosomiasis patient of the lobule section; right,', 'Left, the patient with schistosomiasis; right,'],
  ['holds protein back (the next section).', 'holds protein back (see below).'],
  // Albumin
  ['Sort randomized patients with spontaneous bacterial peritonitis', 'Sort and colleagues randomized patients with spontaneous bacterial peritonitis'],
  [', and by less than the figure shows.', '.'],
  [' The arrows in each row compare it with the row named after “vs” under its title.', ''],
  // The first 72 hours: the speaker's cues
  ['The hemoglobin it will settle to is shown beside the one the lab would report now. ', ''],
  ['Ask what goes in before the endoscope. The usual answer is the endoscope itself. ', ''],
  ['Ask the target, then show the trial. ', ''],
  ['Ask when, then show what the endoscopist found. ', ''],
  ['Ask, and let someone argue for waiting. ', ''],
  ['Ask whether hour 84 is too late. ', ''],
  ['Ask what this is before what to do. ', ''],
  ['The words matter at the bedside. A salvage TIPS', 'A salvage TIPS'],
  // A speaker's cue or answer left in a note, said as the sentence a textbook would print (14 Dec audit, item 7)
  ['Walk the subtraction once, aloud: serum albumin minus ascitic albumin. ', ''],
  ['Ask why two different diseases give the same fluid: in both the block', 'The two diseases give the same fluid because in both the block'],
  ['or remove it: the presenter chooses. ', 'or remove it. '],
  // Budd–Chiari
  ['The sections that follow take the steps one at a time in the same patient.', 'The steps are taken one at a time in the same patient.'],
  // Carvedilol
  // The Doppler talk, the portal vein clots, the causes treated
  [' The anticoagulant is left off here, so the change is due to the shunt alone.', ''],
  // The lobule: how the figure's cells are laid out is the figure's business
  [' Under Voronoi the figure lets the cells round the lobule in focus vary, and gives that one a cell of its own so that it meets its neighbors with no gap.', ''],
  // The portal circulation
  [' Colored by origin, each vein keeps the color of its source, and the colors run side by side into the portal vein.', ''],
  ['the drawn 100 nm is a round figure inside that range', '100 nm is a round figure within that range'],
  ['The dashed line is the healthy reference, used throughout.', 'The dashed line is the healthy reference.'],
  // The portal circuit
  // Batch 2: pointers at the picture and reading directions, said as a textbook says them
  [', so the varix is not shown here.', ': its early effect is on the portal pressure, not on the varix.'],
  ['The four patients have a similar portal vein pressure.', 'These patients have a similar portal vein pressure.'],
  ['Read down the rows as the blood flows:', 'The rows follow the path of the blood:'],
  ['Here fibrosis regresses evenly over the year', 'In this patient fibrosis regresses evenly over the year'],
  ['Here the liver makes ', 'At this point the liver makes '],
  ['Here a healthy liver makes', 'A healthy liver makes'],
  [' The endoscope here stays in the esophagus, so the fundus is shown from outside.', ''],
  [' The endoscope here stays in the esophagus, so the fundal varix is given only as a number.', ''],
  ['it is shown only here,', 'it is reported only here,'],
  ['Only the vasodilation of infection is shown, as a lower arterial tone, and', 'Infection acts through vasodilation, a lower arterial tone, and'],
  ['No vessel stands out on the figure because', 'No one vessel stands out because'],
  // Batch 3: "Here ..." said of the picture, the illustrative numbers, the Baveno carry-overs, American spelling
  ['Measured here to follow carvedilol, the HVPG is', 'Before carvedilol starts, the HVPG is'],
  ['; the numbers shown are illustrative.', '.'],
  [', so these numbers are illustrative.', '.'],
  ['the buffer shown at full occlusion', 'the buffer at full occlusion'],
  ['Here the splanchnic arteriolar tone is varied. ', ''],
  [/(^|[.;:] )Here (?=\S)/g, '$1In this patient '],
  ['The tracing drawn here is time-compressed.', 'The tracing is time-compressed.'],
  [
    'is an earlier Baveno statement that Baveno VIII leaves standing, in candidates for non-hepatic abdominal surgery',
    'in candidates for non-hepatic abdominal surgery is carried over from earlier Baveno consensus',
  ],
  ['(an earlier Baveno statement that Baveno VIII leaves standing', '(carried over from earlier Baveno consensus'],
  [/([;:]) here\b/g, '$1 in this patient'],
  [' and here the ascites', ' and in this patient the ascites'],
  ['The fasting value here is', 'The fasting value is'],
  ['analogue', 'analog'],
  // Batch 4: table words, a garbled randomization ratio, "as shown"
  ['on carvedilol as shown.', 'on carvedilol.'],
  // Constrictive pericarditis is rare (owner ruling, 11 Dec): right heart failure comes first and constriction is said to be the rarer cause
  ['In heart failure and constrictive pericarditis the sinusoids', 'In heart failure, and in the rarer constrictive pericarditis, the sinusoids'],
  ['Constrictive pericarditis gives the same pattern with a normal-sized heart.', 'Rarely, constrictive pericarditis gives the same pattern with a normal-sized heart.'],
  ['left heart failure and constrictive pericarditis.', 'left heart failure and, rarely, constrictive pericarditis.'],
  ['elevated in heart failure and constrictive pericarditis.', 'elevated in heart failure and, rarely, constrictive pericarditis.'],
  ['so the highlighted path ends at the TIPS.', 'so the path ends at the TIPS.'],
  // A textbook prints no number made by an exaggerated transfusion: the point is said in plain words (critic round 6)
  [
    'Eight units of red cells overshoot her starting volume and raise the portal pressure to {pv}, above the prebleed {pv@full}.',
    'Blood given beyond what she has lost overshoots her starting volume and raises the portal pressure above its prebleed level of {pv@full}.',
  ],
  ['This deliberately exaggerated, rapid transfusion makes the overshoot plain.', ''],
  [
    'Eight units is a deliberately exaggerated, rapid transfusion, and the blood volume ends above baseline. The heart rate settles below baseline, a sign of volume overload. '
      + 'In patients the overshoot is smaller and builds over hours.',
    'Blood given beyond the loss leaves the blood volume above baseline and the heart rate below it, a sign of volume overload; the overshoot builds over hours.',
  ],
  // Said once (owner, 1 Dec: "NO repetitions. At all."; 16 Dec: every repeat the check finds is fixed where the pipeline says it): the background of a block keeps what the card's own
  // line does not say. Each pair takes out the clause or the sentence that retells the card and leaves the rest of the background as it was; a number is kept by a group, never typed here.
  // The hepatic venous pressure gradient (HVPG), the PPG and the wedge
  [
    'The portal pressure gradient (PPG), the portal vein pressure minus the IVC pressure, includes all resistance between the portal vein and the IVC.',
    'The PPG includes all the resistance between those two points.',
  ],
  [
    /Sinusoidal and postsinusoidal: the drop lies between the wedged and free positions, the segment the HVPG measures\./g,
    'Sinusoidal and postsinusoidal: the drop lies in the segment the HVPG measures.',
  ],
  ['Pressure rises upstream of the thrombus, but the wedged hepatic venous pressure reflects the sinusoids, which lie downstream of it.', 'Pressure rises upstream of the thrombus.'],
  ['In practice catheterization of the hepatic veins often fails, so the HVPG cannot be measured.', 'In practice catheterization of the hepatic veins often fails.'],
  ['The injured sinusoids and small central veins lie upstream of the catheter tip, so the HVPG rises as it does in cirrhosis.', 'The HVPG rises as it does in cirrhosis.'],
  ['The cases are ordered by the level of the largest pressure drop. ', ''],
  [
    'Because the systemic vascular resistance has fallen enough that even the higher output cannot raise the pressure.',
    'Because the fall is large enough that even the higher output cannot raise the pressure.',
  ],
  // The same rule on a later slide of one talk is said once, on the first (HVPG 11 and 12 retold the PPG rule of slide 7)
  [/A PPG [^.;]+ is portal hypertension; after a TIPS the gradient is aimed at [^.]+\. /g, ''],
  [/ A PPG [^.;]+ is portal hypertension, and after a TIPS the portosystemic gradient \(PSG\) across the stent is aimed at [^.]+\./g, ''],
  [' (a specimen of 15 mm or more with a fragment of 10 mm or more, or one an expert pathologist finds adequate)', ''],
  [/ keeps the lines Baveno VIII sets \([^)]+\)\./g, ' keeps the lines Baveno VIII sets.'],
  [/(Normal portal vein velocity is [^,]+), usually [^.]+\./g, '$1.'],
  // (Landmark trials 16 retold the covered TIPS trial's survival of slide 14: the summary points back to it)
  [/In recurrent ascites, transplant-free survival was [^.]+ against [^.]+\./g, 'The result in recurrent ascites is given with the covered TIPS trial above.'],
  // The lobule and the circulation
  [
    ' The wedged catheter reads the pressure downstream of the block, which is why the HVPG stays normal or only mildly raised while the portal vein pressure is high.',
    '',
  ],
  [
    'SVR = (MAP minus right atrial pressure) ÷ CO. The graph omits right atrial pressure, so it estimates SVR as MAP ÷ CO.',
    'SVR = (MAP minus right atrial pressure) ÷ CO, which the graph estimates as MAP ÷ CO, without the right atrial pressure.',
  ],
  [
    'Blood from a portal venule and a hepatic arteriole enters the sinusoids, runs along hepatocyte plates one cell thick, and drains to the '
    + 'central vein, the terminal hepatic venule.',
    'The sinusoids run along hepatocyte plates one cell thick, and the central vein is the terminal hepatic venule.',
  ],
  ['show only the collagen that disease adds.', 'show only the collagen that disease adds, and where each disease deposits it, not how far it has advanced.'],
  [' The stains that follow show where each disease deposits collagen, not how far it has advanced.', ''],
  [
    'A portal system is a set of veins running between two capillary beds, here the intestinal and splenic capillaries and then the hepatic sinusoids.',
    'A portal system is a set of veins running between two capillary beds.',
  ],
  ['and the mesenteric veins, and because the two beds lie in series, resistance in the liver raises the pressure in each of them.', 'and the mesenteric veins.'],
  [/The drop equals the flow times the resistance, the analog of (Ohm.s law), so at a fixed resistance/g, 'It is the analog of $1: at a fixed resistance'],
  [
    'Blood passes from the splanchnic veins (the SMV, splenic vein and IMV) through the portal vein, both lobes of the liver and the sinusoids '
    + 'to the three hepatic veins and the right atrium, and resistance at any point raises the pressure upstream of it.',
    'The splanchnic veins are the SMV, the splenic vein and the IMV; the blood crosses both lobes of the liver and leaves by the three hepatic '
    + 'veins. Resistance at any point raises the pressure upstream of it.',
  ],
  [/By (Laplace.s law), wall stress rises with the transmural pressure and the radius and falls as the wall thickens, so thin-walled/g, 'By $1, thin-walled'],
  [
    'The anastomosis is made at the Rex recess, the umbilical portion of the left portal vein, which lies in the umbilical fissure.',
    'The recess lies in the umbilical fissure, where the anastomosis is made.',
  ],
  ['The veins below the web are congested, while the upper-body veins are not.', 'The upper-body veins are not congested.'],
  // Portal vein thrombosis, the stent and its Doppler
  [
    'TIPS can be considered for main portal vein thrombosis that does not improve, in patients with complications of portal hypertension and in '
    + 'transplant candidates.',
    'In patients with complications of portal hypertension and in transplant candidates, TIPS can be considered.',
  ],
  [
    'With a patent TIPS, hepatofugal flow in the left portal vein is the expected finding, a sign of a patent stent and not of advanced disease.',
    'It is the expected finding, a sign of a patent stent and not of advanced disease.',
  ],
  [
    'For an elective TIPS, Baveno VIII asks for a review of the encephalopathy history and medicines and for rifaximin to be considered, and '
    + 'rifaximin is a strong recommendation; it adds that',
    'The recommendation to consider rifaximin is strong, and Baveno VIII adds that',
  ],
  [
    'Baveno VIII advises the smallest diameter that works and stepwise dilation if ascites persists.',
    'Baveno VIII advises the smallest diameter that works.',
  ],
  // Ascites, albumin, the kidney and the beta-blocker
  ['Albumin is indicated for SBP, for AKI beyond stage 1A and for large-volume paracentesis, and with terlipressin for HRS-AKI. ', ''],
  [/the risk of post-paracentesis circulatory dysfunction (may rise above)/g, 'the risk $1'],
  ['Long-term albumin also applies when a TIPS is not enough.', 'The same applies when a TIPS is not enough.'],
  [
    /: a SAAG \S+ g\/dL supports a portal hypertensive mechanism, with about (\d+%) accuracy and whatever the cause of the portal hypertension\./g,
    ': a gradient at that level is about $1 accurate for a portal hypertensive mechanism, whatever the cause of the portal hypertension.',
  ],
  ['This is the Baveno VIII algorithm for recurrent or refractory ascites, applied to this patient.', 'The algorithm is applied to this patient.'],
  [/Baveno VIII recommends terlipressin with albumin for HRS-AKI (\(LoE \d, strong\)) and prefers the infusion/g, 'Baveno VIII makes this recommendation $1 and prefers the infusion'],
  ['(HRS-AKI) it is given with albumin: Baveno VIII advises terlipressin and albumin for HRS-AKI, and terlipressin preferably', '(HRS-AKI) Baveno VIII advises terlipressin preferably'],
  [/These response cut-offs \([^)]*\) are the statement Baveno VIII retains/g, 'Baveno VIII retains this statement'],
  ['The rule that lets a beta-blocker stop comes from AASLD 2024\'s discussion', 'It comes from AASLD 2024\'s discussion'],
  // The course of a patient
  // (a sentence that only points at a statement prints as the block's source line, as it did before 20 Dec: notes-model.ts splitSources)
  ['Baveno VIII 3.16 addresses the beta-blocker decision.', 'Sources: Baveno VIII 3.16.'],
  ['It carries a higher mortality than the first decompensation, and Baveno VIII recommends transplant evaluation.', 'It carries a higher mortality than the first decompensation.'],
  [
    'Decompensation is established by the first overt complication: ascites, variceal bleeding or overt hepatic encephalopathy.',
    'Decompensation is established by the first overt complication of cirrhosis.',
  ],
  [
    'Baveno VIII names these precipitants in separate statements: liver injury, infection and surgery, especially major surgery.',
    'Baveno VIII names these precipitants in separate statements, especially major surgery.',
  ],
  [
    'The question his ascitic protein raises, primary SBP prophylaxis, is separate from the Baveno VIII statement, covered by AASLD 2021 and '
    + 'taken up next.',
    'Primary SBP prophylaxis is separate from the Baveno VIII statement and is covered by AASLD 2021.',
  ],
];

/** The captions that say where the engine parts from patients ("Model limit: ..."): a slide carries one as a line of its caveat (decks/overlay/limits.ts). The notes keep the qualification
 *  (editorial review, 15 Dec 2026: the print pass had removed it) in its own print wording, LIMIT_PRINT, which stands alone and names no machine (owner: "Print-only wording"). */
const LIMIT_SWAPS: readonly (readonly [string, string])[] = (Object.keys(LIMIT_WORDS) as (keyof typeof LIMIT_WORDS)[]).map((id) => [`${LIMIT_LEAD} ${LIMIT_WORDS[id]}`, LIMIT_PRINT[id]] as const);

/** The text with every limit caption in its print wording. */
export function withPrintLimits(t: string): string {
  let out = t;
  for (const [line, print] of LIMIT_SWAPS) if (out.includes(line)) out = out.split(line).join(print);
  return out === t ? t : out.replace(/\s{2,}/g, ' ').trim();
}

/** The names of the readings the notes print in a stat row (the slide's tile names, with the app's own words for them said as a textbook says them). */
export const READING_NAMES: Readonly<Record<string, string>> = {
  'HE risk (model)': 'HE risk index',
  'Hemoglobin to come': 'Hemoglobin once settled',
};
export const readingName = (t: string): string => READING_NAMES[t] ?? t;

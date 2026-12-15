// The printed Lecture notes read like a textbook written by a hepatologist (owner, 14 Dec 2026: "Humanized medical textbook", and on one of the notes' sentences, "wtf kind of language
// is that"). TEXTBOOK (textbook.ts) took the app's words out and PLAIN (plain.ts) took the model's; what both leave behind is the prose of a talk that was written to be said beside a
// figure: a speaker's cue ("Ask what goes in before the endoscope."), a pointer to a part of the app or the talk ("two sections later", "the forces strip", "the rail"), a half sentence
// whose other half went with the model's words. PROSE says each of those once more, as the sentence a textbook would print. The talks keep their own words on the slides and in the
// Presenter view.
//
// Each pair is the words after TEXTBOOK and PLAIN and the notes' words in their place, in the order they apply; '' leaves them out. A number is never typed here (src/clinical/facts.ts):
// the pairs key on the words around it. tests/notes-textbook.test.ts holds every pair to words a talk still has.
import { LIMIT_WORDS, LIMIT_LEAD } from '../../clinical/model-limits.ts';

export const PROSE: readonly (readonly [string | RegExp, string])[] = [
  // (words that read the printed figure wrong, or do not parse once a clause went: Dec 15 render of Treatment and The hyperdynamic circulation)
  ['adds inflow and retains sodium, water', 'adds inflow and retains sodium and water'],
  [/gradient, and the blood volume (?:here|on this slide) is the result\./g, 'gradient; the blood volume is the result.'],
  ['Colored by flow, the mesenteric and portal veins thin further.', 'The mesenteric and portal veins thin further.'],
  ['The red blocks mark where the pressure falls.', 'The blocks mark where the pressure falls.'],
  // (no word of how the talk was built or read in print: "(abstract read)", what only a title gave, the day a status was checked; the notes state the medicine, not the reading of it)
  [/ \(abstract read\)/g, ''],
  [/ \(abstract read, (PMID \d+)\)/g, ' ($1)'],
  [/ ?None of those three has an abstract on PubMed, so only their titles were read and none of their details are given here\./g, ''],
  [/ That status was checked on \d+ \w+ \d{4} and moves quickly\./g, ' That status moves quickly.'],
  [/\bThe abstract gives\b/g, 'The paper gives'],
  [/\bas its abstract reported it\b/g, 'as the paper reported it'],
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
  ['Ask how they would judge the size of this bleed, and wait. The trap is the first hemoglobin:', 'The first hemoglobin is the trap:'],
  ['The hemoglobin it will settle to is shown beside the one the lab would report now. ', ''],
  ['Ask what goes in before the endoscope. The usual answer is the endoscope itself. ', ''],
  ['Ask the target, then show the trial. ', ''],
  ['Ask when, then show what the endoscopist found. ', ''],
  ['Ask, and let someone argue for waiting. ', ''],
  ['Ask whether hour 84 is too late. ', ''],
  ['Ask what this is before what to do. ', ''],
  [
    'The curve is not a measurement: the same patient bled further and transfused up three units from here. The blood pressure and the portal pressure climb together.',
    'The blood pressure and the portal pressure climb together as blood is replaced.',
  ],
  ['Hold on to the total and to "spurting": the next question turns on both.', 'The total and the spurting varix decide the next question.'],
  ['The words matter at the bedside. A salvage TIPS', 'A salvage TIPS'],
  // A speaker's cue or answer left in a note, said as the sentence a textbook would print (14 Dec audit, item 7)
  ['Walk the subtraction once, aloud: serum albumin minus ascitic albumin. ', ''],
  ['Ask why two different diseases give the same fluid: in both the block', 'The two diseases give the same fluid because in both the block'],
  ['Yes, within ', 'A later TIPS is still worth placing: within '],
  ['or remove it: the presenter chooses. ', 'or remove it. '],
  ['For the speaker only, if asked about the US guidance: AASLD 2024', 'The US guidance differs: AASLD 2024'],
  // Budd–Chiari
  ['The sections that follow take the steps one at a time in the same patient.', 'The steps are taken one at a time in the same patient.'],
  // Carvedilol
  ["The rail marks Baveno VIII 4.6's two thresholds:", "Baveno VIII 4.6 sets two thresholds:"],
  ['The rail shows her blood pressure as a bar from diastolic to systolic with a dot at the MAP. Either one is enough.', 'Either one is enough.'],
  ['She is still taking carvedilol here, which is the state that triggers the rule.', 'She is still taking carvedilol, which is the situation the rule covers.'],
  [', and the values are compared with the prebleed state', ''],
  ['The algorithm is the first visit as Baveno VIII draws it, applied to her LSM and platelet count.', 'This is the first-visit pathway of Baveno VIII, applied to her LSM and platelet count.'],
  ['The packed red cells win back part of the', 'The packed red cells restore part of the'],
  // The Doppler talk, the portal vein clots, the causes treated
  [', as this monitor reads it', ''],
  ['She sits in the red cell.', 'She falls in the cell that calls for long-term anticoagulation.'],
  [' The anticoagulant is left off here, so the change is due to the shunt alone.', ''],
  [
    'Here the thrombus recanalizes steadily on anticoagulation, and at six months part of the lumen is still occluded; in patients recanalization is complete in only about half.',
    'On anticoagulation the vein recanalizes, and the recanalization is complete in only about half of patients.',
  ],
  [
    'Here the thrombus recanalizes steadily on anticoagulation, and at six months part of the lumen is still occluded; in patients the vein recanalizes in only some.',
    'On anticoagulation the vein recanalizes in only some patients.',
  ],
  ['Here the HVPG falls at the pace of the LSM, faster than in patients:', 'In this patient the HVPG falls at the pace of the LSM, faster than is usual:'],
  // The lobule: how the figure's cells are laid out is the figure's business
  [' Under Voronoi the figure lets the cells round the lobule in focus vary, and gives that one a cell of its own so that it meets its neighbours with no gap.', ''],
  // The portal circulation
  [' Colored by origin, each vein keeps the color of its source, and the colors run side by side into the portal vein.', ''],
  ['the drawn 100 nm is a round figure inside that range', '100 nm is a round figure within that range'],
  ['The dashed line is the healthy reference, used throughout.', 'The dashed line is the healthy reference.'],
  // The portal circuit
  ['The same meal in cirrhosis follows two sections later.', 'The same meal in cirrhosis follows below.'],
  ['The values are compared with the healthy liver of the first section;', 'The values are compared with the healthy liver above;'],
  ["The table's Q is the flow in the portal vein trunk", 'Q is the flow in the portal vein trunk'],
  ["so it is lower than the summary's Liver R, the liver's own resistance", "so it is lower than the liver's own resistance"],
  // Batch 2: pointers at the picture and reading directions, said as a textbook says them
  ['so his blood pressure and heart rate are shown instead.', 'so the blood pressure and heart rate, not the hemoglobin, show the early loss.'],
  [', so the varix is not shown here.', ': its early effect is on the portal pressure, not on the varix.'],
  ['Read beside PREDESCI, it is why the line is CSPH:', 'Together with PREDESCI, it explains why the line is CSPH:'],
  ['The four patients have a similar portal vein pressure.', 'These patients have a similar portal vein pressure.'],
  ['Read down the rows as the blood flows:', 'The rows follow the path of the blood:'],
  [
    'Read from top to bottom, the resistance moves along the lobule from the portal tract to the central vein.',
    'The rows follow the lobule: the resistance moves from the portal tract to the central vein.',
  ],
  ['Read from top to bottom. ', ''],
  ['Here fibrosis regresses evenly over the year; in patients the course is less regular.', 'Fibrosis regresses evenly over the year; in practice the course is less regular.'],
  ['Here fibrosis regresses evenly over the year', 'In this patient fibrosis regresses evenly over the year'],
  ['Here the liver makes ', 'At this point the liver makes '],
  ['Here a healthy liver makes', 'A healthy liver makes'],
  [' The endoscope here stays in the esophagus, so the fundus is shown from outside.', ''],
  [' The endoscope here stays in the esophagus, so the fundal varix is given only as a number.', ''],
  ['it is shown only here,', 'it is reported only here,'],
  [', shown here,', ','],
  ['Only the vasodilation of infection is shown, as a lower arterial tone, and', 'Infection acts through vasodilation, a lower arterial tone, and'],
  [' on the figure is the PPG plus', ' is the PPG plus'],
  ['No vessel stands out on the figure because', 'No one vessel stands out because'],
  ['On the figure the hepatic artery and the sinusoids narrow when the buffer is off.', 'When the buffer is off, the hepatic artery and the sinusoids narrow.'],
  // The early TIPS trial: the sentence said "under that reference" with nothing before it; the same statement is worded in full in the TIPS talk
  [
    'AASLD 2024 needs no beta-blocker after a TIPS under that reference (stated for gastric varices); '
      + 'the lost portal perfusion of the sinusoids is the reason the stent is kept for high-risk patients.',
    'AASLD 2024 does not require a nonselective beta-blocker after a TIPS once the portosystemic gradient is below the variceal reference (stated for gastric varices). '
      + 'The stent is kept for high-risk patients because it takes portal perfusion away from the sinusoids.',
  ],
  // Batch 3: "Here ..." said of the picture, the illustrative numbers, the Baveno carry-overs, American spelling
  [' He is measured here to show the method.', ' The HVPG is measured to show the method.'],
  ['Here the HVPG is measured to show the fall; in practice carvedilol', 'In studies the HVPG shows the fall; in practice carvedilol'],
  ['Measured here to follow carvedilol, the HVPG is', 'On carvedilol the HVPG is'],
  ['Here the HVPG is measured as well, as in a study, to show', 'As in a study, the HVPG is measured as well to show'],
  ['he stays here to show the mechanism, the rise in portal pressure.', 'he illustrates the mechanism, the rise in portal pressure.'],
  ['; the numbers shown are illustrative.', '.'],
  [', so these numbers are illustrative.', '.'],
  ['the buffer shown at full occlusion', 'the buffer at full occlusion'],
  ['Here the line comes from', 'The line comes from'],
  ['Here a varix is graded by size alone.', 'Varices can be graded by size alone.'],
  ['Here the splanchnic arteriolar tone is varied. ', ''],
  ['Here LSM follows', 'LSM follows'],
  ['Here the case already carries polycythemia vera.', 'This patient already has polycythemia vera.'],
  [/(^|[.;:] )Here (?=\S)/g, '$1In this patient '],
  ['The tracing drawn here is time-compressed.', 'The tracing is time-compressed.'],
  ['The waist drawn here is focal,', 'The waist is focal,'],
  ['portal vein thrombosis is used here because it shows', 'portal vein thrombosis is the example because it shows'],
  [' at every diameter here,', ' at every diameter,'],
  ['statement that still stands from earlier Baveno meetings that Baveno VIII leaves standing', 'statement carried over from earlier Baveno meetings'],
  [
    'is an earlier Baveno statement that Baveno VIII leaves standing, in candidates for non-hepatic abdominal surgery',
    'in candidates for non-hepatic abdominal surgery is carried over from earlier Baveno consensus',
  ],
  ['(an earlier Baveno statement that Baveno VIII leaves standing', '(carried over from earlier Baveno consensus'],
  ['; an earlier Baveno statement that Baveno VIII leaves standing', '; carried over from earlier Baveno consensus'],
  ['An earlier Baveno statement that Baveno VIII leaves standing', 'Earlier Baveno consensus, which Baveno VIII keeps,'],
  ['(an earlier Baveno statement that Baveno VIII keeps', '(carried over from earlier Baveno consensus'],
  [', an earlier Baveno statement that Baveno VIII keeps.', ', a rule Baveno VIII keeps from earlier consensus.'],
  [/([;:]) here\b/g, '$1 in this patient'],
  [' and here the ascites', ' and in this patient the ascites'],
  ['The fasting value here is', 'The fasting value is'],
  ['single-centre', 'single-center'],
  ['one centre', 'one center'],
  ['analogue', 'analog'],
  // Batch 4: table words, a garbled randomization ratio, "as shown"
  ['it is held, so it has no row.', 'it is held, so its effect does not last.'],
  ['per arm, so it has no row.', 'per arm, so it is left out of the table.'],
  ['on carvedilol as shown.', 'on carvedilol.'],
  ['two to a preemptive covered TIPS for each to standard care', 'two to a preemptive covered TIPS for every one to standard care'],
  ['Read across: the line from', 'Across the rows come the line from'],
  ['Read the rows from the top. ', ''],
  ['Read across a row: the same HVPG in every patient, and everything else different.', 'In every row the HVPG is the same and everything else differs.'],
  // Constrictive pericarditis is rare (owner ruling, 11 Dec): right heart failure comes first and constriction is said to be the rarer cause
  [
    'Constrictive pericarditis raises every pressure in the same way, and the PPG stays normal too.',
    'Right heart failure raises every pressure in the same way, as does the rarer constrictive pericarditis, and the PPG stays normal too.',
  ],
  ['In heart failure and constrictive pericarditis the sinusoids', 'In heart failure, and in the rarer constrictive pericarditis, the sinusoids'],
  ['In right heart failure, tricuspid regurgitation and constrictive pericarditis,', 'In right heart failure, tricuspid regurgitation and, rarely, constrictive pericarditis,'],
  ['Constrictive pericarditis gives the same pattern with a normal-sized heart.', 'Rarely, constrictive pericarditis gives the same pattern with a normal-sized heart.'],
  ['left heart failure and constrictive pericarditis.', 'left heart failure and, rarely, constrictive pericarditis.'],
  ['Heart failure, constrictive pericarditis and the IVC web lie far below the line.', 'Heart failure, the IVC web and, rarely, constrictive pericarditis lie far below the line.'],
  [
    'Heart failure and constrictive pericarditis raise the WHVP and FHVP together',
    'Heart failure, and rarely constrictive pericarditis, raise the WHVP and FHVP together',
  ],
  ['elevated in heart failure and constrictive pericarditis.', 'elevated in heart failure and, rarely, constrictive pericarditis.'],
  ['Constrictive pericarditis follows tuberculosis,', 'Constrictive pericarditis is rare. It follows tuberculosis,'],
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
];

/** The captions that say where the engine parts from patients ("Model limit: ..."): a slide carries one as a line of its caveat (decks/overlay/limits.ts). The notes state the medicine, so the
 *  whole caption goes, its second sentence too: left alone, "Patients clear it slower, in part." printed on its own under a TIPS slide, with no ascites and no TIPS in the sentence. */
const LIMIT_LINES: readonly string[] = Object.values(LIMIT_WORDS).map((w) => `${LIMIT_LEAD} ${w}`);

/** The text with every limit caption taken out whole. */
export function withoutLimits(t: string): string {
  let out = t;
  for (const line of LIMIT_LINES) if (out.includes(line)) out = out.split(line).join('');
  return out === t ? t : out.replace(/\s{2,}/g, ' ').trim();
}

/** The names of the readings the notes print in a stat row (the slide's tile names, with the app's own words for them said as a textbook says them). */
export const READING_NAMES: Readonly<Record<string, string>> = {
  'HE risk (model)': 'HE risk index',
  'Hemoglobin to come': 'Hemoglobin once settled',
};
export const readingName = (t: string): string => READING_NAMES[t] ?? t;

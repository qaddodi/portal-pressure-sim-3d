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
  ['Measured here to follow carvedilol, the HVPG is', 'On carvedilol the HVPG is'],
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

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
  ['The thrombus resolves here; in patients it does not always.', 'The thrombus does not always resolve.'],
  ['The thrombus resolves here on anticoagulation; in patients the vein recanalizes in only some.', 'On anticoagulation the vein recanalizes in only some patients.'],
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

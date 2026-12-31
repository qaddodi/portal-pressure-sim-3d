// The clinical facts table (review 2 Dec 2026, roadmap #13, F-15, F-16, F-18): every dose, duration, threshold and definition the words teach, as ONE keyed constant with the statement it
// rests on. The talks, the histories, the say lines, the cards and the tests read it; nothing else types one. It is to a clinical constant what the braces ({hvpg}) are to a model reading.
//
//   In a deck's words        {fact:key}  prints the fact as running words ("<90 mmHg")        {fact:key|pill}  prints it as the outlined cut-off the card has always drawn ({<90 mmHg})
//   In code                  fact('key').text, factValue('key')
//   Where the model has the number too (the engine's cut tables), the value IS the engine's (imported below) and the text is built from it, so the two cannot disagree.
//   Never hand-edit `text`, `value` or a `source` to make a test pass: the sign-off file (clinical-signoff.json) keys a reviewer's name and date to the hash of the fact's number
//   and source (signoffHash, scripts/clinical-guard.mjs), so a changed number or source shows as unreviewed until the reviewer looks again (tests/clinical-facts.test.ts lists them).
//
// How far a fact's source has been read is NOT typed here: it is derived from the sign-off record (src/clinical/signoff.json) by `checkOf` (scripts/clinical-guard.mjs), so the two cannot disagree
//   (audit F-8, 20 Dec 2026). A fact with no record is 'unchecked'; a record made by a source-reading pass is 'llm-source-check' (an AI model read the statement, no person has reviewed it).
// A `quote` is the source's own wording and is only ever filled in by someone who has read it: null means "not yet copied from the source", never "there is none".
import { HVPG_CUTS } from '../engine/hales/portal/pressure-cuts.js';
import { SSM_CUTS } from '../engine/hales/portal/ssm-cuts.js';
import { LSM_CUTS } from '../engine/hales/portal/lsm-cuts.js';
import { KIDNEY_CUTS } from '../engine/hales/portal/kidney-cuts.js';
import { VARIX_NONE_MM, VARIX_LARGE_MM } from '../engine/hales/portal/grades.js';
import { GRAFT_LINES } from '../engine/model/graft.ts';
import { defaultParams } from '../engine/hales/portal/scenario.js';
// (the pre-emptive TIPS criterion and the bleed's regimen are said by src/clinical/source.ts, which the histories read;
// the table registers them by import so they have a key, a source and a reviewer too)
import { PTIPS, BLEED, DIURETICS, PSG, diureticRung } from './source.ts';
import { FIGURES } from './figures.ts';
import { NEWER } from './figures-newer.ts';

export interface Source {
  /** the document: "Baveno VIII", "AASLD 2021", "AASLD 2024", "EASL 2025", a trial, or "house" for a choice the model makes that no guideline states */
  doc: string;
  /** the statement, as the app cites it ("5.31", "4.6", "RA5.10", "Fig. 3"); a Baveno ref is never a numbered table (Baveno VIII has none: tests/clinical-citations.test.ts) */
  ref: string;
  /** the source's own words, or null until someone has copied them from the source */
  quote: string | null;
}
export interface Fact {
  /** exactly what the app prints */
  text: string;
  /** the number or the two ends of a range, for a test or the engine to read; the unit is in `unit` */
  value: number | readonly [number, number];
  unit: string;
  /** the definition, in one plain sentence (what a reviewer signs) */
  means: string;
  source: Source;
  /** sources named in the speaker notes only (Baveno VIII is the only guideline named on screen) */
  also?: readonly Source[];
  /** what the source check found, or why the fact is unchecked (its state is `checkOf(key)`, derived from signoff.json) */
  note?: string;
  /** the typed forms of this fact the test refuses anywhere else: regular expressions (source text), each with the words around the number that make it THIS fact */
  guard: readonly string[];
  /** a fact whose words a talk still types (a talk is read aloud, and data) is held equal to the table by another test: its path. Such a fact has no `guard` and is not counted as unread. */
  guardedBy?: string;
  /** `'words'`: the guard counts typed forms on the surfaces that carry clinical words only (the talks, the say lines, the histories, About, the handout),
   *  where the figures are read; a number in a chart or a card's code is its own. Left out, the guard counts every file under src/. */
  scope?: 'words';
}

const B8 = 'Baveno VIII';
/** Baveno VIII 5.32, copied from the pre-proof (read 11 Dec 2026). */
const LATE_QUOTE = 'TIPS placement within 2 weeks in patients with Child-Pugh class C 10-13 or within 1 week in patients with Child-Pugh class B >7 with active bleeding may still provide benefit';
/** The NSBB response rules (owner, 11 Dec 2026, two rules): a fall of this many percent before a bleed, of NSBB_FALL_AFTER_BLEED after one, or an HVPG at or under NSBB_HVPG in both. */
const NSBB_FALL = 10, NSBB_FALL_AFTER_BLEED = 20, NSBB_HVPG = 12;
/** Erythromycin before the endoscopy of a bleed, in minutes (Baveno VIII 5.20). */
const ERY_MIN = [30, 90] as const;
/** The pre-emptive TIPS age criterion: under this age (Baveno VIII AVB algorithm figure footnote; owner ruling, 10 Dec 2026). */
const PTIPS_TRIAL_AGE = 75;
/** The MELD at or above which an elective TIPS (refractory ascites) is a poor choice (AASLD 2021; Baveno VIII sets none). */
const MELD_POOR = 18;
/** The covered stent's diameter in mm that the model places unless told otherwise (a new TIPS is 8 mm). */
const STENT_MM: number = defaultParams().tips.d;

const HAND = {
  // ---- clinically significant portal hypertension and the non-invasive rules that stand in for the HVPG ----
  'csph.hvpg': {
    text: `≥${HVPG_CUTS.red} mmHg`, value: HVPG_CUTS.red, unit: 'mmHg',
    means: `Clinically significant portal hypertension (CSPH) is an HVPG of ${HVPG_CUTS.red} mmHg or more.`,
    source: { doc: B8, ref: '2.5, 7.16', quote: null },
    note: 'Baveno VIII states no definition of its own; it uses the line in 2.5 (the risk) and 7.16 (an HVPG under it confirms that CSPH has resolved). The '
      + 'engine holds the number (pressure-cuts.js).',
    guard: [`\\{(?:>=|≥)${HVPG_CUTS.red} mmHg\\}`, `HVPG (?:of )?≥${HVPG_CUTS.red} mmHg`],
  },
  'lsm.rulein': {
    text: `≥${LSM_CUTS.ruleIn} kPa`, value: LSM_CUTS.ruleIn, unit: 'kPa',
    means: `A liver stiffness of ${LSM_CUTS.ruleIn} kPa or more by VCTE rules CSPH in (viral or alcohol-related cACLD, or MASLD with a BMI under 30).`,
    source: { doc: B8, ref: '1.16b', quote: null },
    guard: [`\\{(?:>=|≥)${LSM_CUTS.ruleIn} kPa\\}`, `(?:LSM|liver stiffness)(?: measurement)? ≥${LSM_CUTS.ruleIn} kPa`],
  },
  'lsm.rulein.bmi': {
    text: 'a BMI <30', value: 30, unit: 'kg/m²',
    means: `The LSM rule-in (${LSM_CUTS.ruleIn} kPa or more) holds in MASLD only at a BMI under 30; at 30 or more ANTICIPATE-NASH or the spleen stiffness decides, `
      + 'so a stiffness plane reads such a case as indeterminate.',
    source: { doc: B8, ref: '1.16b', quote: null },
    note: 'Owner ruling H4, 14 Dec 2026 ("Mark it indeterminate"): the stiffness plane reads a case at a BMI of 30 or more whose LSM alone is in the CSPH zone '
      + 'as indeterminate (ui/charts/plane/model.ts zoneOf).',
    guard: ['BMI <30', 'BMI ≥30'],
  },
  'ssm.rulein': {
    text: `>${SSM_CUTS.ruleIn} kPa`, value: SSM_CUTS.ruleIn, unit: 'kPa',
    means: `A spleen stiffness above ${SSM_CUTS.ruleIn} kPa on the 100 Hz probe rules CSPH in (compensated advanced chronic liver disease of any cause).`,
    source: { doc: B8, ref: '1.16c', quote: null },
    note: 'Owner ruling, 2 Dec 2026: the app prints ">55 kPa" everywhere, as statement 1.16c reads. '
      + 'Baveno VIII Figs. 1 and 2 print "≥55"; only the one speaker note that names that difference may say so (ssm.ge-55-kpa).',
    guard: [`>${SSM_CUTS.ruleIn} kPa`],
  },
  'ssm.spare': {
    text: `<${SSM_CUTS.spareScope} kPa`, value: SSM_CUTS.spareScope, unit: 'kPa',
    means: `A spleen stiffness under ${SSM_CUTS.spareScope} kPa spares the screening endoscopy in a patient who cannot take a beta-blocker.`,
    source: { doc: B8, ref: '1.19', quote: null },
    guard: [`<${SSM_CUTS.spareScope} kPa`],
  },
  // (11 Dec 2026, deck review: the rule of 5, Baveno VIII 1.8, read in the pre-proof; the steps are the guideline's)
  'lsm.rule-of-5': {
    text: '10-15-20-25 kPa', value: [10, 25], unit: 'kPa',
    means: 'The rule of 5 for LSM: 10, 15, 20 and 25 kPa denote progressively higher relative risks of decompensation and liver-related death, '
      + 'whatever the cause of the chronic liver disease.',
    source: { doc: B8, ref: '1.8', quote: null },
    note: 'Read 11 Dec 2026 in the Baveno VIII pre-proof, statement 1.8 (LoE 2): "A rule of 5 for LSM (10-15-20-25 kPa) denotes progressively higher relative risks of decompensation".',
    guard: ['10-15-20-25 kPa'],
  },
  'lsm.ruleout': {
    text: `≤${LSM_CUTS.likely} kPa`, value: LSM_CUTS.likely, unit: 'kPa',
    means: `A liver stiffness of ${LSM_CUTS.likely} kPa or less by VCTE, with a platelet count of ${LSM_CUTS.ruleOutPlt}K or more, rules CSPH out.`,
    source: { doc: B8, ref: '1.15', quote: null },
    guard: [`≤${LSM_CUTS.likely} kPa`],
  },
  'lsm.ruleout.platelets': {
    text: `≥${LSM_CUTS.ruleOutPlt}K`, value: LSM_CUTS.ruleOutPlt, unit: 'K',
    means: `The platelet count that goes with a low stiffness: ${LSM_CUTS.ruleOutPlt}K or more.`,
    source: { doc: B8, ref: '1.15', quote: null },
    guard: [`≥${LSM_CUTS.ruleOutPlt}K`],
  },
  'lsm.spare': {
    text: '<20 kPa', value: 20, unit: 'kPa',
    means: 'A patient who cannot take a beta-blocker may skip the screening endoscopy with a liver stiffness under 20 kPa and platelets of 150K or more.',
    source: { doc: B8, ref: '1.19', quote: null },
    guard: ['(?:LSM|liver stiffness) <20 kPa'],
  },
  'anticipate.rulein': {
    text: '≥75%', value: 75, unit: '%',
    means: 'An ANTICIPATE (or NICER) probability of CSPH of 75% or more rules CSPH in.',
    source: { doc: B8, ref: '1.16a', quote: null },
    guard: ['(?:ANTICIPATE(?:-NASH)?|NICER)(?: probability)? ≥75%'],
  },

  // ---- carvedilol: when it is held ----
  'carvedilol.hold.sbp': {
    text: `<${KIDNEY_CUTS.sbpBeta} mmHg`, value: KIDNEY_CUTS.sbpBeta, unit: 'mmHg',
    means: `A systolic blood pressure that stays under ${KIDNEY_CUTS.sbpBeta} mmHg is a reason to reduce or stop carvedilol.`,
    source: { doc: B8, ref: '4.6', quote: null },
    note: 'hales-engine kidney-cuts.js records that it checked 4.6 and 4.7 against Baveno VIII on 7 Nov 2026; this table has not re-read the statement.',
    guard: [`<${KIDNEY_CUTS.sbpBeta} mmHg`],
  },
  'carvedilol.hold.map': {
    text: `<${KIDNEY_CUTS.mapBeta} mmHg`, value: KIDNEY_CUTS.mapBeta, unit: 'mmHg',
    means: `A mean arterial pressure under ${KIDNEY_CUTS.mapBeta} mmHg is a reason to reduce or stop carvedilol.`,
    source: { doc: B8, ref: '4.6', quote: null },
    note: 'As carvedilol.hold.sbp: the guideline\'s number is on the MAP.',
    guard: [`<${KIDNEY_CUTS.mapBeta} mmHg`],
  },

  // ---- the response to a beta-blocker (owner, 11 Dec 2026, deck review card 1, "Two rules, each sourced"; this replaces his one-rule ruling Q12 of 3 Dec) ----
  // Before any bleed (primary prophylaxis) the rule is a fall of 10% or more, or to 12 mmHg or less: Baveno V and VI, in the table of earlier statements that Baveno VIII keeps.
  // After a bleed (secondary prophylaxis) it is a fall of 20% or more, or to 12 mmHg or less: Feu 1995 (Lancet; PMID 7564785).
  // {fact:nsbb.response} is the first, {fact:nsbb.response.after-bleed} the second.
  'nsbb.response': {
    text: `a fall of ${NSBB_FALL}% or more or an HVPG of ${NSBB_HVPG} mmHg or less`, value: [NSBB_FALL, NSBB_HVPG], unit: '% fall, or mmHg',
    means: `Before any bleed (primary prophylaxis), a non-selective beta-blocker has worked when the HVPG falls by ${NSBB_FALL}% or more from baseline, or to ${NSBB_HVPG} mmHg or less.`,
    source: {
      doc: 'Baveno VI', ref: 'the HVPG response in primary prophylaxis (Baveno V and VI, kept in Baveno VIII\'s table of earlier statements)',
      quote: 'a decrease in HVPG of at least 10% from baseline or to ≤12 mmHg after chronic treatment with NSBB is clinically relevant in the setting of primary prophylaxis',
    },
    note: 'Read 11 Dec 2026 in the Baveno VIII pre-proof\'s table of statements kept from earlier meetings (Baveno V, VI). Owner, 11 Dec 2026: two rules, this one before a bleed.',
    guard: [],
    guardedBy: 'tests/clinical-citations.test.ts',
  },
  'nsbb.response.after-bleed': {
    text: `a fall of ${NSBB_FALL_AFTER_BLEED}% or more or an HVPG of ${NSBB_HVPG} mmHg or less`, value: [NSBB_FALL_AFTER_BLEED, NSBB_HVPG], unit: '% fall, or mmHg',
    means: `After a variceal bleed (secondary prophylaxis), a non-selective beta-blocker has worked when the HVPG falls by ${NSBB_FALL_AFTER_BLEED}% or more `
      + `from baseline, or to ${NSBB_HVPG} mmHg or less.`,
    source: { doc: 'Feu 1995', ref: 'Lancet 1995, PMID 7564785: 69 patients on propranolol after a variceal bleed, HVPG at baseline and at 3 months', quote: null },
    note: 'Read 11 Dec 2026 in the abstract: a fall of 20% or more gave rebleeding of 4%, 9% and 9% at 1, 2 and 3 years against 28%, 39% and 66%; '
      + 'none of the 8 whose HVPG fell to 12 mmHg or less rebled. Owner, 11 Dec 2026: two rules, this one after a bleed.',
    guard: [],
    guardedBy: 'tests/clinical-citations.test.ts',
  },
  'nsbb.response.primary': {
    text: `≥${NSBB_FALL}%`, value: NSBB_FALL, unit: '%',
    means: `Before any bleed, a fall of the HVPG of ${NSBB_FALL}% or more from baseline is a response to a non-selective beta-blocker (the first half of nsbb.response); `
      + 'the acute IV propranolol test uses the same fall.',
    source: {
      doc: 'Baveno VI', ref: 'the HVPG response in primary prophylaxis and to IV propranolol (Baveno V and VI, kept in Baveno VIII\'s table of earlier statements)',
      quote: 'a decrease in HVPG of at least 10% from baseline or to ≤12 mmHg after chronic treatment with NSBB is clinically relevant in the setting of primary prophylaxis',
    },
    note: 'Read 11 Dec 2026 in the Baveno VIII pre-proof\'s table of statements kept from earlier meetings.',
    guard: [`(?<!weight loss of )(?<![\\w{])≥${NSBB_FALL}%(?! of body weight)`],
  },
  'nsbb.response.secondary': {
    text: `≥${NSBB_FALL_AFTER_BLEED}%`, value: NSBB_FALL_AFTER_BLEED, unit: '%',
    means: `After a bleed, a fall of the HVPG of ${NSBB_FALL_AFTER_BLEED}% or more from baseline is a response to a non-selective beta-blocker (the first half of nsbb.response.after-bleed).`,
    source: { doc: 'Feu 1995', ref: 'Lancet 1995, PMID 7564785', quote: null },
    note: 'Owner, 11 Dec 2026: two rules.',
    guard: [`(?<![\\w{])≥${NSBB_FALL_AFTER_BLEED}%`],
  },
  'nsbb.response.hvpg': {
    text: `≤${NSBB_HVPG} mmHg`, value: NSBB_HVPG, unit: 'mmHg',
    means: `An HVPG at or under ${NSBB_HVPG} mmHg is a response to a non-selective beta-blocker, whatever the fall, before or after a bleed (the second half of both rules).`,
    source: {
      doc: 'Baveno VI', ref: 'the HVPG response in primary prophylaxis (Baveno V and VI, kept in Baveno VIII\'s table of earlier statements)',
      quote: 'a decrease in HVPG of at least 10% from baseline or to ≤12 mmHg after chronic treatment with NSBB is clinically relevant in the setting of primary prophylaxis',
    },
    also: [{ doc: 'Feu 1995', ref: 'Lancet 1995, PMID 7564785: none of the 8 whose HVPG fell to 12 mmHg or less rebled', quote: null }],
    note: 'Read 11 Dec 2026 in the Baveno VIII pre-proof (primary prophylaxis) and in the Feu 1995 abstract (after a bleed).',
    guard: [`\\{(?:<=|≤)${NSBB_HVPG} mmHg\\}`, `(?<!\\{)≤${NSBB_HVPG} mmHg`],
  },

  // ---- the bleed and the TIPS that follows it ----
  'tips.window.max': {
    text: '72 hours', value: 72, unit: 'hours',
    means: 'A pre-emptive TIPS is placed within 72 hours of the bleed (ideally within 24).',
    source: { doc: B8, ref: '5.31', quote: null },
    guard: ['within 72 hours'],
  },
  // (new in Baveno VIII, 5.32: the late window for a patient who met the preemptive criteria and was not shunted within 72 hours; LoE 4, weak recommendation)
  'tips.late.cps-c': {
    text: '2 weeks', value: 2, unit: 'weeks',
    means: 'A patient who met the preemptive TIPS criteria and was not shunted within 72 hours may still benefit from a TIPS within 2 weeks if Child-Pugh class C 10 to 13.',
    source: { doc: B8, ref: '5.32', quote: LATE_QUOTE },
    guard: ['within 2 weeks'],
  },
  'tips.late.cps-b': {
    text: '1 week', value: 1, unit: 'weeks',
    means: 'A patient who met the preemptive TIPS criteria and was not shunted within 72 hours may still benefit from a TIPS within 1 week if Child-Pugh class B above 7 with active bleeding.',
    source: { doc: B8, ref: '5.32', quote: LATE_QUOTE },
    guard: ['within 1 week'],
  },
  'trial.early-tips.window': {
    text: '72 hours', value: 72, unit: 'hours',
    means: 'The 2010 early-TIPS trial placed the covered stent within 72 hours after randomization in high-risk patients (the trial\'s own protocol, not the guideline\'s wording).',
    source: { doc: 'Early-TIPS trial (2010)', ref: 'the trial protocol, as the slides cite it', quote: null },
    guard: ['TIPS within 72 hours after randomization'],
  },
  'hb.transfuse.target': {
    text: '7 to 8 g/dL', value: [7, 8], unit: 'g/dL',
    means: 'In a variceal bleed the transfusion is restrictive: it aims at a hemoglobin of 7 to 8 g/dL.',
    source: { doc: B8, ref: '5.4', quote: null },
    note: 'Baveno VIII 5.4 gives this target and no trigger: a transfusion "at a hemoglobin <7" is not 5.4 (external review 01-clinical C18, L8).',
    guard: ['7 to 8 g/dL'],
  },
  'erythromycin.before-endoscopy': {
    text: `${ERY_MIN[0]} to ${ERY_MIN[1]} minutes`, value: ERY_MIN, unit: 'minutes',
    means: `A single dose of erythromycin, 250 mg IV, is given ${ERY_MIN[0]} to ${ERY_MIN[1]} minutes before the endoscopy of a variceal bleed.`,
    source: { doc: B8, ref: '5.20', quote: null },
    note: 'External review 01-clinical C13, M1 (3 Dec 2026): 5.20 reads "250 mg, 30–90 minutes before endoscopy"; the talks had typed "30 to 120".',
    // (new 3 Dec 2026: the talks switch their typed words to this token; until they have, the typed forms are counted down in tests/clinical-citations.test.ts)
    guard: [],
    guardedBy: 'tests/clinical-citations.test.ts',
  },
  'tips.preemptive.trial-age': {
    text: `<${PTIPS_TRIAL_AGE}`, value: PTIPS_TRIAL_AGE, unit: 'years',
    means: `A pre-emptive TIPS asks for age under ${PTIPS_TRIAL_AGE}, with a creatinine under 3 mg/dL and no heart failure, as the trials enrolled; above ${PTIPS_TRIAL_AGE} is a research question.`,
    source: { doc: B8, ref: 'Fig. 3', quote: 'pTIPS criteria: age <75 yr' },
    also: [{ doc: B8, ref: 'RA5.10', quote: null }, { doc: 'Early-TIPS trial (2010)', ref: 'its inclusion criteria', quote: null }],
    note: 'Owner ruling 10 Dec 2026 (reverses W-26 of 4 Dec): the footnote of the Baveno VIII bleeding algorithm reads "pTIPS criteria: age <75 yr", and the '
      + 'gastric TIPS box repeats it; 5.31 to 5.33 name no age and RA5.10 studies those over 75. The talks and path charts say age <75.',
    guard: [],
    guardedBy: 'tests/clinical-citations.test.ts',
  },

  'tips.elective.meld': {
    text: `≥${MELD_POOR}`, value: MELD_POOR, unit: 'MELD points',
    means: `For an elective TIPS (refractory ascites) a MELD of ${MELD_POOR} or more marks a poor candidate: the result is worse, `
      + 'so transplant evaluation comes first. It is not a bar for a preemptive TIPS after a bleed.',
    source: { doc: 'AASLD 2021', ref: 'patients with high MELD scores (18 or more) are in general poor candidates for TIPS', quote: null },
    note: 'Added 4 Dec 2026 (capture review 94f3447 S17, his pick: show the cut-off) from the number his own speaker note gives. '
      + 'Baveno VIII sets no MELD threshold for TIPS (its only MELD 18 is the post-banding ulcer bleeding risk, 5.47); '
      + 'name AASLD in the speaker notes only and cite nothing on screen. Not yet read against the guideline.',
    guard: [`MELD (?:of )?(?:≥|>=) ?${MELD_POOR}`],
  },

  // ---- the bleed and its first hour, as src/clinical/source.ts says them (held in the talks' words by tests/clinical-source.test.ts) ----
  'tips.preemptive.hvpg': {
    text: PTIPS.cut, value: PTIPS.hvpg, unit: 'mmHg',
    means: `A pre-emptive TIPS is indicated after a variceal bleed when the HVPG at the time of the bleed is ${PTIPS.hvpg} mmHg or more (or Child-Pugh C 10 to 13, or B above 7 with active bleeding).`,
    source: { doc: PTIPS.source.guideline, ref: PTIPS.source.statement, quote: PTIPS.source.wording },
    note: `Read in the ${PTIPS.source.checked}. Owner ruling of 2 Dec 2026: the sign is "≥" (Baveno VII wrote ">20"). Re-check against the version of record.`,
    guard: [],
    guardedBy: 'tests/clinical-source.test.ts',
  },
  'bleed.vasoactive.days': {
    text: BLEED.vasoactive.days, value: [2, 5], unit: 'days',
    means: 'The vasoactive drug (octreotide in the US) is continued for 2 to 5 days, or until a TIPS.',
    source: { doc: B8, ref: '5.7', quote: null },
    guard: [],
    guardedBy: 'tests/clinical-source.test.ts',
  },
  'bleed.antibiotic.duration': {
    text: BLEED.antibiotic.duration, value: BLEED.antibiotic.maxDays, unit: 'days',
    means: `Antibiotic prophylaxis in a variceal bleed (ceftriaxone 1 g a day) is given for up to ${BLEED.antibiotic.maxDays} days.`,
    source: { doc: B8, ref: '5.10, 5.11 (the class of drug)', quote: null },
    also: [{ doc: 'AASLD 2024', ref: 'the dose and the up to 5 days', quote: null }],
    note: 'Baveno VIII 5.10 and 5.11 give no dose and no fixed duration (pre-proof, EDU-04): the figure rests on AASLD 2024, which the notes name.',
    guard: [],
    guardedBy: 'tests/clinical-source.test.ts',
  },
  'bleed.evl.interval': {
    text: BLEED.evl.interval, value: [BLEED.evl.minWeeks, BLEED.evl.maxWeeks], unit: 'weeks',
    means: `Endoscopic band ligation is repeated every ${BLEED.evl.minWeeks} to ${BLEED.evl.maxWeeks} weeks until the varices are eradicated.`,
    source: { doc: B8, ref: 'banding to eradication (the talks name no statement number for the interval)', quote: null },
    guard: [],
    guardedBy: 'tests/clinical-source.test.ts',
  },

  // ---- a varix by its size (H2, owner 14 Dec 2026: "whatever is below threshold? what the citation says") ----
  'varix.small': {
    text: `<${VARIX_LARGE_MM} mm`, value: VARIX_LARGE_MM, unit: 'mm',
    means: `An esophageal varix under ${VARIX_LARGE_MM} mm across is small (low risk when it has no red signs and the patient is not Child-Pugh C).`,
    source: { doc: 'Baveno VII', ref: '7.5', quote: 'In patients with ascites and low-risk varices (small [<5 mm], no red signs, not Child-Pugh C)' },
    also: [{ doc: 'AASLD 2024', ref: 'Fig. 2 (small and large varices, 5 mm)', quote: null }],
    note: 'Quote read in the Baveno VII author manuscript (J Hepatol 2022, PMC11090185) on 14 Dec 2026. '
      + 'Re-cited from Baveno VIII to Baveno VII on 16 Dec 2026 (Baveno VIII 7.5 and 7.6 are about recompensation). The AASLD 2024 full text could not be reached from the cloud.',
    scope: 'words',
    guard: ['(?<![\\w.,<>≥≤])<5 mm(?![\\w/])'],
  },
  'varix.large': {
    text: `≥${VARIX_LARGE_MM} mm`, value: VARIX_LARGE_MM, unit: 'mm',
    means: `An esophageal varix ${VARIX_LARGE_MM} mm or more across is large, a high-risk varix whatever its red signs.`,
    source: { doc: 'Baveno VII', ref: '7.6', quote: 'In patients with ascites and high-risk varices (large varices [≥5 mm]), or red spot signs, or Child-Pugh C)' },
    also: [{ doc: 'AASLD 2024', ref: 'Fig. 2 (small and large varices, 5 mm)', quote: null }],
    note: 'Quote read in the Baveno VII author manuscript (J Hepatol 2022, PMC11090185) on 14 Dec 2026. '
      + 'Re-cited from Baveno VIII to Baveno VII on 16 Dec 2026 (Baveno VIII 7.5 and 7.6 are about recompensation). The value is the engine\'s VARIX_LARGE_MM (portal/grades.js).',
    scope: 'words',
    guard: ['(?<![\\w.,<>≥≤])≥5 mm(?![\\w/])'],
  },
  'varix.none': {
    text: `${VARIX_NONE_MM} mm`, value: VARIX_NONE_MM, unit: 'mm',
    means: `The model calls a vein under ${VARIX_NONE_MM} mm across no varix: the tile, the charts, the tables and the words print "None" below it, never a size.`,
    source: { doc: 'house', ref: 'the engine\'s VARIX_NONE_MM (hales-engine portal/grades.js): a vein\'s own caliber, half the 5 mm small/large cut-off', quote: null },
    note: 'Neither Baveno VIII (read in full, PMC11090185, 14 Dec 2026: it grades varices only as small <5 mm or large ≥5 mm, and says "in the absence of varices" with no size) '
      + 'nor, as far as could be read, AASLD 2024 (Fig. 2 gives the 5 mm small/large cut-off) defines "no varices" by a size: endoscopy reports varices as present or absent. '
      + 'So the floor is the model\'s definition, kept at the engine\'s value (owner H2, 14 Dec 2026).',
    scope: 'words',
    guard: ['(?<![\\w.,<>≥≤])2\\.5 mm(?![\\w/])'],
  },

  // ---- the lower limit of a normal hemoglobin, by sex (H5 item 18, owner 14 Dec 2026: 13 for a man; a case's sex is src/decks/case-sex.ts) ----
  'hb.normal.man': {
    text: '≥13 g/dL', value: 13, unit: 'g/dL',
    means: 'A man\'s hemoglobin is normal at 13 g/dL or more; under it he is anemic.',
    source: { doc: 'WHO 2024', ref: 'Guideline on haemoglobin cutoffs to define anaemia, the adult thresholds (15 to 65 years)', quote: 'Adults, 15–65 years, men <130' },
    also: [{ doc: 'Beutler and Waalen, Blood 2006 (PMID 16189263)', ref: 'the lower limit of normal hemoglobin', quote: null }],
    note: 'WHO quote in g/L (130 g/L = 13 g/dL), read 14 Dec 2026 in the guideline PDF (ISBN 9789240088542).',
    scope: 'words',
    guard: ['(?<![\\w.,<>≥≤])≥13 g/dL(?![\\w/])'],
  },
  'hb.normal.woman': {
    text: '≥12 g/dL', value: 12, unit: 'g/dL',
    means: 'A non-pregnant woman\'s hemoglobin is normal at 12 g/dL or more; under it she is anemic (pregnancy has its own, lower limit).',
    source: { doc: 'WHO 2024', ref: 'Guideline on haemoglobin cutoffs to define anaemia, the adult thresholds (15 to 65 years)', quote: 'Adults, 15–65 years, nonpregnant women <120' },
    note: 'WHO quote in g/L (120 g/L = 12 g/dL), read 14 Dec 2026 in the guideline PDF (ISBN 9789240088542).',
    scope: 'words',
    guard: ['(?<![\\w.,<>≥≤])≥12 g/dL(?![\\w/])'],
  },

  // ---- the model's own choice, not a guideline's ----
  'tips.stent.default': {
    text: `${STENT_MM} mm`, value: STENT_MM, unit: 'mm',
    means: `The covered TIPS stent the histories place is ${STENT_MM} mm wide, the diameter the model gives a new TIPS unless told otherwise.`,
    source: { doc: 'house', ref: 'the engine\'s default TIPS diameter (hales-engine scenario.js, tips.d); inside the 8 to 10 mm the talks teach', quote: null },
    guard: [`covered ${STENT_MM} mm TIPS`, `stays at ${STENT_MM} mm`],
  },

  // ---- ascites ----
  'albumin.lvp.dose': {
    text: '6 to 8 g', value: [6, 8], unit: 'g per liter removed',
    means: 'After a large-volume paracentesis (more than 5 L removed) give albumin, 6 to 8 g per liter of ascites removed.',
    source: { doc: 'AASLD 2021', ref: 'albumin after a large-volume paracentesis, and its dose', quote: null },
    also: [{ doc: 'EASL 2018', ref: 'the same indication and dose', quote: null }],
    note: 'Re-cited 3 Dec 2026 from "Baveno VIII Table 3", which does not exist (external review 01-clinical C1, C4): Baveno VIII gives no dose, and 6.10 is '
      + 'long-term albumin only. Name the source in the speaker notes; on screen cite nothing.',
    guard: ['\\{6 to 8 g\\}', '6 to 8 g (?:of albumin |for every liter |per liter)'],
  },

  // ---- ascites: the diuretic ladder and what refractory means (src/decks/lvp-albumin.ts, re-exported by source.ts; tests/clinical-source.test.ts holds the talks and panes to it) ----
  'diuretics.rung-1': {
    text: diureticRung(0), value: [DIURETICS.ladder[0]!.spironolactone, DIURETICS.ladder[0]!.furosemide], unit: 'mg a day',
    means: `Ascites is treated first with spironolactone ${DIURETICS.ladder[0]!.spironolactone} mg and furosemide ${DIURETICS.ladder[0]!.furosemide} mg a day `
      + `(the 100:40 ratio), with a sodium-restricted diet.`,
    source: { doc: 'KASL ascites guideline 2026', ref: 'diuretic regimen', quote: 'commonly 100 mg of spironolactone with 40 mg of furosemide' },
    also: [{ doc: 'AASLD 2021', ref: 'the initial diuretic doses', quote: 'The recommended initial dose of spironolactone is 100 mg/day' }],
    guard: [],
    guardedBy: 'tests/clinical-source.test.ts',
  },
  'diuretics.rung-2': {
    text: diureticRung(1), value: [DIURETICS.ladder[1]!.spironolactone, DIURETICS.ladder[1]!.furosemide], unit: 'mg a day',
    means: `The diuretic doses are doubled to spironolactone ${DIURETICS.ladder[1]!.spironolactone} mg and furosemide ${DIURETICS.ladder[1]!.furosemide} mg a day, the same 100:40 ratio.`,
    source: { doc: 'AASLD 2021', ref: 'diuretic titration', quote: 'stepwise fashion, with an interval of at least 72 hours' },
    note: 'AASLD 2021 gives the ranges and stepwise titration; no source read states the 200 and 80 mg step itself.',
    guard: [],
    guardedBy: 'tests/clinical-source.test.ts',
  },
  'diuretics.rung-3': {
    text: diureticRung(2), value: [DIURETICS.ladder[2]!.spironolactone, DIURETICS.ladder[2]!.furosemide], unit: 'mg a day',
    means: `The maximum diuretic doses are spironolactone ${DIURETICS.ladder[2]!.spironolactone} mg and furosemide ${DIURETICS.ladder[2]!.furosemide} mg a day, the most that can be given.`,
    source: { doc: 'AASLD 2021', ref: 'refractory ascites criteria: maximum diuretic doses', quote: 'Spironolactone 400 mg/day or amiloride 30 mg/day' },
    also: [{ doc: 'KASL ascites guideline 2026', ref: 'refractory ascites definition', quote: 'spironolactone up to 400 mg/day and furosemide up to 160 mg/day' }],
    guard: [],
    guardedBy: 'tests/clinical-source.test.ts',
  },
  'diuretics.refractory.weeks': {
    text: `${DIURETICS.refractoryWeeks} weeks`, value: DIURETICS.refractoryWeeks, unit: 'weeks',
    means: `Ascites is refractory when it recurs within ${DIURETICS.refractoryWeeks} weeks of a large-volume paracentesis despite maximum diuretic doses, or when diuretics cannot be given.`,
    source: { doc: 'AASLD 2021', ref: 'refractory ascites criteria: early recurrence', quote: 'within 4 weeks of initial mobilization' },
    note: 'AASLD counts the 4 weeks from initial mobilization; the app counts them from the large-volume paracentesis that mobilized the fluid.',
    guard: [],
    guardedBy: 'tests/clinical-source.test.ts',
  },

  // ---- the gradient read across a stent in place of the HVPG (src/engine/hv-flag.ts; tests/hvpg-beside-tips.test.ts holds every surface to it) ----
  'psg.target': {
    text: `<${PSG.target} mmHg`, value: PSG.target, unit: 'mmHg',
    means: `After a TIPS the gradient across the stent (the portosystemic gradient, the portal vein less the IVC) is read against a target under ${PSG.target} `
      + `mmHg, and the HVPG is not read beside a stent.`,
    source: { doc: 'Baveno VII', ref: '1.23', quote: null },
    also: [{ doc: 'AASLD 2024', ref: 'the post-TIPS gradient under 12 mmHg for variceal bleeding', quote: null }],
    note: 'Owner ruling Q11, 3 Dec 2026: the 12 mmHg line is the post-TIPS target (<12, Baveno VII 1.23), shown only after a stent and never called a cut-off '
      + 'anywhere else. Baveno VIII gives no PPG cut-off and sets no gradient for ascites (6.5: the smallest diameter that works). Sources are named in the '
      + 'speaker notes only.',
    guard: [],
    guardedBy: 'tests/hvpg-beside-tips.test.ts',
  },

  // ---- the covered stent ----
  'tips.stent.range': {
    text: '8 to 10 mm', value: [8, 10], unit: 'mm',
    means: 'Trials compared 8 mm and 10 mm covered TIPS stents. The effects on encephalopathy and symptom control depend on the indication.',
    source: { doc: 'Wang 2017', ref: 'PMID 28506905: 8 mm against 10 mm covered stents for variceal rebleeding', quote: null },
    also: [{ doc: 'Riggio 2010', ref: 'PMID 20537753: stent diameter and refractory ascites', quote: null },
      { doc: 'Miraglia 2017', ref: 'PMID 28121521: stent diameter and refractory ascites', quote: null }, { doc: B8, ref: '6.5', quote: null }],
    note: 'Re-cited 3 Dec 2026 (external review 01-clinical C19, M11): Baveno VIII 6.5 names no diameter, only "the smallest diameter that achieves an adequate '
      + 'response". For variceal rebleeding see Wang (PMID 28506905). For ascites see Riggio (PMID 20537753) and Miraglia (PMID 28121521).',
    guard: ['8 to 10 mm'],
  },

  // ---- normal ranges, the first row of each printed summary table (owner, 14 Dec 2026: "Summary tables with arrows ... normal ranges ... first line", "not normal healthy values / Ranges",
  // "one row"; his pick on the card "Print these normal ranges as the table's first row?": "Use these, dash WHVP/FHVP"). The HVPG's and the PPG's are the talks' own facts (figures.ts). ----
  'pv.normal': {
    text: '5–10 mmHg', value: [5, 10], unit: 'mmHg',
    means: 'The normal portal vein pressure is 5 to 10 mmHg.',
    source: { doc: 'MSD Manual', ref: 'Portal hypertension (Tholey; full review Aug 2025)', quote: 'Normal portal pressure is 5 to 10 mm Hg (7 to 14 cm H2O)' },
    note: 'Read from the MSD Manual Professional page on 14 Dec 2026; the owner chose the row on the card. No guideline states a normal portal pressure of its own.',
    guard: ['normal portal (?:vein |venous )?pressure (?:is |of )?5[–-]10 mmHg'],
  },
  'ra.normal': {
    text: '0–8 mmHg', value: [0, 8], unit: 'mmHg',
    means: 'The normal mean right atrial pressure is 0 to 8 mmHg (average 3).',
    source: { doc: 'Merck Manual', ref: 'Normal pressures in the heart and great vessels (adapted from Fowler, Cardiac Diagnosis and Treatment, 1980)', quote: null },
    note: 'Read from the Merck Manual Professional table on 14 Dec 2026 (right atrium: average 3, range 0 to 8 mmHg); the owner chose the row on the card.',
    guard: ['normal (?:mean )?right atrial pressure (?:is |of )?0[–-]8 mmHg'],
  },
  // The four lines of the Tests card's Graft tab (docs/approved/liver-graft.md).
  'graft.flow.high': {
    text: '250 mL/min per 100 g', value: GRAFT_LINES.portalPer100g, unit: 'mL/min per 100 g',
    means: 'After reperfusion of a living-donor graft, portal flow is kept under 250 mL/min per 100 g of graft.',
    source: { doc: 'ILTS, iLDLT and LTSI consensus 2023', ref: 'PMID 37749812 (Kow): portal flow after reperfusion', quote: null },
    note: 'A consensus line: no study derives it. Read in the abstract only.',
    guard: ['250 mL/min (?:per|/) ?100 g'],
  },
  'graft.pressure.high': {
    text: '15 mmHg', value: GRAFT_LINES.portalPressure, unit: 'mmHg',
    means: 'After reperfusion of a living-donor graft, portal vein pressure is kept under 15 mmHg.',
    source: { doc: 'ILTS, iLDLT and LTSI consensus 2023', ref: 'PMID 37749812 (Kow): portal pressure after reperfusion', quote: null },
    note: 'Read in the abstract only. Measured with the belly open; the model has it closed.',
    guard: ['portal (?:vein )?pressure (?:is kept )?under 15 mmHg'],
  },
  'graft.weight.ratio': {
    text: '0.8%', value: 0.8, unit: '%',
    means: 'A living-donor graft weighing at least 0.8% of the recipient is not small for size.',
    source: { doc: 'ILTS, iLDLT and LTSI consensus 2023', ref: 'PMID 37749812 (Kow): graft-to-recipient weight ratio', quote: null },
    note: 'Read in the abstract only.',
    guard: ['weight ratio (?:of |at least |under )?0\\.8 ?%'],
  },
  'graft.spleen.ratio': {
    text: '0.70', value: GRAFT_LINES.toSpleenYao, unit: '',
    means: 'A graft-to-spleen volume ratio of 0.7 or less marked the recipients given a splenectomy.',
    source: { doc: 'Yao, Liver Transpl 2026', ref: 'PMID 40632644: splenectomy for a graft-to-spleen volume ratio of 0.70 or less', quote: null },
    note: 'Read in the full text. Mohammad chose this line over 0.6 (Cheng 2006, PMID 17061990) on 31 Dec 2026.',
    guard: ['graft-to-spleen (?:volume )?ratio (?:of |at |under )?0\\.7(?:0)?'],
  },
} as const satisfies Record<string, Fact>;

/** The hand-written facts above, and the thresholds the talks state (figures.ts: one keyed constant each, shared by every talk that says it). */
const F = { ...HAND, ...FIGURES, ...NEWER } as const;

export type FactKey = keyof typeof F;
/** The whole table. */
export const FACTS: Readonly<Record<FactKey, Fact>> = F;
export const FACT_KEYS = Object.keys(F) as FactKey[];

/** Keys renamed by meaning (external review 01-clinical H2, 3 Dec 2026): the old key still reads its fact while the talks that hold it switch to the new one, so no
 *  talk breaks between pushes. A renamed key that nothing reads any more is deleted here (tests/clinical-citations.test.ts fails while one lingers). Never add a new old key. */
export const RENAMED: Readonly<Record<string, FactKey>> = {};
/** The key a (possibly renamed) key reads. */
export const factKeyOf = (k: string): string => (RENAMED as Record<string, string>)[k] ?? k;
const resolve = factKeyOf;

export const isFactKey = (k: string): k is FactKey => Object.hasOwn(F, resolve(k));
export const fact = (k: FactKey): Fact => F[resolve(k) as FactKey];
/** What the app prints for a fact. */
export const factText = (k: FactKey): string => fact(k).text;
/** The number of a fact, or the low end of a range. */
export const factValue = (k: FactKey): number => { const v: number | readonly [number, number] = fact(k).value; return typeof v === 'number' ? v : v[0]; };
/** The outlined cut-off the cards draw: the fact's text between braces ({<90 mmHg}). */
export const factPill = (k: FactKey): string => `{${fact(k).text}}`;

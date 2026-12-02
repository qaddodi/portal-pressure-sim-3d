// THE CLINICAL SOURCE: every clinical constant a talk, a history, a chart or About states in words is written here once, with the statement it comes from and the wording checked.
// (Review of 2 Dec 2026, root causes R2 and R3: doses, durations, intervals and criteria were free text in decks, say lines, histories, tool cards, About and tests, so they
// drifted: ">20" in five talks against Baveno VIII's "≥20", terlipressin in the histories against octreotide in the talks, "up to 7 days" against "up to 5", banding
// "every 2 to 4 weeks" against "every 1 to 4".)
//
// Who reads it: the guideline flowchart and the trial card's "today" line (ptipsByHvpg: the one place the comparison is made), the Histories' courses (the drug, its dose and its days, the antibiotic
// line, the banding interval) and tests/clinical-source.test.ts, which walks every deck, chart, About page, tutorial and history for the words and fails when one disagrees with this file.
// A deck's own words stay plain text (a talk is read aloud and is data), so they cannot import a constant: the test is what keeps them equal. Change a value here, then the
// test names every line to change.
import { PTIPS_HVPG } from '../engine/hales/portal/pressure-cuts.js';

/** The pre-emptive TIPS criterion on the HVPG. The number is the engine's (pressure-cuts.js PTIPS_HVPG); the sign and the words are said here, once. */
export const PTIPS = Object.freeze({
  /** mmHg. The criterion is met AT this value: "HVPG ≥20 mmHg" (Baveno VIII), not "more than 20" (Baveno VII's ">20"). */
  hvpg: PTIPS_HVPG,
  sign: '≥',
  /** A table cell or a chip: the cut-off with its sign. */
  cut: `≥${PTIPS_HVPG} mmHg`,
  /** A sentence's noun phrase, as a slide or a note writes the criterion. */
  phrase: `an HVPG ≥${PTIPS_HVPG} mmHg`,
  /** The same read aloud (a speaker note, a say line). */
  spoken: `an HVPG of ${PTIPS_HVPG} mmHg or more`,
  /** Where it comes from (R3: a clinical wording that is tested carries its source). */
  source: Object.freeze({
    guideline: 'Baveno VIII',
    statement: '5.31',
    wording: 'HVPG ≥20 mmHg at the time of AVB',
    full: 'Pre-emptive TIPS (p-TIPS) with polytetrafluoroethylene (PTFE)-covered stents within 72 h (ideally <24 h) is indicated in patients bleeding from '
      + 'oesophageal varices and type 1 gastric varices (GOV-1) who meet any of the following criteria: Child-Pugh class C 10-13 points or Child-Pugh class B >7 '
      + 'with active bleeding at initial endoscopy or HVPG ≥20 mmHg at the time of AVB. (LoE 1; SoR: strong; modified; Agreement: 93%)',
    citation: 'Baveno VIII Faculty. Baveno VIII – Advancing Consensus in Portal Hypertension. J Hepatol 2026. doi:10.1016/j.jhep.2026.07.030. Panel 5, statement 5.31.',
    /** What was read: the journal's accepted pre-proof (31 Jul 2026, PII S0168-8278(26)02778-9). The version of record was not readable when this was checked
     *  (2 Dec 2026); re-check the sign against it. */
    checked: 'accepted pre-proof, 31 Jul 2026 (the version of record was not readable on 2 Dec 2026)',
  }),
});

/** Is the pre-emptive TIPS criterion on the HVPG met? A reading counts as its tile prints it (one decimal: 19.96 prints 20.0), and 20.0 meets it. */
export const ptipsByHvpg = (hvpg: number): boolean => Math.round(hvpg * 10) / 10 >= PTIPS.hvpg;

/** The variceal bleed's regimen as the talks teach it (variceal-bleed slide 4 and its notes, treatment.ts) and the Histories play it. US practice: octreotide leads. */
export const BLEED = Object.freeze({
  vasoactive: Object.freeze({
    /** The engine's drug id and the name a card shows. */
    drug: 'octreotide',
    label: 'Octreotide',
    dose: '50 µg bolus, then 25 to 50 µg/h',
    days: '2 to 5 days',
    /** Said once beside the default, in a history: the drug the rest of the world uses first. */
    alternative: 'terlipressin',
    alternativeNote: 'Outside the US, terlipressin is the usual alternative.',
  }),
  antibiotic: Object.freeze({
    drug: 'ceftriaxone',
    dose: '1 g a day',
    /** A drug class is Baveno VIII 5.10 and 5.11; the dose and the five days are AASLD 2024 (named in the notes only). */
    duration: 'up to 5 days',
    maxDays: 5,
  }),
  /** Banding to eradication: sessions every 1 to 4 weeks (the talks' interval; a history's gaps stay inside it). */
  evl: Object.freeze({ interval: 'every 1 to 4 weeks', minWeeks: 1, maxWeeks: 4 }),
});

/** One line a history says at every bleed's first step. */
export const ANTIBIOTIC_LINE = `Antibiotic prophylaxis from the start: ${BLEED.antibiotic.drug}, ${BLEED.antibiotic.dose}, for ${BLEED.antibiotic.duration}.`;

/** The diuretic ladder for ascites (the ascites talk: spironolactone 100 mg/day with furosemide 40 mg/day, both raised in a 100:40 ratio to 400 and 160 mg/day) and what "refractory" means
 *  (the talk's own definition: it recurs within 4 weeks of a large-volume paracentesis despite MAXIMUM diuretic doses, or diuretics cannot be given). The engine's diuretic switch is the
 *  titrated, full effect (hales-engine PERIT.waterMax), so a history that says "refractory" climbs the rungs in words, on the engine's steady belly, before its first tap. */
export const DIURETICS = Object.freeze({
  ratio: '100:40',
  /** Spironolactone and furosemide, mg a day, rung by rung (the dose doubles, the ratio holds). */
  ladder: Object.freeze([
    Object.freeze({ spironolactone: 100, furosemide: 40 }),
    Object.freeze({ spironolactone: 200, furosemide: 80 }),
    Object.freeze({ spironolactone: 400, furosemide: 160 }),
  ]),
  /** The refractory test's window after a tap, in weeks. */
  refractoryWeeks: 4,
});
/** One rung as a card says it. */
export const diureticRung = (i: number): string => {
  const r = DIURETICS.ladder[i]!;
  return `spironolactone ${r.spironolactone} mg + furosemide ${r.furosemide} mg a day`;
};
const top = DIURETICS.ladder[DIURETICS.ladder.length - 1]!;
const start = DIURETICS.ladder[0]!;
/** The Ascites pane's diuretic switch: one switch for the whole ladder, so it names the range, never one dose. */
export const DIURETICS_PANE = Object.freeze({
  sub: `Spironolactone ${start.spironolactone}–${top.spironolactone} mg + furosemide ${start.furosemide}–${top.furosemide} mg`,
  tip: `Spironolactone + furosemide: natriuresis mobilizes ascites. The doses rise together in a ${DIURETICS.ratio} mg ratio, to ${top.spironolactone} mg and ${top.furosemide} mg a day.`,
});

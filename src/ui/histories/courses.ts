// The twelve model patients' courses (the Histories tab), written as the steps a clinician takes, in Baveno VIII's order: what is tried first, what is added when it fails, what is done
// when that is not enough. Each is played on the real engine by scripts/gen-histories.mjs (play.ts): the numbers, the events and the days are the model's, never typed here.
//   Bleed: carvedilol once portal hypertension is clinically significant; a bleed despite it is a vasoactive drug and a band the same day; a preemptive TIPS within 72 hours for a patient at
//          high risk of rebleeding.
//   Ascites: diuretics, then large-volume paracentesis with albumin, and a TIPS when the fluid keeps coming back (refractory ascites).
//   Acute portal vein thrombosis: anticoagulation at once.
//   Budd-Chiari: anticoagulation, then angioplasty of a hepatic vein that can be opened (a TIPS only when that is not enough).
//   TIPS that has narrowed: the stent's lumen closes over months, the gradient and the fluid come back; Doppler shows it.
//   Bleed, TIPS in 24 hours: a Child–Pugh B patient with active bleeding at endoscopy: a vasoactive drug, a band, and a preemptive TIPS within 72 hours (the sooner the better).
//   Hepatitis C cured: carvedilol for clinically significant portal hypertension, a direct-acting antiviral, a sustained response; the gradient eases but stays over 10, so the beta-blocker goes on.
//   Alcohol, abstinent: the cause removed, the fibrosis regresses, the fluid goes, diuretics stop, and more than six months off diuretics with no complication is recompensation (Baveno VIII 7.4).
//   PSVD: large varices and a first bleed with a normal HVPG; the gradient from the portal vein, not the wedged pressure, tells the story. Secondary prophylaxis: a beta-blocker and banding to eradication.
//   BRTO: a bleeding gastric varix, the shunt it drains by closed; the esophageal varices that follow are the price, treated like any other.
//   Pregnancy: portal pressure rises with the blood volume; a beta-blocker in the second trimester (not banding as well), delivery at term.
//   Cardiac cirrhosis: congestion from a failing right heart; diuretics, then the valve and the heart treated; the HVPG stays normal throughout.
import type { Course } from './types.ts';
import type { CaseLook } from '../case/types.ts';
import { ANTIBIOTIC_LINE, BLEED, DIURETICS, diureticRung } from '../../clinical/source.ts';
import { factText, factValue } from '../../clinical/facts.ts';

/** The bleed's regimen (the drug, its dose and days, the antibiotic, the banding interval) is said in src/clinical/source.ts and nowhere else: a history's words are built from it, and
 *  tests/clinical-source.test.ts keeps the talks' words equal to it. Antibiotic prophylaxis is part of every variceal bleed's first hour (Baveno VIII 5.10 and 5.11 give the class; the dose and
 *  the days are AASLD 2024, a source named in the talks' notes, never on a screen), whoever bleeds and wherever: each course's vasoactive step says it, and tests/bleed-stops.test.ts keeps that true of
 *  every course that has a bleed. */
export const ANTIBIOTICS = ANTIBIOTIC_LINE;

/** A rung's words start a sentence. */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The vasoactive step of a bleed: octreotide (the US drug; the engine's own drug id), its dose, how long it runs, and terlipressin named once as the alternative outside the US. */
const VASO = BLEED.vasoactive;
const vasoOn = { drugs: { [VASO.drug]: true } };
const vasoOff = { [VASO.drug]: false };
const vasoDetail = (what: string) => `${what} ${VASO.label}, ${VASO.dose}. ${VASO.alternativeNote} ${ANTIBIOTICS}`;

/** "Look closer here" at a stop (ui/case): the Tests cards a course opens (tests/panes.ts PaneId; tests/case-shots.test.ts keeps every one real). */
const L = {
  endoscopy: { tool: 'endoscopy', label: 'Endoscopy' },
  // (a look that names a site or a mode opens in it: `pane`, case/look-pane.ts; an HVPG card opens already measuring, not on an empty tracing)
  hvpg: { tool: 'hvpg', label: 'HVPG', pane: { measure: true } },
  hvpgNormal: { tool: 'hvpg', label: 'HVPG, normal here', pane: { measure: true } },
  acrossStent: { tool: 'hvpg', label: 'Pressures across the stent', pane: { stent: 'TIPS' } },
  stiffness: { tool: 'fibroscan', label: 'Liver stiffness' },
  ascites: { tool: 'abdomen', label: 'Ascites' },
  dopplerStent: { tool: 'doppler', label: 'Doppler of the stent', pane: { probe: 'TIPS' } },
  dopplerHv: { tool: 'doppler', label: 'Doppler of the right hepatic vein', pane: { probe: 'RHV_IVC' } },
  dopplerPv: { tool: 'doppler', label: 'Doppler of the portal vein', pane: { probe: 'PV_TRUNK' } },
  along: { tool: 'profile', label: 'Pressure along the circuit' },
  overTime: { tool: 'chart', label: 'Pressure over time', pane: { chart: { preset: 'days' } } },
} satisfies Record<string, CaseLook>;

export const COURSES: readonly Course[] = [
  {
    id: 'hist-bleed', name: 'Cirrhosis, first bleed', group: 'After a bleed', where: 'Varices and banding',
    chapters: [{ label: 'Before treatment' }, { at: 'carvedilol', label: 'On carvedilol' }, { at: 'bleed', label: 'The bleed' }, { at: 'tips', label: 'After the TIPS' }],
    preset: 'cirr-comp', days: 120, init: { nsbbGain: 0.45 },
    // (The ramp runs 0.5 to 0.70: CSPH by Day 13, before the carvedilol, and an HVPG near 13 at the bleed, a compensated patient who bleeds. Ended at 0.86 (HVPG 16) with no diuretic, the
    // engine's kidney retains past its threshold (a sinusoid-to-cava gradient of 13) and the patient filled 7.4 L of ascites with the right atrium at 16
    // before the TIPS, 22 after: a decompensated patient the story does not tell. Mohammad's card, 7 Dec 2026: start both courses lower.)
    ramps: [{ key: 'cirrhosis', from: 0, to: 55, a: 0.5, b: 0.70 }],
    quiet: ['cirrhosis', 'albumin'],
    steps: [
      { day: 20, id: 'carvedilol', set: { drugs: { carvedilol: true } }, detail: 'Started once the portal hypertension was clinically significant.' },
      // (Small varices: the model's are 3.3 mm on Day 42, under the 5 mm of large, and the gradient reaches the bleeding line (12) on Day 45. The note says what the
      // model shows: Mohammad's card, 7 Dec 2026, when the course began under the fluid line.)
      { day: 42, id: 'egd', scope: true, note: { title: 'Endoscopy', detail: 'Small varices, even on carvedilol.', sev: 'caution' } },
      { day: 70, id: 'bleed', act: 'bleed' },
      { day: 70, id: 'vasoactive', set: vasoOn, label: VASO.label, detail: `${vasoDetail('A vasoactive drug for the bleed:')} Three days.` },
      { day: 70, id: 'band', act: 'band', detail: 'Endoscopic band ligation at the first endoscopy.' },
      { day: 73, id: 'tips', set: { drugs: { ...vasoOff, carvedilol: false }, tips: { on: true, d: factValue('tips.stent.default') } },
        detail: `Preemptive, within ${factText('tips.window.max')} of the bleed: a patient at high risk of rebleeding. The beta-blocker is not needed with a TIPS.` },
    ],
    story: 'On carvedilol from Day {carvedilol}, the patient bled on Day {bleed}. A vasoactive drug and a band the same day, then a preemptive TIPS on Day {tips}.',
    path: 'Carvedilol, a bleed, banding, TIPS',
    state: ['tips', 'ppg', 'meds'],
    // (the case: an HVPG and a stiffness for the gradient crossing 10, the scope for the varices and the bleed, the pressure along the circuit and the stent's Doppler at the TIPS)
    play: { stops: [
      { at: { event: 'CSPH' }, look: [L.hvpg, L.stiffness] },
      { at: 'egd', look: [L.endoscopy] },
      { at: 'tips', look: [L.along, L.dopplerStent] },
    ] },
  },
  {
    id: 'hist-ascites', name: 'Refractory ascites', group: 'Ascites', where: 'Fluid in the abdomen',
    chapters: [{ label: 'On diuretics' }, { at: 'tap1', label: 'Taps, and the fluid returns' }, { at: 'tips', label: 'After the TIPS' }],
    preset: 'cirr-decomp', days: 150,
    // (REFRACTORY, as the ascites talk defines it: the fluid recurs within 4 weeks of a large tap despite MAXIMUM diuretic doses. The ladder (clinical/source.ts DIURETICS) is climbed in words
    // before the first tap, on the engine's steady belly (its diuretic switch is the titrated, full effect); the taps then follow at 30 days, and the model's belly is back to
    // Grade 2 within a week of each (3 L by 4 weeks since engine 6abeae3).
    // The fluid is the problem, the liver still works: severity 100%, albumin 2.2, four litres of fluid on full diuretics, and a liver a TIPS can still be put in.
    // 2.2, not 2.7, since hales-engine 0b4a34b: without the beat's leak and the taps' lasting albumin the fluid at 2.7 was 1.7 L and each tap took less; Mohammad, 26 Nov 2026)
    // (severity 100% since the RA ramp (engine PR 61, 7 Dec 2026): the drive past its threshold is gentler and at 90% the belly held 2.6 L at the first tap; at 100%, 3.4 L)
    start: { patch: { cirrhosis: 1, albumin: 2.2 } },
    quiet: ['albumin'],
    settle: 14,
    steps: [
      { day: 3, id: 'diur1', note: { title: 'Diuretics at the starting dose', detail: `${cap(diureticRung(0))}, with a sodium-restricted diet. The abdomen does not get smaller.`, sev: 'info' } },
      { day: 12, id: 'diur2', note: { title: 'Diuretic doses doubled', detail: `${cap(diureticRung(1))}, the same ${DIURETICS.ratio} ratio. The weight does not fall.`, sev: 'info' } },
      { day: 21, id: 'diur3', note: { title: 'Maximum diuretic doses', detail: `${cap(diureticRung(2))}, the most that can be given. The ascites persists.`, sev: 'caution' } },
      { day: 35, id: 'tap1', act: 'paracentesis' },
      { day: 65, id: 'tap2', act: 'paracentesis', detail: `The fluid was back within ${DIURETICS.refractoryWeeks} weeks of the first paracentesis, on the maximum diuretic doses.` },
      { day: 95, id: 'tap3', act: 'paracentesis', detail: `Back within ${DIURETICS.refractoryWeeks} weeks again, on the maximum diuretic doses.` },
      {
        day: 110, id: 'tips', set: { tips: { on: true, d: factValue('tips.stent.default') } },
        detail: `The fluid came back within ${DIURETICS.refractoryWeeks} weeks of every paracentesis, on ${diureticRung(2)}: refractory ascites. A TIPS is considered, with transplant.`,
      },
    ],
    story: 'Diuretics from the start, raised to the maximum by Day {diur3}, and the fluid still came back within four weeks of each paracentesis with albumin: '
      + 'Day {tap1}, {tap2} and {tap3}. A TIPS on Day {tips}.',
    path: 'Diuretics, paracentesis, TIPS',
    state: ['tips', 'ascites', 'meds'],
    // (a tap stays on the whole body, as its default does: the Ascites card says how much fluid there is and how fast it comes back)
    play: { stops: [
      { at: { day: 0 }, look: [L.ascites] },
      { at: 'tap1', look: [L.ascites] },
      { at: 'tap2', look: [L.ascites] },
      { at: 'tap3', look: [L.ascites] },
      { at: 'tips', look: [L.ascites, L.along] },
    ] },
  },
  {
    id: 'hist-pvt', name: 'Acute portal vein thrombosis', group: 'Clots and outflow', where: 'Portal vein and hepatic veins',
    chapters: [{ label: 'A fresh clot' }, { at: 'anticoag', label: 'On anticoagulation, the clot partly clears' }],
    preset: 'pvt-acute', days: 105,
    quiet: ['thr:'],
    steps: [
      { day: 1, id: 'anticoag', set: { anticoag: true }, detail: 'Started early, while the clot is fresh, and continued.' },
      { day: 4, id: 'egd', scope: true, note: { title: 'Endoscopy for varices', detail: 'Looking for varices with the portal pressure up: small varices, with red wale marks.', sev: 'danger' } },
    ],
    story: 'A fresh clot in the main portal vein. Anticoagulation from Day {anticoag}; the fresh clot partly clears and the pressure comes down.',
    path: 'Anticoagulation, the clot partly clears',
    state: ['clot', 'ppg', 'meds'],
    // (the clot is in the main portal vein: the case looks at it from the start, through the anticoagulation, to today, when it has partly cleared:
    // since hales-engine #28 anticoagulation clears only fresh clot, to about the lumen an early-treated cohort reaches, Plessier 2010)
    play: { stops: [
      { at: { day: 0 }, cam: 'portal', look: [L.dopplerPv] },
      { at: 'anticoag', cam: 'portal', look: [L.dopplerPv] },
      { at: 'egd', look: [L.endoscopy] },
      { at: { day: 105 }, cam: 'portal', look: [L.dopplerPv] },
    ] },
  },
  {
    id: 'hist-bcs', name: 'Budd-Chiari syndrome', group: 'Clots and outflow', where: 'Portal vein and hepatic veins',
    chapters: [{ label: 'Three hepatic veins blocked' }, { at: 'anticoag', label: 'On anticoagulation' }, { at: 'angioplasty', label: 'After the angioplasty' }],
    preset: 'budd-chiari', days: 150,
    // (The patient comes in untreated and anticoagulation starts on Day 2. Since hales-engine #34 the budd-chiari preset is a patient past diagnosis, already on it:
    //  the course starts from its own patient, off it, as hist-cardiac does with its diuretics.)
    start: { patch: { anticoag: false } },
    quiet: ['thr:', 'albumin'],
    settle: 14,
    steps: [
      { day: 2, id: 'anticoag', set: { anticoag: true }, detail: 'Started at diagnosis.' },
      // (Day 30, not 60, since hales-engine cc0898f put the preset on diuretics (EASL 2016, Baveno VIII 8.31 to 8.35: medical therapy first): the engine's anticoagulation lyses
      // the clot a little each day, and on diuretics the belly follows it, so by Day 60 the fluid had fallen from 7.7 to 3.1 L before any angioplasty, and anticoagulation alone
      // cleared it by Day 150. After four weeks the fluid has not given way to medical therapy (7.6 L): the angioplasty, not the lysis, is what clears it)
      {
        day: 30, id: 'angioplasty', set: { thrombus: { RHV_IVC: 0 } }, label: 'Angioplasty, right hepatic vein',
        detail: 'Ascites persists on anticoagulation and diuretics. A short block opened with a balloon; the other two hepatic veins stay blocked.',
      },
    ],
    story: 'All three hepatic veins blocked, with massive ascites on diuretics. Anticoagulation from Day {anticoag}, then an angioplasty of the right hepatic vein on Day {angioplasty}.',
    path: 'Anticoagulation, angioplasty',
    // (no PPG: the preset's diuretics, kept on, and the anticoagulation are the row's one line on a phone)
    state: ['ascites', 'meds'],
    // (the block is in the hepatic veins: the case looks at them, not at the portal flow, from the start to today)
    play: { stops: [
      { at: { day: 0 }, cam: 'hepatic', look: [L.dopplerHv, L.ascites] },
      { at: 'anticoag', cam: 'hepatic', look: [L.dopplerHv] },
      { at: 'angioplasty', look: [L.dopplerHv, L.ascites] },
      { at: { day: 150 }, cam: 'hepatic', look: [L.dopplerHv, L.ascites] },
    ] },
  },
  {
    id: 'hist-tips-narrowed', name: 'TIPS that has narrowed', group: 'After a TIPS', where: 'Follow-up',
    chapters: [
      { label: 'Ascites on diuretics' },
      { at: 'tips', label: 'The TIPS holds the fluid' },
      { at: { ramp: 'stenosis.TIPS' }, label: 'The stent narrows' },
      { at: 'doppler', label: 'Doppler finds it' },
    ],
    preset: 'cirr-decomp', days: 190,
    // (a good TIPS candidate: the fluid is controlled with effort and the liver is the best of the four: severity 80%, albumin 2.1, so the fluid can come back
    // as the stent narrows. 2.1, not 3.0, since hales-engine 8608956 took the beat's leak away, which had refilled it; Mohammad, 26 Nov 2026)
    // (0.86, not 0.8, since the RA ramp (engine PR 61, 7 Dec 2026): the drive past its threshold is gentler and at 0.8 the narrowed stent brought back 1.2 L; at 0.86, 1.8 L,
    // as Mohammad OK'd (about 1.7 L, 26 Nov); 0.93 since the kidney threshold moved, engine PR 145, 25 Dec)
    start: { patch: { cirrhosis: 0.93, albumin: 2.1 } },
    // (0.65, not 0.5, since hales-engine b95ecb5: the shunts of advanced cirrhosis stay open months after a TIPS, so a stent narrowed by half left the
    // gradient at 11.3; narrowed by about two thirds it is back over 12 at the end, as the course says.)
    // (0.7, not 0.65, since the stenosis became a taper (hales-engine, TIPS jet retune, 28 Nov): at 0.65 the fluid came back only to 1.2 L, so the stent narrows to 0.7 and it is back at about 1.8 L.)
    ramps: [{ key: 'stenosis.TIPS', from: 50, to: 185, a: 0, b: 0.7 }],
    quiet: ['sten:', 'albumin'],
    settle: 14,
    steps: [
      { day: 10, id: 'tips', set: { tips: { on: true, d: factValue('tips.stent.default') } }, detail: 'For ascites that diuretics did not control.' },
      { day: 140, id: 'doppler', note: { title: 'Doppler shows a narrowed TIPS', detail: 'Slow flow through the stent, and the fluid is coming back.', sev: 'caution' } },
    ],
    story: 'A TIPS on Day {tips} for fluid that diuretics did not control. Months later the stent narrows and the pressure and the fluid climb back; Doppler shows it on Day {doppler}.',
    path: 'TIPS, then the stent narrows',
    state: ['tips', 'ppg', 'ascites'],
    // (the Doppler's day opens the Doppler and the pressures across the stent; today stands on the narrowed stent)
    play: { stops: [
      { at: 'tips', look: [L.ascites, L.along] },
      { at: 'doppler', look: [L.dopplerStent, L.acrossStent] },
      { at: { day: 190 }, view: 'circuit', cam: 'tips', look: [L.dopplerStent, L.acrossStent] },
    ] },
  },

  {
    id: 'hist-bleed-tips', name: 'Bleed, TIPS in 24 hours', group: 'After a bleed', where: 'Varices and banding',
    chapters: [{ label: 'Before the bleed' }, { at: 'bleed', label: 'The bleed' }, { at: 'tips', label: 'After the TIPS' }, { at: 'confusion', label: 'Confusion, treated' }],
    preset: 'cirr-decomp', days: 150,
    // (the first decompensation is the bleed: Child–Pugh B, a year of disease, little fluid under diuretics: severity 75%, albumin 3.1)
    // (0.8, not 0.75, since the kidney's retention threshold moved (hales-engine PR 145, 25 Dec 2026): at 0.75 there was no fluid for the TIPS to take away)
    start: { patch: { cirrhosis: 0.8, albumin: 3.1 }, days: 365 },
    quiet: ['albumin'], settle: 8,
    steps: [
      { day: 10, id: 'bleed', act: 'bleed' },
      { day: 10, id: 'vasoactive', set: vasoOn, label: VASO.label,
        detail: `${vasoDetail('A vasoactive drug until the TIPS:')} A restrictive transfusion (hemoglobin ${factText('hb.transfuse.target')}) alongside.` },
      { day: 10, id: 'band', act: 'band',
        detail: `Endoscopy ${factText('endoscopy.within-12-hours')}: a spurting varix, banded. `
          + 'Active bleeding at endoscopy in a Child–Pugh B patient is a reason for a preemptive TIPS.' },
      { day: 11, id: 'tips', set: { drugs: vasoOff, tips: { on: true, d: factValue('tips.stent.default') } },
        detail: `A covered ${factText('tips.stent.default')} TIPS ${factText('tips.within-24-hours')} of the bleed `
          + `(Baveno VIII: within ${factText('tips.window.max')}, the sooner the better) for a Child–Pugh B patient who was bleeding at endoscopy. `
          + 'The vasoactive drug stops; no beta-blocker is needed with a TIPS.' },
      { day: 45, id: 'confusion', note: { title: 'Confusion after the TIPS', detail: `Hepatic encephalopathy, grade 2, in the first weeks: lactulose, titrated to two or three soft stools a day. The stent stays at ${factText('tips.stent.default')} because it cleared.`, sev: 'caution' } },
    ],
    story: 'A first variceal bleed, Child–Pugh B, still bleeding at endoscopy. A vasoactive drug and a band on Day {bleed}, a covered TIPS on Day {tips}. Confusion on Day {confusion} cleared with lactulose.',
    path: 'Bleed, band, TIPS the next day',
    state: ['tips', 'ppg', 'ascites'],
    // (the confusion is the gut's blood going round the liver through the stent: the slides' own first-pass shot of the liver, as the encephalopathy deck takes it)
    play: { stops: [
      { at: 'tips', look: [L.along, L.dopplerStent] },
      { at: 'confusion', cam: 'liver', lens: 'firstpass' },
    ] },
  },
  {
    id: 'hist-hcv', name: 'Hepatitis C cured, pressure persists', short: 'HCV cured, PH persists', group: 'Cause removed', where: 'After the cause is treated',
    chapters: [{ label: 'Before treatment' }, { at: 'carvedilol', label: 'On carvedilol' }, { at: 'daa', label: 'Antiviral treatment' }, { at: 'svr', label: 'Cured, the pressure persists' }],
    // (a compensated patient whose liver still makes a normal albumin, 4.0 by hand as the clinic's bloods read and as the course was written. The scar
    // starts at 0.62, an HVPG of 12.0 (the pregnancy course starts at 0.65, 12.9): at 0.7 (HVPG 14.6) the engine's kidney retains past its threshold (a sinusoid-to-cava gradient of 13) and the
    // patient grew 4 L of ascites by Day 50. Groszmann 2004: ascites usually forms above a gradient of 12. Mohammad's card, 7 Dec 2026: start lower.)
    preset: 'csph', days: 600, init: { cirrhosis: 0.62, nsbbGain: 0.5, albumin: 4 },
    // (the scar regresses to 0.60 since engine edd57d9, 8 Dec 2026: carvedilol's lighter heart load left a weak responder's fall at 1.5 mmHg, the test's edge)
    ramps: [{ key: 'cirrhosis', from: 90, to: 480, a: 0.62, b: 0.6 }],
    quiet: ['cirrhosis', 'albumin'], settle: 14,
    steps: [
      { day: 14, id: 'carvedilol', set: { drugs: { carvedilol: true } },
        detail: `Compensated cirrhosis with clinically significant portal hypertension: ${factText('drug.dose-6p25-mg')} a day, `
          + `then ${factText('drug.dose-6p25-mg')} twice a day (${factText('carvedilol.dose-12p5-mg')} a day) after three days, if the systolic pressure stays above 90.` },
      { day: 60, id: 'daa', note: { title: 'Antiviral treatment started', detail: 'Sofosbuvir and velpatasvir, once a day for 12 weeks. A direct-acting antiviral is safe in compensated cirrhosis.', sev: 'ok' } },
      { day: 228, id: 'svr', note: { title: 'Cured (SVR12)', detail: 'No virus in the blood 12 weeks after the last dose. The cause is gone and the liver slowly softens, but the portal pressure can stay raised.', sev: 'ok' } },
    ],
    story: 'Compensated hepatitis C cirrhosis with clinically significant portal hypertension, on carvedilol from Day {carvedilol}. Cured by Day {svr}. The gradient eases but stays over 10, so the carvedilol goes on.',
    path: 'Carvedilol, a cure, the pressure stays',
    state: ['hvpg', 'ppg', 'meds'],
    // (the antiviral treats the liver; the cure is seen where the pressure persists, the sinusoid in its lobule; the HVPG and the stiffness say how far it eased)
    play: { stops: [
      { at: { day: 0 }, look: [L.hvpg, L.stiffness] },
      { at: 'daa', cam: 'liver', look: [L.stiffness] },
      { at: 'svr', view: 'lobule', cam: 'lobule:sinusoid', look: [L.hvpg, L.stiffness] },
      { at: { day: 600 }, look: [L.hvpg, L.stiffness] },
    ] },
  },
  {
    id: 'hist-alcohol', name: 'Alcohol cirrhosis, recompensated', short: 'Alcohol, recompensated', group: 'Cause removed', where: 'After the cause is treated',
    chapters: [{ label: 'Decompensated' }, { at: 'abstain', label: 'Abstinent, on carvedilol' }, { at: 'diurOff', label: 'Diuretics stopped' }, { at: 'recomp', label: 'Recompensated' }],
    preset: 'cirr-decomp', days: 720,
    // (the sickest start of the four, after years of drinking: severity 95%, albumin 2.4; the ramps begin there and end where they ended)
    start: { patch: { cirrhosis: 0.95, albumin: 2.4 } },
    ramps: [{ key: 'cirrhosis', from: 0, to: 420, a: 0.95, b: 0.6 }, { key: 'albumin', from: 0, to: 420, a: 2.4, b: 3.9 }],
    quiet: ['cirrhosis', 'albumin'], settle: 14,
    steps: [
      { day: 1, id: 'abstain', note: { title: 'Abstinent from alcohol', detail: 'The cause is removed. The fibrosis can start to regress, and the liver to work better.', sev: 'ok' } },
      { day: 10, id: 'carvedilol', set: { drugs: { carvedilol: true } },
        detail: `Portal hypertension with ascites: ${factText('drug.dose-6p25-mg')} a day, then ${factText('carvedilol.dose-12p5-mg')} a day, `
          + 'while the systolic pressure stays above 90 and the kidneys hold.' },
      { day: 250, id: 'diurOff', set: { diuretics: false }, label: 'Diuretics stopped', detail: 'The ascites has been gone for weeks: spironolactone and furosemide are stopped, and the fluid does not come back.' },
      { day: 440, id: 'recomp', note: { title: 'Recompensated', detail: 'More than six months off diuretics with no ascites, no bleed and no confusion, the cause removed and the albumin back up (Baveno VIII). Carvedilol goes on while the portal hypertension lasts.', sev: 'ok' } },
    ],
    story: 'Decompensated alcohol cirrhosis with ascites. Abstinent from Day {abstain}, carvedilol from Day {carvedilol}. The fluid is gone by Day {diurOff} and diuretics stop; more than six months later, on Day {recomp}, the patient is recompensated.',
    path: 'Abstinence, carvedilol, diuretics stop',
    state: ['hvpg', 'ascites', 'meds'],
    // (abstinence is the liver's own change; recompensation is the sinusoid's resistance falling as the fibrosis regresses)
    play: { stops: [
      { at: { day: 0 }, look: [L.ascites] },
      { at: 'abstain', cam: 'liver', look: [L.stiffness] },
      { at: 'diurOff', look: [L.ascites] },
      { at: 'recomp', view: 'lobule', cam: 'lobule:sinusoid', look: [L.hvpg, L.stiffness] },
    ] },
  },
  {
    id: 'hist-psvd', name: 'PSVD: a bleed with a normal HVPG', short: 'PSVD bleed, normal HVPG', group: 'Without cirrhosis', where: 'Porto-sinusoidal vascular disorder',
    chapters: [{ label: 'Large varices, normal HVPG' }, { at: 'bleed', label: 'The bleed' }, { at: 'carvedilol', label: 'Carvedilol and bands' }, { at: 'band3', label: 'After the last band' }],
    preset: 'psvd', days: 300,
    quiet: ['albumin'],
    steps: [
      { day: 20, id: 'bleed', act: 'bleed' },
      { day: 20, id: 'vasoactive', set: vasoOn, label: VASO.label, detail: `${vasoDetail('A vasoactive drug for the bleed:')} Four days.` },
      { day: 20, id: 'band', act: 'band', detail: 'Banding at endoscopy: large varices, and no cirrhosis on the biopsy. The HVPG is normal because the obstruction is before the sinusoids, and it says nothing of the bleeding risk (Baveno VIII).' },
      { day: 24, id: 'carvedilol', set: { drugs: { ...vasoOff, carvedilol: true } }, detail: `Secondary prophylaxis: a beta-blocker with banding, ${factText('carvedilol.dose-12p5-mg')} a day.` },
      { day: 48, id: 'band2', act: 'band', detail: `Banding again, ${BLEED.evl.interval}, until the varices are gone.` },
      { day: 76, id: 'band3', act: 'band', detail: `The third session: the varices are small and the program ends. Endoscopy again ${factText('eradication.every-6-to-12-months')}.` },
    ],
    story: 'Large varices bleed on Day {bleed} with an HVPG that is normal. A band and a vasoactive drug that day, carvedilol from Day {carvedilol}, and two more bands, to Day {band3}. The HVPG stays low, and the PPG, from the portal vein, stays high.',
    path: 'Bleed, band, carvedilol, more bands',
    state: ['hvpg', 'ppg', 'meds'],
    // (the block is before the sinusoids, at the portal triad: the HVPG is normal there and says nothing of the risk, which is the case's point)
    play: { stops: [
      { at: { day: 0 }, view: 'lobule', cam: 'lobule:triad', look: [L.hvpg, L.endoscopy] },
      { at: 'bleed', look: [L.endoscopy, L.hvpgNormal] },
      { at: 'band2', look: [L.endoscopy] },
      { at: 'band3', look: [L.endoscopy] },
      { at: { day: 300 }, look: [L.hvpg, L.along] },
    ] },
  },
  {
    id: 'hist-brto', name: 'Gastric varix bleed, BRTO', group: 'After a bleed', where: 'Varices and banding',
    chapters: [{ label: 'Before the bleed' }, { at: 'bleed', label: 'The gastric bleed' }, { at: 'brto', label: 'After BRTO' }, { at: 'carvedilol', label: 'New esophageal varices' }],
    preset: 'gastric-varix', days: 240,
    quiet: ['albumin'], settle: 14,
    steps: [
      { day: 20, id: 'bleed', act: 'bleed', site: 'GV' },
      { day: 20, id: 'vasoactive', set: vasoOn, label: VASO.label, detail: `${vasoDetail('A vasoactive drug for the bleed from a gastric varix:')} For ${VASO.days}.` },
      { day: 20, id: 'glue', scope: true, set: { occluded: { C2: true } }, label: 'EUS coils and glue',
        detail: `Endoscopy ${factText('endoscopy.within-12-hours')}. A band cannot close a varix this large: EUS-guided coils hold cyanoacrylate glue in it, `
          + 'the varix is obliterated and the bleeding stops (Baveno VIII). The gastrorenal shunt stays open, so it is closed next.' },
      { day: 23, id: 'brto', set: { drugs: vasoOff, occluded: { C5: true } }, label: 'BRTO', detail: 'Balloon-occluded retrograde transvenous obliteration of the gastrorenal shunt, three days after the bleed. The varix thromboses; the portal pressure and the ascites can rise afterwards.' },
      { day: 40, id: 'carvedilol', scope: true, set: { drugs: { carvedilol: true } }, detail: `Endoscopy after the BRTO finds new large esophageal varices: carvedilol, ${factText('carvedilol.dose-12p5-mg')} a day.` },
      { day: 47, id: 'band', act: 'band', detail: 'The first band session on the new esophageal varices.' },
      { day: 75, id: 'band2', act: 'band', detail: 'A second session, a month on.' },
      { day: 103, id: 'band3', act: 'band', detail: 'The third session, to eradicate them.' },
    ],
    story: 'A fundal varix bleeds on Day {bleed}. A vasoactive drug and antibiotics, EUS-guided coils and glue the same day, then BRTO on Day {brto}. The shunt that fed it is closed, the portal pressure rises, and new esophageal varices need carvedilol from Day {carvedilol} and bands to Day {band3}.',
    path: 'Bleed, BRTO, then the esophageal varices',
    state: ['ppg', 'meds'],
    // (the fundal varix and its shunt on the fundus, as the gastric varices deck frames BRTO; the esophageal varices after it at endoscopy. The bleed stops are the bleed's own: it bleeds at the
    // fundus, where the esophageal scope has nothing to see, and the glue that stops it is watched on the figure: case/looks.ts GLUE_LOOK, the stops' default for a fundal bleed)
    play: { stops: [
      { at: 'brto', look: [L.along, L.endoscopy] },
      { at: 'carvedilol', look: [L.endoscopy] },
    ] },
  },
  {
    id: 'hist-pregnancy', name: 'Cirrhosis in pregnancy', group: 'Pregnancy', where: 'Varices in pregnancy',
    // (the weeks are the ramp's: week = 6 + (day - 30) / 7. The trimesters start at 14 and 28 weeks, Days 86 and 184.)
    chapters: [
      { label: 'Before pregnancy' }, { at: 'preg', label: 'First trimester' }, { at: { day: 86 }, label: 'Second trimester: scope, propranolol' },
      { at: { day: 184 }, label: 'Third trimester: pressure climbing' }, { at: 'delivery', label: 'After delivery' },
    ],
    preset: 'csph', days: 330, init: { cirrhosis: 0.65 },
    ramps: [{ key: 'gestation', from: 30, to: 254, a: 6, b: 38 }],
    quiet: ['cirrhosis', 'gestation'],
    // (nobody can scope before the second trimester: the varices' large size and red wale marks, which the model raises as the blood volume grows, are known at the screening endoscopy, 18 weeks)
    steps: [
      { day: 30, id: 'preg', set: { gestation: 6 }, label: 'Pregnant', detail: 'Compensated cirrhosis, a planned pregnancy. The varices are not scoped in the first trimester.' },
      {
        day: 114, id: 'egd', scope: true,
        note: { title: 'Screening endoscopy', detail: 'The first look at the varices, in the second trimester, with sedation and fetal monitoring: large varices with red wale marks.', sev: 'danger' },
      },
      { day: 114, id: 'prop', set: { drugs: { propranolol: true } },
        detail: `Propranolol, ${factText('propranolol.dose-20-mg')} twice a day, raised to a heart rate of 55 to 60. It is the usual beta-blocker in pregnancy.` },
      // (a beta-blocker or band ligation in primary prophylaxis, not both: owner, 1 Dec 2026, Pregnancy slide 5. Her CSPH calls for the beta-blocker, so she has no bands.)
      {
        day: 191, id: 'third',
        note: {
          title: 'Pressure climbing, no scope now', sev: 'danger',
          detail: 'The blood volume peaks in the third trimester and the gradient is back over 12 mmHg, so bleeding is more likely. '
            + 'No scope until after the delivery: the propranolol stays at the full dose. '
            + 'Plan a short second stage, and scope again about 6 weeks after the delivery.',
        },
      },
      { day: 254, id: 'delivery', set: { gestation: 0 }, label: 'Delivery', detail: 'Vaginal delivery at 38 weeks with a short second stage. The propranolol goes on after, as it is safe in breastfeeding.' },
    ],
    story: 'Compensated cirrhosis; pregnant on Day {preg}. The varices are first scoped in the second trimester, Day {egd}: propranolol that day, and no bands. The pressure climbs again from Day {third}, with no scope until after the delivery on Day {delivery}.',
    path: 'Pregnancy, scope, propranolol, delivery',
    state: ['hvpg', 'meds'],
    // (pregnancy raises the blood volume and the flow into the gut and the spleen, and delivery lets it fall: both on the Circuit's splanchnic inflow, in the flow lens)
    play: { stops: [
      { at: 'preg', view: 'circuit', cam: 'splanchnic', lens: 'flow', look: [L.overTime] },
      { at: 'egd', look: [L.endoscopy] },
      { at: 'delivery', view: 'circuit', cam: 'splanchnic', lens: 'flow', look: [L.overTime] },
    ] },
  },
  {
    id: 'hist-cardiac', name: 'Cardiac cirrhosis', group: 'Clots and outflow', where: 'Portal vein and hepatic veins',
    chapters: [{ label: 'Congestion from the right heart' }, { at: 'diur', label: 'On diuretics' }, { at: 'hf', label: 'After the tricuspid repair' }],
    preset: 'rhf', days: 300, init: { cirrhosis: 0.2 },
    // (The patient comes in untreated and the course starts the diuretics on Day 20. Since hales-engine #26 the rhf preset is a patient past diagnosis, already on them
    // (Mohammad, 6 Dec 2026), so the Day 20 step set what was already set: a change of nothing, read as "Change", with no effect on the fluid. This patient is the preset's
    // years of congestion without the diuretics; play.ts now refuses a step that changes nothing, for every course.)
    start: { patch: { diuretics: false } },
    quiet: ['cirrhosis', 'albumin'], settle: 14,
    steps: [
      { day: 20, id: 'diur', set: { diuretics: true }, detail: 'A loop diuretic with spironolactone for the fluid. The liver is congested by the failing right heart, not obstructed.' },
      { day: 120, id: 'hf', set: { tr: 0.15, contractility: 0.8 }, label: 'Tricuspid repair and heart failure treatment', detail: 'A transcatheter repair of the tricuspid valve, and treatment of the failing heart: the right atrial pressure falls and the liver decongests.' },
    ],
    story: 'Years of right heart failure and tricuspid regurgitation have congested the liver. Diuretics from Day {diur}, a tricuspid repair on Day {hf}. The HVPG stays normal throughout: both wedged and free pressures are high.',
    path: 'Diuretics, then the valve is repaired',
    state: ['hvpg', 'ascites', 'meds'],
    // (the congestion runs back from the right heart through the hepatic veins, the liver to the right atrium; the diuretics are for the fluid; the HVPG stays normal)
    play: { stops: [
      { at: { day: 0 }, cam: 'route', look: [L.hvpg, L.along] },
      { at: 'diur', cam: 'fit', look: [L.ascites] },
      { at: 'hf', look: [L.hvpg, L.along] },
      { at: { day: 300 }, cam: 'route', look: [L.hvpg, L.ascites] },
    ] },
  },
];

/** The day of each named step. */
export const dayOfStep = (c: Course, id: string): number => c.steps.find((s) => s.id === id)?.day ?? NaN;
/** The story with each {id} put to its step's day. */
export const storyOf = (c: Course): string => c.story.replace(/\{(\w+)\}/g, (_, id: string) => String(dayOfStep(c, id)));

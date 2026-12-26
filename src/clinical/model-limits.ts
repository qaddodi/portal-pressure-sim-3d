// Where the model is known to differ from patients, said once, on the card that shows it (13 Dec 2026, outside review item 4 and top-ten #2; Mohammad: "implement").
//
// Behaviours the engine shows that the literature does not back. Each has ONE line, in the teaching voice, with no number in it (a number is a clinical figure and lives in
// facts.ts or the engine's own ledger, never in a caption). The line is laid on a slide by `decks/overlay/limits.ts`, on a model patient's history by the History card and Story,
// and on a Treat order by the Changes list. Nothing here changes a number of the model: it only says where the model is off.
//
// How a place earned its line (so a new slide can be judged the same way): the engine was run on the slide's own chain of steps with and without the thing the limit is about
// (the beta-blocker, the TIPS, the terlipressin, the infusion), and the line is on a slide only when that moved a reading the slide prints (a tile, a {token} of its words,
// a chart line). A slide that merely stands on a patient who is on the drug, with the reading unmoved or not printed, carries nothing.
//
// What was checked, and against what (read in the session from the engine's literature folder, 13 Dec 2026; the line says no more than these):
//   bb-ascites    Bañares R et al, Hepatology 2002;36:1367 (literature/pdf/banares2002.txt): long-term carvedilol raised the plasma volume (Table 3: 3.1 to 3.4 L, P < .05) and the weight, and more
//                 patients needed a higher diuretic dose for new or worse ascites or ankle oedema (7 of 26 on carvedilol, 2 of 24 on propranolol, P = .07). The model instead drains the belly of
//                 a patient who already has ascites (the kidney's drive reads the sinusoidal gradient, kidney.js, so any fall in the HVPG becomes sodium excretion). AASLD 2021 (Biggins) only
//                 says a beta-blocker is "not necessarily contraindicated" in refractory ascites and asks for caution; it names no ascites benefit. (In a compensated patient the model's
//                 direction agrees with the one randomized trial that reduced ascites, PREDESCI: so the line is only on a patient who already has fluid.)
//   terli-days    Escorsell A et al, J Hepatol 1997;26:621 (literature/pdf/escorsell1997.txt): the effect of one injection was measured to 4 hours. The model has no wearing off, so its
//                 settled state is the peak held for as long as it runs (3 days in the review's probe: output down by almost half in a compensated patient).
//   tips-ascites  Quiroga J et al, Hepatology 1995;21:986 (literature/pdf/quiroga1995.txt): tense ascites in all 17 before the TIPS, mild or none in 56% at 1 month and 66% at 3 to 6 months.
//                 The model clears all of it (engine ledger row tips.ascites.1mo.quiroga, marked "low": model 0 against 0.1 to 3 L), in 5 to 10 days in the histories.

import { ascitesGrade } from '../engine/hales/portal/grades.js';
import { factText } from './facts.ts';

export type LimitId = 'bb-ascites' | 'terli-days' | 'tips-ascites' | 'nrh-stiffness' | 'csph-milder';

/** The note's own opening, two words and a colon, in the caption's own ink: no chip, no badge. */
export const LIMIT_LEAD = 'Model limit:';

/** What each limit says. One sentence or two, no number. */
export const LIMIT_WORDS: Readonly<Record<LimitId, string>> = {
  'bb-ascites': 'Ascites falls on a beta-blocker here. In the carvedilol trial the plasma volume rose.',
  'terli-days': 'Terlipressin stays at full effect here. The data stop after hours.',
  'tips-ascites': 'TIPS clears all ascites here. Patients clear it slower, in part.',
  'nrh-stiffness': 'Nodules add no liver stiffness here. Patients can read stiffer than their scar explains.',
  // (his card of 25 Dec 2026, docs/decisions.md: the one line with a figure, read from the facts table)
  'csph-milder': `This HVPG is below the trial patients' mean of ${factText('csph.trials.hvpg')}.`,
};

/** The same four limits as the printed notes say them (owner, 15 Dec 2026, on the editorial review: "Print-only wording"; the slides keep LIMIT_WORDS). Each stands alone, beside the
 *  figure it qualifies, names the treatment and the finding, and gives no number; the notes never name the machine behind the figures, so the qualification is said as "illustrative". */
export const LIMIT_PRINT: Readonly<Record<LimitId, string>> = {
  'bb-ascites': 'The decrease in ascites shown on the beta-blocker is illustrative. Do not use it to estimate the effect of carvedilol on ascites; in the carvedilol trial, plasma volume rose.',
  'terli-days': 'The full effect of terlipressin is extended here over several days for illustration. The hemodynamic measurements it rests on cover only the first hours after a dose.',
  'tips-ascites': 'Ascites resolves completely after the TIPS in this illustration. In practice, improvement after TIPS is often slower or incomplete.',
  'nrh-stiffness': 'Nodular regenerative hyperplasia adds no liver stiffness in this illustration. In patients the liver can be stiffer than its fibrosis explains.',
  'csph-milder': `This illustrative patient has CSPH, but the HVPG is below the mean in the trials of compensated cirrhosis with CSPH: ${factText('csph.trials.hvpg')} `
    + `in Villanueva 2016 and ${factText('csph.trials.hvpg-placebo')} in the placebo arm of PREDESCI.`,
};

/** The whole caption: the lead, then the words. */
export const limitLine = (id: LimitId): string => `${LIMIT_LEAD} ${LIMIT_WORDS[id]}`;

/** Several limits on one card, in the order given, each its own sentence run. */
export const limitLines = (ids: readonly LimitId[]): string => ids.map(limitLine).join(' ');

/** The Treat order (an `activeInterventions` key, ui/action/changes.ts) whose result a limit is about, shown under the order in the Changes list. */
export const ORDER_LIMITS: Readonly<Record<string, LimitId>> = {
  'drug:propranolol': 'bb-ascites',
  'drug:carvedilol': 'bb-ascites',
  'drug:terlipressin': 'terli-days',
  tips: 'tips-ascites',
};

/** The limits about ascites falling: nothing to say of a patient who never had any. */
const ABOUT_ASCITES: ReadonlySet<LimitId> = new Set(['bb-ascites', 'tips-ascites']);
/** Whether a volume is ascites by the engine's own grade (trace fluid is not). */
export const isAscites = (liters: number | undefined): boolean => liters != null && ascitesGrade(liters * 1000).grade > 0;
/** The limit to say under an order, or null. `hadAscites`: the patient has ascites, or had it on this record (the order may have cleared it since). */
export const orderLimit = (key: string, hadAscites: boolean): LimitId | null => {
  const id = ORDER_LIMITS[key];
  return id && (hadAscites || !ABOUT_ASCITES.has(id)) ? id : null;
};

/**
 * The model patients (histories) whose course shows a limit, and the chapter of the story where it shows. `chapter` is the chapter's label as courses.ts authors it
 * (the Story puts the line under that chapter's heading); a history with no chapter says it once on its menu card only.
 * The runs behind each row (counterfactual courses, 13 Dec 2026, asc in L on the days shown, with the thing and without):
 *   hist-alcohol   carvedilol from Day 10: 0.31 on Day 90 and 0 by Day 140; without it 1.9 and 1.4
 *   hist-brto      carvedilol from Day 40: 0.68 on Day 90 and 0.45 on Day 200; without it 2.2 and 1.9
 *   hist-pregnancy propranolol from Day 114: 0.30 on Day 110 to 0.002 on Day 120; without it 0.32
 *   hist-ascites   TIPS on Day 110: 2.6 to 0.19 by Day 120, 0 by Day 140; without it 2.9 and 3.0
 *   hist-tips-narrowed  TIPS on Day 10: 2.3 to 0.04 by Day 15 and 0 by Day 20; without it 2.3
 */
export const HISTORY_LIMITS: Readonly<Record<string, readonly { limit: LimitId; chapter: string }[]>> = {
  'hist-alcohol': [{ limit: 'bb-ascites', chapter: 'Abstinent, on carvedilol' }],
  'hist-brto': [{ limit: 'bb-ascites', chapter: 'New esophageal varices' }],
  'hist-pregnancy': [{ limit: 'bb-ascites', chapter: 'Second trimester: scope, propranolol' }],
  'hist-ascites': [{ limit: 'tips-ascites', chapter: 'After the TIPS' }],
  'hist-tips-narrowed': [{ limit: 'tips-ascites', chapter: 'The TIPS holds the fluid' }],
};

/** The limits a history shows, in order, once each (the menu card's line). */
export const historyLimits = (id: string | null | undefined): LimitId[] => [...new Set((id ? HISTORY_LIMITS[id] ?? [] : []).map((x) => x.limit))];
/** The limits a history's story shows under one chapter. */
export const chapterLimits = (id: string | null | undefined, chapter: string): LimitId[] => (id ? HISTORY_LIMITS[id] ?? [] : []).filter((x) => x.chapter === chapter).map((x) => x.limit);

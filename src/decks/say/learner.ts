// The learner's own wording for a slide, where the paper must say it differently from the screen (editorial review, 15 Dec 2026, recommendation 9: "Write dedicated learner-facing
// prose"). Prefer fixing the talk's own words, which the slide and the Presenter view share: an entry here is for a field the card cannot hold at the length the notes need, such as a
// card line that must stay short on screen but reads as a fragment on paper. Keyed by `<talk id>/<slide id>`; each field given replaces the talk's field before the textbook pass
// (textbook.ts textbookDeck), so the spelling and typography rules still apply. A number is never typed here: keep the talk's brace tokens and fact tokens as they are.
// tests/notes-learner.test.ts holds every key to a slide that exists and every entry to the tokens of the field it replaces.
import { expandFactsIn } from '../../clinical/expand.ts';
import type { Slide } from '../schema.ts';
import { partBaseOf } from '../overlay.ts';
import { ALBUMIN } from './learner/albumin.ts';
import { ASCITES } from './learner/ascites.ts';
import { BLEED_72H } from './learner/bleed-72h.ts';
import { BUDD_CHIARI } from './learner/budd-chiari.ts';
import { CARVEDILOL } from './learner/carvedilol.ts';
import { CAUSE_TREATED } from './learner/cause-treated.ts';
import { CHOOSE_TREATMENT } from './learner/choose-treatment.ts';
import { CIRCUIT } from './learner/circuit.ts';
import { CIRCULATION } from './learner/circulation.ts';
import { DAY } from './learner/day.ts';
import { DOPPLER } from './learner/doppler.ts';
import { ENCEPHALOPATHY } from './learner/encephalopathy.ts';
import { ENDOSCOPY } from './learner/endoscopy.ts';
import { FIRST_TAP } from './learner/first-tap.ts';
import { GASTRIC_VARICES } from './learner/gastric-varices.ts';
import { HISTORY } from './learner/history.ts';
import { HVPG } from './learner/hvpg.ts';
import { HYPERDYNAMIC } from './learner/hyperdynamic.ts';
import { KIDNEY } from './learner/kidney.ts';
import { LANDMARK_TRIALS } from './learner/landmark-trials.ts';
import { LOBULE } from './learner/lobule.ts';
import { MASLD } from './learner/masld.ts';
import { MESO_REX } from './learner/meso-rex.ts';
import { NCPH } from './learner/ncph.ts';
import { NEXT_BLEED } from './learner/next-bleed.ts';
import { OUTFLOW } from './learner/outflow.ts';
import { PREGNANCY } from './learner/pregnancy.ts';
import { PREHEPATIC } from './learner/prehepatic.ts';
import { RECOMPENSATION } from './learner/recompensation.ts';
import { SAME_GRADIENT } from './learner/same-gradient.ts';
import { SITES } from './learner/sites.ts';
import { SPLEEN } from './learner/spleen.ts';
import { STIFFNESS } from './learner/stiffness.ts';
import { TEN_YEARS } from './learner/ten-years.ts';
import { TIPPING } from './learner/tipping.ts';
import { TIPS_CANDIDACY } from './learner/tips-candidacy.ts';
import { TIPS_COMPLETE } from './learner/tips-complete.ts';
import { TIPS_DOPPLER } from './learner/tips-doppler.ts';
import { TREATMENT } from './learner/treatment.ts';
import { TWO_INFLOWS } from './learner/two-inflows.ts';
import { TWO_LESIONS } from './learner/two-lesions.ts';
import { VARICEAL_BLEED } from './learner/variceal-bleed.ts';
import { VARICES } from './learner/varices.ts';
import { WHERE_RESISTANCE } from './learner/where-resistance.ts';

export type LearnerFields = Partial<Pick<Slide, 'title' | 'line' | 'notes' | 'caveat' | 'vignette' | 'question' | 'caseQ' | 'ask'>>;

/** Each talk's own words by slide id, one file a talk (learner/). */
const TALKS: Readonly<Record<string, Readonly<Record<string, LearnerFields>>>> = {
  albumin: ALBUMIN, ascites: ASCITES, 'bleed-72h': BLEED_72H, 'budd-chiari': BUDD_CHIARI, carvedilol: CARVEDILOL, 'cause-treated': CAUSE_TREATED,
  'choose-treatment': CHOOSE_TREATMENT, circuit: CIRCUIT, circulation: CIRCULATION, day: DAY, doppler: DOPPLER, encephalopathy: ENCEPHALOPATHY, endoscopy: ENDOSCOPY,
  'first-tap': FIRST_TAP, 'gastric-varices': GASTRIC_VARICES, history: HISTORY, hvpg: HVPG, hyperdynamic: HYPERDYNAMIC, kidney: KIDNEY,
  'landmark-trials': LANDMARK_TRIALS, lobule: LOBULE, masld: MASLD, 'meso-rex': MESO_REX, ncph: NCPH, 'next-bleed': NEXT_BLEED, outflow: OUTFLOW, pregnancy: PREGNANCY,
  prehepatic: PREHEPATIC, recompensation: RECOMPENSATION, 'same-gradient': SAME_GRADIENT, sites: SITES, spleen: SPLEEN, stiffness: STIFFNESS,
  'ten-years': TEN_YEARS, tipping: TIPPING,
  'tips-candidacy': TIPS_CANDIDACY, 'tips-complete': TIPS_COMPLETE, 'tips-doppler': TIPS_DOPPLER, treatment: TREATMENT, 'two-inflows': TWO_INFLOWS,
  'two-lesions': TWO_LESIONS, 'variceal-bleed': VARICEAL_BLEED, varices: VARICES, 'where-resistance': WHERE_RESISTANCE,
};

export const LEARNER: Readonly<Record<string, LearnerFields>> =
  expandFactsIn(Object.fromEntries(Object.entries(TALKS).flatMap(([talk, slides]) => Object.entries(slides).map(([slide, words]) => [`${talk}/${slide}`, words]))));

/** Between two paragraphs of a learner's `notes`: the notes' text is one string, and the printed background sets each part as a paragraph (handout.ts blockHTML). */
export const PARA = '¶';
/** A slide written for the reader prints its case before its key line, so the reader meets the patient first (Mohammad's pick, 22 Dec 2026). */
export const patientFirst = (deckId: string, slideId: string): boolean => `${deckId}/${slideId}` in LEARNER;

/** The slide with its learner wording, if it has any. The learner's words are the whole slide's, so on a screen that cuts the slide into parts they stand on its first part, and a later part
 *  (`prevent-2`) says nothing more: its share of the talk's own words told the same thing again beside them. */
export function learnerSlide(deckId: string, s: Slide): Slide {
  const own = LEARNER[`${deckId}/${s.id}`];
  if (own) return { ...s, ...own };
  const base = partBaseOf(deckId, s.id), whole = base ? LEARNER[`${deckId}/${base}`] : undefined;
  return whole ? { ...s, ...Object.fromEntries(Object.keys(whole).filter((k) => k !== 'title').map((k) => [k, k === 'line' ? '' : undefined])) } : s;
}

// What Mohammad's talks review of 2 Dec 2026 took out (merges 9, 10, 14, 15; docs/approved/talks-menu.md), for the tests that hold a talk to the inventory,
// so a slide the review removed on purpose is never reported missing. The retired talks themselves are the app's old-link aliases (src/ui/deck/deck-of.ts RETIRED_TALKS).
import { RETIRED_TALKS } from '../src/ui/deck/deck-of.ts';
export { RETIRED_TALKS };
/** Slides taken out of a talk that stays ("deck/slide"): each is taught in the talk named. */
export const REMOVED_SLIDES: Readonly<Record<string, string>> = {
  'ten-years/course': '25 Dec, "Merge into one": the talk ends on one summary',
  'kidney/path-carv': 'carvedilol', 'kidney/hold': 'carvedilol', 'kidney/confirm': 'albumin',
  // (11 Dec 2026 deck review: ANSWER, ATTIRE and MACHT are the one trials slide; BATO is folded into the variants slide)
  'albumin/answer': 'albumin', 'albumin/attire': 'albumin', 'albumin/macht': 'albumin', 'gastric-varices/bato': 'gastric-varices', 'encephalopathy/embolize-flows': 'encephalopathy',
  // (11 Dec 2026 deck review: five talks merged and cut; each slide is taught in the slide named)
  'recompensation/path-recomp': 'recompensation', 'recompensation/traps': 'recompensation',
  'tipping/injury-card': 'tipping', 'tipping/nocsph': 'tipping', 'tipping/mouth': 'tipping',
  'budd-chiari/stent-lumen': 'budd-chiari', 'budd-chiari/alf': 'budd-chiari',
  'prehepatic/anticoag-lumen': 'prehepatic', 'prehepatic/path-pvtdur': 'prehepatic', 'prehepatic/pvt-anticoag-lumen': 'prehepatic',
  'stiffness/aasld': 'stiffness',
  // (11 Dec 2026: Carvedilol's rise-path is the rise slide, and Next bleed's fundal detour is taught in full by Gastric varices)
  'carvedilol/rise-path': 'carvedilol', 'next-bleed/gastric': 'gastric-varices',
  'tips-complete/baseline': 'tips-doppler', 'tips-complete/jet': 'tips-doppler', 'tips-complete/dysfunction': 'tips-doppler',
  // (Mohammad, 11 Dec 2026, deck review: the candidacy section TIPS complete shared word for word with TIPS candidacy is taught there only)
  'tips-complete/pre': 'tips-candidacy', 'tips-complete/rescue': 'tips-candidacy', 'tips-complete/ascites': 'tips-candidacy', 'tips-complete/price': 'tips-candidacy',
  'tips-complete/liver': 'tips-candidacy', 'tips-complete/heart': 'tips-candidacy', 'tips-complete/brain': 'tips-candidacy',
  // (Mohammad, 11 Dec 2026, deck review, "What the scope sees": one insufflation slide; the transmural pressure and its curve are taught on endoscopy/air)
  'endoscopy/across': 'endoscopy', 'endoscopy/relation': 'endoscopy',
  // (Mohammad, 23 Dec 2026, "All 21 talks": the talks reordered, and the slides another slide already teaches taken out)
  'ascites/path-hold': 'carvedilol', 'ascites/where-fig': 'ascites', 'carvedilol/low': 'carvedilol', 'cause-treated/high2-plane': 'cause-treated',
  'cause-treated/path-stopcarv': 'carvedilol', 'cause-treated/relation': 'cause-treated', 'choose-treatment/a4-grid': 'prehepatic',
  'choose-treatment/menu': 'treatment', 'encephalopathy/menu': 'treatment', 'encephalopathy/relation': 'tips-complete', 'hvpg/bc': 'sites',
  'hvpg/heart': 'sites', 'hvpg/ppg': 'sites', 'kidney/carv': 'carvedilol', 'kidney/pressure': 'kidney', 'masld/start': 'cause-treated',
  'masld/regress': 'cause-treated', 'masld/regress-lobule': 'cause-treated', 'ncph/eus': 'hvpg', 'ncph/eus-ladder': 'hvpg',
  'ncph/wedge-direct': 'hvpg', 'ncph/wedge-revalid': 'hvpg', 'ten-years/bands-liver': 'ten-years', 'ten-years/path-ladder-end': 'ten-years',
  'ten-years/path-secprop': 'next-bleed', 'ten-years/relation': 'varices', 'tips-complete/dips': 'budd-chiari',
  'tips-complete/gastric': 'gastric-varices', 'treatment/flowres': 'circuit', 'two-inflows/path-pvtgrid': 'prehepatic',
  'variceal-bleed/late': 'tips-candidacy', 'variceal-bleed/path2': 'variceal-bleed',
};
/** Slides moved from a retired talk into its successor: old "deck/slide" → new "deck/slide". */
export const MOVED_SLIDES: Readonly<Record<string, string>> = { 'gradients/where': 'hvpg/where', 'gradients/how-ppg': 'hvpg/how-ppg',
  'ncph/wedge-valid': 'hvpg/wedge-low', 'ncph/wedge-leak': 'hvpg/wedge-leak', 'ncph/wedge-rewedge': 'hvpg/wedge-rewedge',
  'tips-complete/tube': 'tips-doppler/tube', 'tips-complete/waist': 'tips-doppler/waist',
};
/** Whether an inventory slide ("deck/slide") is no longer played where the inventory has it. */
export const goneEarlier = (key: string): boolean => key.split('/')[0]! in RETIRED_TALKS || key in REMOVED_SLIDES;
/** The 3D slides that come from another talk (they have no inventory row under their new talk). */
export const movedIn = (key: string): boolean => Object.values(MOVED_SLIDES).includes(key);
/** Talks Mohammad renamed on 2 Dec 2026 (Q4, "Rename all four"): id → the old title (the deck now carries its new one). */
export const RENAMED_FROM_BASE: Readonly<Record<string, string>> = {
  endoscopy: 'The varix changes when you insufflate', 'two-lesions': 'Two lesions, one circulation',
  tipping: 'What precipitates decompensation in compensated cirrhosis', outflow: 'After the sinusoids: central veins and the heart',
};

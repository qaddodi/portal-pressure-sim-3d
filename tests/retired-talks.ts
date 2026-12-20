// What Mohammad's talks review of 2 Dec 2026 took out (merges 9, 10, 14, 15; docs/approved/talks-menu.md), for the tests that hold a talk to the original inventory,
// so a slide the review removed on purpose is never reported missing. The retired talks themselves are the app's old-link aliases (src/ui/deck/deck-of.ts RETIRED_TALKS).
import { RETIRED_TALKS } from '../src/ui/deck/deck-of.ts';
export { RETIRED_TALKS };
/** Slides taken out of a talk that stays ("deck/slide"): each is taught in the talk named. */
export const REMOVED_SLIDES: Readonly<Record<string, string>> = {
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
};
/** Slides moved from a retired talk into its successor: old "deck/slide" → new "deck/slide". */
export const MOVED_SLIDES: Readonly<Record<string, string>> = { 'gradients/where': 'hvpg/where', 'gradients/how-ppg': 'hvpg/how-ppg' };
/** Whether an original inventory slide ("deck/slide") is no longer played where the original had it. */
export const goneEarlier = (key: string): boolean => key.split('/')[0]! in RETIRED_TALKS || key in REMOVED_SLIDES;
/** The 3D slides that come from another original talk (they have no original row under their new talk). */
export const movedIn = (key: string): boolean => Object.values(MOVED_SLIDES).includes(key);
/** Talks Mohammad renamed on 2 Dec 2026 (Q4, "Rename all four"): id → the original old title (the deck now carries its new one). */
export const RENAMED_FROM_BASE: Readonly<Record<string, string>> = {
  endoscopy: 'The varix changes when you insufflate', 'two-lesions': 'Two lesions, one circulation',
  tipping: 'What precipitates decompensation in compensated cirrhosis', outflow: 'After the sinusoids: central veins and the heart',
};

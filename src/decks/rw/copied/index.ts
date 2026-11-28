// Copied. Kept here since 28 Nov 2026: edit this file directly.
import type { CopiedDeck } from '../types.ts';

/** The decks of batch B13c, R to W by id. A deck's words are one dynamic import, so they load only when the deck is opened (decks open instantly). */
export const RW_LOADERS: Readonly<Record<string, () => Promise<CopiedDeck>>> = {
  'sites': () => import('./sites.ts').then((m) => m.SITES),
  'stiffness': () => import('./stiffness.ts').then((m) => m.STIFFNESS),
  'varices': () => import('./varices.ts').then((m) => m.VARICES),
  'treatment': () => import('./treatment.ts').then((m) => m.TREATMENT),
  'shunts': () => import('./shunts.ts').then((m) => m.SHUNTS),
  'tips-doppler': () => import('./tips-doppler.ts').then((m) => m.TIPS_DOPPLER),
  'variceal-bleed': () => import('./variceal-bleed.ts').then((m) => m.VARICEAL_BLEED),
  'two-inflows': () => import('./two-inflows.ts').then((m) => m.TWO_INFLOWS),
  'recompensation': () => import('./recompensation.ts').then((m) => m.RECOMPENSATION),
  'where-resistance': () => import('./where-resistance.ts').then((m) => m.WHERE_RESISTANCE),
  'ten-years': () => import('./ten-years.ts').then((m) => m.TEN_YEARS),
  'tipping': () => import('./tipping.ts').then((m) => m.TIPPING),
  'same-gradient': () => import('./same-gradient.ts').then((m) => m.SAME_GRADIENT),
  'two-lesions': () => import('./two-lesions.ts').then((m) => m.TWO_LESIONS),
  'tips-candidacy': () => import('./tips-candidacy.ts').then((m) => m.TIPS_CANDIDACY),
  'tips-complete': () => import('./tips-complete.ts').then((m) => m.TIPS_COMPLETE),
};

export const RW_IDS: readonly string[] = ["sites","stiffness","varices","treatment","shunts","tips-doppler","variceal-bleed","two-inflows","recompensation","where-resistance","ten-years","tipping","same-gradient","two-lesions","tips-candidacy","tips-complete"];

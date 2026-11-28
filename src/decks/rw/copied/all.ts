// Copied. Kept here since 28 Nov 2026: edit this file directly.
import type { CopiedDeck } from '../types.ts';
import { SITES } from './sites.ts';
import { STIFFNESS } from './stiffness.ts';
import { VARICES } from './varices.ts';
import { TREATMENT } from './treatment.ts';
import { SHUNTS } from './shunts.ts';
import { TIPS_DOPPLER } from './tips-doppler.ts';
import { VARICEAL_BLEED } from './variceal-bleed.ts';
import { TWO_INFLOWS } from './two-inflows.ts';
import { RECOMPENSATION } from './recompensation.ts';
import { WHERE_RESISTANCE } from './where-resistance.ts';
import { TEN_YEARS } from './ten-years.ts';
import { TIPPING } from './tipping.ts';
import { SAME_GRADIENT } from './same-gradient.ts';
import { TWO_LESIONS } from './two-lesions.ts';
import { TIPS_CANDIDACY } from './tips-candidacy.ts';
import { TIPS_COMPLETE } from './tips-complete.ts';

export const DECKS: Readonly<Record<string, CopiedDeck>> = {
  'sites': SITES,
  'stiffness': STIFFNESS,
  'varices': VARICES,
  'treatment': TREATMENT,
  'shunts': SHUNTS,
  'tips-doppler': TIPS_DOPPLER,
  'variceal-bleed': VARICEAL_BLEED,
  'two-inflows': TWO_INFLOWS,
  'recompensation': RECOMPENSATION,
  'where-resistance': WHERE_RESISTANCE,
  'ten-years': TEN_YEARS,
  'tipping': TIPPING,
  'same-gradient': SAME_GRADIENT,
  'two-lesions': TWO_LESIONS,
  'tips-candidacy': TIPS_CANDIDACY,
  'tips-complete': TIPS_COMPLETE,
};

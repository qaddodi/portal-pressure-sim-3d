// The 14 decks A to G as the copy wrote them (nothing laid over them): one lazy loader each, so the app opens without carrying them. Read them through source.ts `loadSource`, which
// lays the 3D overlay on (decks/overlay.ts); a deck read from here is the original deck and nothing else.
import type { CopiedDeck } from './types.ts';

export const AG_IDS = ['albumin', 'ascites', 'budd-chiari', 'carvedilol', 'cause-treated', 'choose-treatment', 'circuit', 'circulation', 'day', 'doppler', 'encephalopathy', 'endoscopy', 'gastric-varices'] as const;
export type AgId = (typeof AG_IDS)[number];

export const AG_LOADERS: Record<AgId, () => Promise<CopiedDeck>> = {
  albumin: async () => (await import('./albumin.ts')).ALBUMIN,
  ascites: async () => (await import('./ascites.ts')).ASCITES,
  'budd-chiari': async () => (await import('./budd-chiari.ts')).BUDD_CHIARI,
  carvedilol: async () => (await import('./carvedilol.ts')).CARVEDILOL,
  'cause-treated': async () => (await import('./cause-treated.ts')).CAUSE_TREATED,
  'choose-treatment': async () => (await import('./choose-treatment.ts')).CHOOSE_TREATMENT,
  circuit: async () => (await import('./circuit.ts')).CIRCUIT,
  circulation: async () => (await import('./circulation.ts')).CIRCULATION,
  day: async () => (await import('./day.ts')).DAY,
  doppler: async () => (await import('./doppler.ts')).DOPPLER,
  encephalopathy: async () => (await import('./encephalopathy.ts')).ENCEPHALOPATHY,
  endoscopy: async () => (await import('./endoscopy.ts')).ENDOSCOPY,
  'gastric-varices': async () => (await import('./gastric-varices.ts')).GASTRIC_VARICES,
};


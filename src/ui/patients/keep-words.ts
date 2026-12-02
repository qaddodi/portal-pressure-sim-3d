// What the note after a patient switch or Restart says (patients/keep.ts). Plain words, whole sentences; the first is the weight, the second is said quieter (Toast.tsx).
export const KEEP_WORDS = {
  undo: 'Undo',
  switched: (to: string) => `Switched to ${to}. Your last patient is kept.`,
  restarted: (to: string) => `Restarted: ${to}. Your changes are kept.`,
  /** Restart with nothing to keep (the old note, unchanged) */
  restartedPlain: (to: string) => `Restarted: ${to}.`,
  /** a reload put the last session back */
  resumed: (to: string) => `Back where you left off: ${to}.`,
  back: (to: string) => `Back to ${to}.`,
} as const;

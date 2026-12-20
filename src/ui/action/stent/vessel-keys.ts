// @ts-nocheck
export const VESSEL_KEYS = [
  { id: 'ppg', k: 'PPG', u: 'mmHg', d: 1, hide: 'pv', v: (m) => m.ppg },
  { id: 'flow', k: '', u: 'L/min', d: 1, hide: 'model', v: (m, st) => st?.flow ?? null },
  { id: 'peak', k: '', u: 'cm/s', d: 0, hide: 'model', v: (m, st) => st?.vPeak ?? null, aria: 'Peak velocity' },
];

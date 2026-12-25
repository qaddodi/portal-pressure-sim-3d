import { PSG } from '../../../engine/hv-flag.ts';

/** The engine frame's metrics the vessel card reads (`ppg`), and a stent's own state (`flow`, `vPeak`). */
export interface VesselMetrics { ppg: number }
export interface VesselStent { flow?: number | null; vPeak?: number | null }
export interface VesselKey { id: string; k: string; u: string; d: number; hide: string; aria?: string; v(m: VesselMetrics, st?: VesselStent | null): number | null }
export const VESSEL_KEYS: VesselKey[] = [
  { id: 'ppg', k: PSG.short, u: 'mmHg', d: 1, hide: 'pv', v: (m: VesselMetrics) => m.ppg },
  { id: 'flow', k: '', u: 'L/min', d: 1, hide: 'model', v: (m: VesselMetrics, st?: VesselStent | null) => st?.flow ?? null },
  { id: 'peak', k: '', u: 'cm/s', d: 0, hide: 'model', v: (m: VesselMetrics, st?: VesselStent | null) => st?.vPeak ?? null, aria: 'Peak velocity' },
];

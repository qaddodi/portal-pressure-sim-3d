// The shapes the Tests panes' small shared modules (ui/tests/kit/) share.

/** A beat strip's own clock: the time beats are laid to, the beat's phase there and the heart rate it keeps. */
export interface BeatWalk { x: number; ph: number; bpm: number }
/** A strip's points, written in place by the next call. */
export interface Strip { x: number[]; v: number[] }
/** The engine's metrics as a vital reads them (mmHg, /min, L/min, g/dL); one it lacks reads undefined and shows as not measured. */
export interface VitalMetrics {
  vitals?: { map: number; sbp: number; dbp: number; hr: number; co: number; ra: number };
  map: number; sbp: number; dbp: number; hr: number; co: number; ra: number;
  blood: { hb: number; hbSettled?: number };
}
export interface VitalDef {
  id: string; k: string; title: string; why: string; hideKey?: string;
  v: (m: VitalMetrics) => number; s?: (m: VitalMetrics) => number; dia?: (m: VitalMetrics) => number;
  to?: (m: VitalMetrics) => number | undefined;
  d: number; u: string; cut: number; low?: boolean; hys: number;
  alt?: { v: (m: VitalMetrics) => number; cut: number; hys: number };
}
/** What a vital shows: NaN when not measured; bad null until a reading is rated; s and d are a blood pressure's systolic and diastolic. */
export interface VitalRead { v: number; bad: boolean | null; s?: number; d?: number }
/** A vital's own state between readings: `v` is its VITALS entry. */
export interface VitalState { v: VitalDef; bad?: boolean | null; badNext?: boolean | null; badSince?: number; read?: VitalRead }

// The shapes the recorded trace (trace-tape.js, hvpg-clock.js) shares.

/** The model's beat and breath for a recorded trace, filled by hvpg-clock.js syncWave. */
export interface SyncWave { on: boolean; t: number; m: number; cyc: number; hr: number; breath: number; f: WaveFrame | null; at: number }
/** The parts of the model's frame the wave reads. */
export interface WaveFrame { t: number; phase: number; running?: boolean; clock?: string; speed: number; resp?: boolean; metrics?: object }
/** What a script gives the tape. */
export interface TapeScript { win: number[]; lv: (t: number, v: Record<string, number>) => number; damp: (t: number) => number }
/** The recorded trace: one sample every dt ms from t0; the arrays are made on the first advance. */
export interface Tape {
  S: TapeScript | null; t0: number; dt: number; n: number; cap: number;
  p: Float32Array | null; ph: Float64Array | null; br: Float64Array | null; keys: string[] | null;
  vs: Float64Array | null; vh: Float32Array | null; V: Record<string, number> | null;
}

// The shared contract of the stay record (the Chart across time scales, docs/approved/chart-timescale.md). Types only: every thread that reads or fakes the record imports them from here.
// One unit on the Chart's x axis: stay days, a float = stay seconds / 86400 (seconds since this patient began: bedside seconds plus 86400 for every disease day).

/** a moment of the stay, in days (a float: one second is 1/86400) */
export type StayDays = number;
/** the pressure lines the record keeps at every scale (the traces of ui/charts/trace-shared.ts, and the HVPG) */
export type TraceKey = 'CONF' | 'whvp' | 'RHV' | 'RA' | 'IVCS' | 'VAR' | 'SV' | 'SMV' | 'hvpg';
/** a stretch at the bedside: from a to b in stay days, on disease day `day` */
export interface Visit { a: StayDays; b: StayDays; day: number }
/** a tier's bins over a window: x = each bin's start (stay days), trough, peak, mean; `n` bins are valid, `bin` is their width in stay days */
export interface Band { x: Float64Array; lo: Float32Array; hi: Float32Array; mean: Float32Array; n: number; bin: number /* stay days */ }
/** a slow measure as a series in stay days (the shape of bigtime's `Series`) */
export interface SlowSeries { x: readonly number[]; y: readonly number[] }

/** What the Chart (and every pane that draws from the stay) reads. The record owns the data; a reader never writes. */
export interface RecordReader {
  /** bumps on every change of what is kept */
  readonly version: number;
  /** the first and last kept moment, or null */
  span(): readonly [StayDays, StayDays] | null;
  /** the live edge (the newest sample, the trace's own head), for "Now" */
  head(): StayDays | null;
  /** every bedside visit, oldest first */
  visits(): readonly Visit[];
  /** key from a to b, from the coarsest tier whose bin <= maxBin (stay days); raw samples come back as a Band with lo=hi=mean */
  band(key: TraceKey, a: StayDays, b: StayDays, maxBin: StayDays): Band;
  /** a slow measure (day-keys.ts keys: ascites, shunt, lsm...) at second resolution where kept, as a Series in stay days */
  slow(key: string, a: StayDays, b: StayDays, maxBin: StayDays): SlowSeries | null;
  /** where the kept future begins (after going back in History), or null */
  futureFrom(): StayDays | null;
  /** the moments the heart phase wrapped (a beat began) from a to b, stay days, oldest first; kept for the raw tier's 150 s */
  beats(a: StayDays, b: StayDays): Float64Array;
  /** the heart rate (beats a minute) of the newest frame, or null */
  hr(): number | null;
}

/** one second, in stay days */
export const SECOND: StayDays = 1 / 86400;

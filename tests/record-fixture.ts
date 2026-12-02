// A synthetic bedside for the record's tests: frames of four 4 ms samples, the signal a pure function of the stay second, so any bin can be rebuilt from the raw numbers.
import { StayRecord, type RecFrame } from '../src/ui/record/record.ts';
import { CHANNELS } from '../src/ui/record/record.ts';

export const DAY = 86400, DT = 0.004, FRAME = 4;

/** the value a channel has at stay second s (a beat plus a slower swell plus a drift, so every tier has a trough, a peak and a mean that differ) */
export const sig = (ch: number, s: number) => 10 + ch * 3 + 4 * Math.sin(s * 2 * Math.PI * 1.2 + ch) + 2 * Math.sin(s * 0.37) + (s % 97) * 0.01;

export interface Run { t0?: number; gen?: number; day?: number; jump?: boolean; extras?: boolean }
/** feed `secs` seconds of bedside time starting at stay second `from` into the record, a frame of FRAME samples at a time; returns the raw doubles of channel `keep` for checking */
export function feedRun(rec: StayRecord, from: number, secs: number, run: Run = {}, keep?: { ch: string; xs: number[]; vs: number[] }) {
  const n = Math.round(secs / DT), gen = run.gen ?? 1, day = run.day ?? Math.floor(from / DAY);
  // (model time: stay second `from` is model time t0; by default the model's clock and the stay clock tick together, so a run that goes on from another's end is the same stretch)
  const t0 = run.t0 ?? 1000 + from;
  let first = true;
  const cols: Record<string, number[]> = { t: new Array(FRAME) };
  for (const c of CHANNELS) cols[c] = new Array(FRAME);
  for (let i = 0; i < n; i += FRAME) {
    const m = Math.min(FRAME, n - i);
    for (let q = 0; q < m; q++) {
      const s = from + (i + q) * DT;
      cols.t![q] = t0 + (i + q) * DT;
      // (the heart phase is a ramp, 1.2 beats a second; every other channel is the signal)
      CHANNELS.forEach((c, ci) => { cols[c]![q] = ci === 0 ? (s * 1.2) % 1 : sig(ci, s); });
      if (keep) { keep.xs.push(s); keep.vs.push(cols[keep.ch]![q]!); }
    }
    for (const k of Object.keys(cols)) cols[k]!.length = m;
    const f: RecFrame = { clockS: from + (i + m - 1) * DT, t: t0 + (i + m - 1) * DT, day, gen, clock: 'hemo', jump: first && !!run.jump };
    first = false;
    rec.adopt(f, cols, run.extras ? { asc: 1 + (i / n), hr: 70, map: 80 + Math.sin(i) } : null);
  }
}


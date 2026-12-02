// The page's one record of the stay, at every scale. The feed (ui/tests/feed.ts) writes every adopted frame into it; the Chart reads it through `RecordReader` (types.ts).
// Tiers: raw 4 ms for 150 s, 0.1 s bins for 30 min of bedside time, 1 s for 6 h, 1 min for the stay. Visits are the bedside stretches the samples came in; between two visits the
// disease clock ran (days passed), so the record has a gap there and the Chart's paced axis a piece boundary.
// Going back in History keeps everything up to the entry's moment as the past; what came after is the future, kept as the minute bins and the visits (the beats of a future that is no longer the
// model's are not kept: the model runs again from the moment it is brought to). Something new done there, or a day passing, drops the future (feed.ts decides, as it does for the days).
import { staySecondsOf } from './stay.ts';
import type { StayFrame } from './stay.ts';
import type { Band, RecordReader, SlowSeries, StayDays, TraceKey, Visit } from './types.ts';


// ── storage: typed rings, one for the raw samples and one for each bin width above them ──
// A bin is the trough, the peak and the mean of what fell in it; a bin closes when the next one begins and is then laid into the tier above (the cascade), so a coarse bin is made from the
// finer ones and equals the one made straight from raw. All times in this part are stay SECONDS (Float64); the reader turns them to stay days. Nothing is allocated per sample: the rings are
// made once, on first use, and never grow. (One file with the record: the boot entry has a file ceiling, tests/boot-entry.test.ts.)
export const CHANNELS = ['ph', 'vel', 'pvVel', 'hvVel', 'whvp', 'hvpg', 'RA', 'IVCS', 'RHV', 'CONF', 'SIN_R', 'VAR', 'AO', 'SV', 'SMV'] as const;
export type Channel = (typeof CHANNELS)[number];
export const NCH = CHANNELS.length;
/** the pressure lines every tier keeps (a TraceKey is also the channel it is made from) */
export const TRACE_KEYS: readonly TraceKey[] = ['CONF', 'whvp', 'RHV', 'RA', 'IVCS', 'VAR', 'SV', 'SMV', 'hvpg'];
export const NK = TRACE_KEYS.length;
/** the raw ring's column of each trace key, and the key's number */
export const KEY_COL: Int32Array = Int32Array.from(TRACE_KEYS, (k) => CHANNELS.indexOf(k as Channel));
export const KEY_NO: Readonly<Record<string, number>> = Object.fromEntries(TRACE_KEYS.map((k, i) => [k, i]));
/** the slow measures kept at second resolution: every key of bigtime/day-keys.ts `dayExtras` (tests/record-tiers.test.ts keeps the two lists equal) */
export const SLOW_KEYS: readonly string[] = ['asc', 'shunt', 'co', 'ppg', 'lsm', 'ssm', 'spl', 'plt', 'pflow', 'perf', 'map', 'app', 'hr', 'vx', 'he', 'habr', 'eus', 'var', 'smv'];
export const NS = SLOW_KEYS.length;
export const SLOW_NO: Readonly<Record<string, number>> = Object.fromEntries(SLOW_KEYS.map((k, i) => [k, i]));

/** seconds of raw samples kept, and the engine's own step */
export const RAW_KEEP_S = 150;
export const RAW_DT = 0.004;
/** the bins above raw (seconds) and what each keeps: 0.1 s for 30 min of bedside time, 1 s for 6 h, 1 min for the stay (24 h of bedside time here) */
export const T0_BIN = 0.1, T1_BIN = 1, T2_BIN = 60;
export const RAW_CAP = Math.round(RAW_KEEP_S / RAW_DT);
export const T0_CAP = 18000, T1_CAP = 21600, T2_CAP = 1440;

const u16 = (n: number) => (n > 65535 ? 65535 : n);

/** The raw samples: one ring of (stay seconds, 15 channels). Columns are Float32, the time Float64. */
export class RawRing {
  readonly cap: number;
  x!: Float64Array;
  v!: Float32Array;       // channel-major: v[c * cap + slot]
  start = 0; len = 0;
  constructor(cap = RAW_CAP) { this.cap = cap; }
  get bytes() {
    const f = this.future, fb = f ? f.ix.byteLength + f.n.byteLength + f.lo.byteLength * 3 + f.slow.byteLength : 0;
    return this.raw.bytes + this.t0.bytes + this.t1.bytes + this.t2.bytes + fb;
  }
  /** bytes the record can hold at most (every ring full, no future) */
  static get maxBytes() {
    const tier = (cap: number, ns: number) => cap * (4 + 2 + 12 * NK + 4 * ns);
    return RAW_CAP * (8 + 4 * NCH) + tier(T0_CAP, 0) + tier(T1_CAP, NS) + tier(T2_CAP, NS);
  }
}

/** The page's one record. */
export const chartRecord = new StayRecord();

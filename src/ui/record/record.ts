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
  get bytes() { return this.x ? this.x.byteLength + this.v.byteLength : 0; }
  private ensure() { if (!this.x) { this.x = new Float64Array(this.cap); this.v = new Float32Array(this.cap * NCH); } }
  slot(i: number) { return (this.start + i) % this.cap; }
  at(i: number) { return this.x[this.slot(i)]!; }
  /** the logical index of the first sample at or after `sec` (len when none) */
  lower(sec: number): number {
    let lo = 0, hi = this.len;
    while (lo < hi) { const m = (lo + hi) >> 1; if (this.x[this.slot(m)]! < sec) lo = m + 1; else hi = m; }
    return lo;
  }
  clear() { this.start = 0; this.len = 0; }
  /** begin a sample at stay second `sec`; returns its slot to write the channels to */
  push(sec: number): number {
    this.ensure();
    let s: number;
    if (this.len < this.cap) { s = (this.start + this.len) % this.cap; this.len++; } else { s = this.start; this.start = (this.start + 1) % this.cap; }
    this.x[s] = sec;
    return s;
  }
  /** keep the samples at or before `sec` */
  truncateAfter(sec: number) {
    let lo = 0, hi = this.len;
    while (lo < hi) { const m = (lo + hi) >> 1; if (this.x[this.slot(m)]! <= sec) lo = m + 1; else hi = m; }
    this.len = lo;
  }
}

/** One width of bins, closed ones in a ring and the one that is filling. */
export class Tier {
  readonly w: number;
  readonly cap: number;
  readonly ns: number;
  next: Tier | null = null;
  ix!: Int32Array;                            // bin index: its start is ix * w
  n!: Uint16Array;                            // samples laid in
  lo!: Float32Array; hi!: Float32Array; mean!: Float32Array;   // key-major, cap per key
  slow!: Float32Array | null;                 // slow key-major, cap per key (tiers that keep slow measures)
  start = 0; len = 0;
  // the filling bin, in Float64
  oIdx = NaN; oN = 0;
  readonly oLo = new Float64Array(NK); readonly oHi = new Float64Array(NK); readonly oSum = new Float64Array(NK); readonly oCnt = new Float64Array(NK);
  readonly sSum: Float64Array; readonly sCnt: Float64Array;
  constructor(w: number, cap: number, ns: number) {
    this.w = w; this.cap = cap; this.ns = ns;
    this.sSum = new Float64Array(ns); this.sCnt = new Float64Array(ns);
  }
  get bytes() { return this.ix ? this.ix.byteLength + this.n.byteLength + this.lo.byteLength * 3 + (this.slow ? this.slow.byteLength : 0) : 0; }
  ensure() {
    if (this.ix) return;
    this.ix = new Int32Array(this.cap); this.n = new Uint16Array(this.cap);
    this.lo = new Float32Array(this.cap * NK); this.hi = new Float32Array(this.cap * NK); this.mean = new Float32Array(this.cap * NK);
    this.slow = this.ns ? new Float32Array(this.cap * this.ns) : null;
  }
  slot(i: number) { return (this.start + i) % this.cap; }
  clear() { this.start = 0; this.len = 0; this.resetOpen(); }
  resetOpen() { this.oIdx = NaN; this.oN = 0; this.oCnt.fill(0); this.sCnt.fill(0); }
  /** the bin index holding stay second `sec` */
  idxOf(sec: number) { return Math.floor(sec / this.w); }
  /** the logical index of the first closed bin whose index is at or above `ix` (len when none) */
  lower(ix: number): number {
    let lo = 0, hi = this.len;
    while (lo < hi) { const m = (lo + hi) >> 1; if (this.ix[this.slot(m)]! < ix) lo = m + 1; else hi = m; }
    return lo;
  }
  private begin(idx: number) {
    if (idx === this.oIdx) return;
    if (this.oIdx === this.oIdx) this.closeOpen();
    this.oIdx = idx; this.oN = 0;
    this.oLo.fill(Infinity); this.oHi.fill(-Infinity); this.oSum.fill(0); this.oCnt.fill(0); this.sSum.fill(0); this.sCnt.fill(0);
  }
  /** a raw sample's nine trace values (the lowest tier fills from these) */
  addSample(sec: number, v: Float64Array) {
    this.begin(this.idxOf(sec));
    this.oN++;
    for (let k = 0; k < NK; k++) {
      const x = v[k]!;
      if (x !== x) continue;
      if (x < this.oLo[k]!) this.oLo[k] = x;
      if (x > this.oHi[k]!) this.oHi[k] = x;
      this.oSum[k]! += x; this.oCnt[k]!++;
    }
  }
  /** a frame's slow measures, laid into the bin that is filling (none filling yet: dropped, it is under a tenth of a second) */
  addSlow(vals: Record<string, number>) {
    if (!this.ns || this.oIdx !== this.oIdx) return;
    for (let k = 0; k < this.ns; k++) { const x = vals[SLOW_KEYS[k]!]; if (x != null && x === x) { this.sSum[k]! += x; this.sCnt[k]!++; } }
  }
  /** a finer tier's closed bin (its slot) into the bin that holds its middle */
  absorb(src: Tier, sl: number) {
    const mid = (src.ix[sl]! + 0.5) * src.w;
    this.begin(this.idxOf(mid));
    const n = src.n[sl]!;
    this.oN += n;
    const sc = src.cap;
    for (let k = 0; k < NK; k++) {
      const m = src.mean[k * sc + sl]!;
      if (m !== m) continue;
      const lo = src.lo[k * sc + sl]!, hi = src.hi[k * sc + sl]!;
      if (lo < this.oLo[k]!) this.oLo[k] = lo;
      if (hi > this.oHi[k]!) this.oHi[k] = hi;
      this.oSum[k]! += m * n; this.oCnt[k]! += n;
    }
    if (src.slow && this.ns) {
      for (let k = 0; k < this.ns; k++) {
        const m = src.slow[k * sc + sl]!;
        if (m !== m) continue;
        this.sSum[k]! += m * n; this.sCnt[k]! += n;
      }
    }
  }
  /** a new slot at the newest end of the ring (the oldest bin is overwritten when it is full) */
  pushSlot(): number {
    this.ensure();
    let s: number;
    if (this.len < this.cap) { s = (this.start + this.len) % this.cap; this.len++; } else { s = this.start; this.start = (this.start + 1) % this.cap; }
    return s;
  }
  /** drop every bin that holds `sec` or comes after it (the closed ones and the filling one) */
  dropFrom(sec: number) {
    const ix = this.idxOf(sec);
    this.len = this.len ? this.lower(ix) : 0;
    if (this.oIdx === this.oIdx && this.oIdx >= ix) this.resetOpen();
  }
  /** the filling bin becomes a closed one (and goes up to the next tier); nothing filling, nothing done */
  closeOpen() {
    if (this.oIdx !== this.oIdx) return;
    const s = this.pushSlot();
    const c = this.cap;
    this.ix[s] = this.oIdx; this.n[s] = u16(this.oN);
    for (let k = 0; k < NK; k++) {
      const cnt = this.oCnt[k]!;
      this.lo[k * c + s] = cnt ? this.oLo[k]! : NaN; this.hi[k * c + s] = cnt ? this.oHi[k]! : NaN; this.mean[k * c + s] = cnt ? this.oSum[k]! / cnt : NaN;
    }
    if (this.slow) for (let k = 0; k < this.ns; k++) this.slow[k * c + s] = this.sCnt[k]! ? this.sSum[k]! / this.sCnt[k]! : NaN;
    this.oIdx = NaN; this.oN = 0;
    this.next?.absorb(this, s);
  }
  /** drop every bin that starts after `sec` (the closed ones and the filling one); the bin that holds `sec` stays */
  truncateAfter(sec: number) {
    const ix = this.idxOf(sec);
    this.len = this.len ? this.lower(ix + 1) : 0;
    if (this.oIdx === this.oIdx && this.oIdx > ix) this.resetOpen();
  }
}

// ── the record ──
const DAY = 86400;
/** a sample this far past the last one (stay seconds) is a clock that was set, not the next frame: a new visit */
export const GAP_S = 0.5;

type Packed = Record<string, ArrayLike<number>>;
/** what a frame says besides its samples */
export interface RecFrame extends StayFrame { jump?: boolean; clock?: string; morphing?: boolean }

const EMPTY: Band = { x: new Float64Array(0), lo: new Float32Array(0), hi: new Float32Array(0), mean: new Float32Array(0), n: 0, bin: 0 };

// (the scratch a read gathers into: grown by doubling, copied out at the exact size)
let SX = new Float64Array(256), SL = new Float64Array(256), SH = new Float64Array(256), SM = new Float64Array(256), SN = new Float64Array(256);
function room(n: number) {
  if (n <= SX.length) return;
  let c = SX.length; while (c < n) c *= 2;
  const g = (a: Float64Array) => { const b = new Float64Array(c); b.set(a); return b; };
  SX = g(SX); SL = g(SL); SH = g(SH); SM = g(SM); SN = g(SN);
}

interface FutureStore { ix: Int32Array; n: Uint16Array; lo: Float32Array; hi: Float32Array; mean: Float32Array; slow: Float32Array; count: number; from: number; head: number; visits: Visit[] }

/** the beats kept (the raw ring's 150 s at the fastest heart: 250 a minute is 625) */
const BEAT_CAP = 1024;

export class StayRecord implements RecordReader {
  version = 0;
  readonly raw = new RawRing();
  readonly t0 = new Tier(T0_BIN, T0_CAP, 0);
  readonly t1 = new Tier(T1_BIN, T1_CAP, NS);
  readonly t2 = new Tier(T2_BIN, T2_CAP, NS);
  private readonly vis: Visit[] = [];
  private open = false;
  private curDay = NaN;
  /** stay seconds minus model seconds, for the visit that is running (a sample's stay second is this plus its model time) */
  private base = 0;
  private lastX = -Infinity;
  private gen = NaN;
  /** the moments the heart phase wrapped (stay seconds), a ring; and the phase of the sample before, and the newest frame's heart rate */
  private readonly bx = new Float64Array(BEAT_CAP);
  private bStart = 0; private bLen = 0; private prevPh = NaN; private lastHr = NaN;
  private future: FutureStore | null = null;
  private readonly v9 = new Float64Array(NK);
  private readonly cols: (ArrayLike<number> | undefined)[] = new Array(NCH).fill(undefined);
  constructor() { this.t0.next = this.t1; this.t1.next = this.t2; }

  // ── writing ──

  /** Take in one frame: its new samples (model time `s.t`, a column for each channel) and its slow measures (`extras`, bigtime/day-keys.ts dayExtras). */
  adopt(f: RecFrame, s: Packed | null | undefined, extras?: Record<string, number> | null) {
    // (read first on every frame, so the fallback clock sees each one in order)
    const stay = staySecondsOf(f);
    if (f.gen != null && f.gen !== this.gen) { if (this.gen === this.gen) this.clearAll(); this.gen = f.gen; }
    if (f.jump) this.endVisit();
    if (f.clock === 'disease' || f.morphing) { this.endVisit(); return; }
    const ft = typeof f.t === 'number' && Number.isFinite(f.t) ? f.t : NaN;
    if (this.open) {
      if (f.day != null && f.day !== this.curDay) this.endVisit();
      else if (ft === ft && Math.abs(stay - ft - this.base) > GAP_S) this.endVisit();
    }
    const tm = s?.t;
    const m = tm ? tm.length : 0;
    let laid = false;
    if (m) {
      for (let c = 0; c < NCH; c++) this.cols[c] = s![CHANNELS[c]!];
      for (let i = 0; i < m; i++) {
        const mt = tm![i]!;
        if (!this.open) {
          const b = ft === ft ? stay - ft : stay - tm![m - 1]!;
          const x0 = b + mt;
          // (time went back with no restart: what is kept after it is the old course's)
          if (x0 <= this.lastX) this.truncateAfter(x0 - 1e-9);
          this.startVisit(x0, f.day ?? 0, b);
        }
        const x = this.base + mt;
        if (x <= this.lastX + 1e-9) continue;
        if (x > this.lastX + GAP_S && this.lastX > -Infinity) {
          this.endVisit();
          const b = ft === ft ? stay - ft : stay - tm![m - 1]!;
          this.startVisit(b + mt, f.day ?? 0, b);
          this.lay(this.base + mt, this.cols, i);
        } else this.lay(x, this.cols, i);
        laid = true;
      }
    }
    if (extras && this.open) this.t1.addSlow(extras);
    const hr = extras?.hr;
    if (hr != null && hr === hr) this.lastHr = hr;
    if (laid) { this.vis[this.vis.length - 1]!.b = this.lastX / DAY; this.version++; }
  }

  private startVisit(x: number, day: number, base: number) {
    this.open = true; this.curDay = day; this.base = base; this.prevPh = NaN;
    this.vis.push({ a: x / DAY, b: x / DAY, day });
    if (this.vis.length > 4096) this.vis.splice(0, this.vis.length - 4096);
    this.lastX = Math.max(this.lastX, x - 1e-6);
  }
  private pushBeat(x: number) {
    let s: number;
    if (this.bLen < BEAT_CAP) { s = (this.bStart + this.bLen) % BEAT_CAP; this.bLen++; } else { s = this.bStart; this.bStart = (this.bStart + 1) % BEAT_CAP; }
    this.bx[s] = x;
  }
  /** the bedside stretch is over (the disease clock ran, the model jumped): what is filling is sealed into the tiers above */
  endVisit() {
    if (!this.open) return;
    this.open = false; this.prevPh = NaN;
    this.flush();
  }
  /** close every filling bin, finest first, so each lands in the next tier up */
  flush() { this.t0.closeOpen(); this.t1.closeOpen(); this.t2.closeOpen(); }

  /** one sample of the columns (index i) at stay second x */
  private lay(x: number, cols: (ArrayLike<number> | undefined)[], i: number) {
    const raw = this.raw, slot = raw.push(x), cap = raw.cap, v = raw.v;
    for (let c = 0; c < NCH; c++) { const a = cols[c]; v[c * cap + slot] = a ? (a[i] ?? NaN) : NaN; }
    for (let k = 0; k < NK; k++) { const a = cols[KEY_COL[k]!]; this.v9[k] = a ? (a[i] ?? NaN) : NaN; }
    this.t0.addSample(x, this.v9);
    // (the heart phase runs 0 to 1 and wraps to the start of the next beat)
    const ph = cols[0] ? cols[0][i]! : NaN;
    if (ph === ph) {
      if (this.prevPh === this.prevPh && ph < this.prevPh - 0.5) this.pushBeat(x);
      this.prevPh = ph;
    }
    this.lastX = x;
  }

  // ── a new patient, going back, the future ──

  /** Start over (a new patient). */
  clearAll() {
    this.raw.clear(); this.t0.clear(); this.t1.clear(); this.t2.clear();
    this.vis.length = 0; this.open = false; this.lastX = -Infinity; this.future = null; this.bLen = 0; this.prevPh = NaN; this.lastHr = NaN; this.version++;
  }
  /** The model was given another state (a patient, a restore): with no moment, the record starts over; with one (History went back to it, in stay days) everything up to it stays. */
  restart(keepAt: StayDays | null, gen?: number) {
    if (gen != null) this.gen = gen;
    if (keepAt == null) { this.clearAll(); return; }
    this.endVisit();
    this.split(keepAt * DAY);
    this.version++;
  }
  private truncateAfter(sec: number) {
    this.endVisit();
    while (this.bLen && this.bx[(this.bStart + this.bLen - 1) % BEAT_CAP]! > sec) this.bLen--;
    this.raw.truncateAfter(sec); this.t0.truncateAfter(sec); this.t1.truncateAfter(sec); this.t2.truncateAfter(sec);
    while (this.vis.length && this.vis[this.vis.length - 1]!.a * DAY > sec) this.vis.pop();
    const lv = this.vis[this.vis.length - 1];
    if (lv && lv.b * DAY > sec) lv.b = sec / DAY;
    this.lastX = lv ? lv.b * DAY : -Infinity;
  }
  private split(atS: number) {
    this.flush();
    if (this.future) this.mergeFuture();
    const t2 = this.t2;
    const ix = t2.idxOf(atS), i = t2.len ? t2.lower(ix + 1) : 0, count = t2.len - i;
    // (visits after the moment, and the part of the one that runs across it)
    const fv: Visit[] = [];
    for (let j = 0; j < this.vis.length; j++) {
      const v = this.vis[j]!;
      if (v.a * DAY > atS) fv.push({ ...v });
      else if (v.b * DAY > atS) fv.push({ a: atS / DAY, b: v.b, day: v.day });
    }
    if (count > 0 || fv.length) {
      const f: FutureStore = {
        ix: new Int32Array(count), n: new Uint16Array(count), lo: new Float32Array(count * NK), hi: new Float32Array(count * NK), mean: new Float32Array(count * NK),
        slow: new Float32Array(count * NS), count, from: Infinity, head: 0, visits: fv,
      };
      const c = t2.cap;
      for (let q = 0; q < count; q++) {
        const sl = t2.slot(i + q);
        f.ix[q] = t2.ix[sl]!; f.n[q] = t2.n[sl]!;
        for (let k = 0; k < NK; k++) { f.lo[k * count + q] = t2.lo[k * c + sl]!; f.hi[k * count + q] = t2.hi[k * c + sl]!; f.mean[k * count + q] = t2.mean[k * c + sl]!; }
        for (let k = 0; k < NS; k++) f.slow[k * count + q] = t2.slow![k * c + sl]!;
      }
      f.from = Math.min(count ? f.ix[0]! * T2_BIN : Infinity, fv.length ? fv[0]!.a * DAY : Infinity);
      this.future = f;
    }
    this.truncateAfter(atS);
  }
  /** Redo: the future comes back after the past (what was recorded since the go-back, past the future's start, is superseded by it). */
  private mergeFuture() {
    const f = this.future!;
    this.future = null;
    this.truncateAfter(f.from - 1e-6);
    const t2 = this.t2;
    if (f.count) {
      t2.ensure();
      const c = t2.cap;
      for (let q = f.head; q < f.count; q++) {
        const sl = t2.pushSlot();
        t2.ix[sl] = f.ix[q]!; t2.n[sl] = f.n[q]!;
        for (let k = 0; k < NK; k++) { t2.lo[k * c + sl] = f.lo[k * f.count + q]!; t2.hi[k * c + sl] = f.hi[k * f.count + q]!; t2.mean[k * c + sl] = f.mean[k * f.count + q]!; }
        for (let k = 0; k < NS; k++) t2.slow![k * c + sl] = f.slow[k * f.count + q]!;
      }
    }
    for (const v of f.visits) {
      // (the visit that ran across the moment comes back whole)
      const last = this.vis[this.vis.length - 1];
      if (last && last.day === v.day && (v.a - last.b) * DAY < 1e-3) last.b = v.b; else this.vis.push(v);
    }
    const lv = this.vis[this.vis.length - 1];
    this.lastX = lv ? lv.b * DAY : -Infinity;
  }
  /** Something new was done at the moment History went back to: the course after it is not this patient's any more. */
  dropFuture() { if (this.future) { this.future = null; this.version++; } }
  /** The model has reached this stay moment while a case plays: the part of the future before it is the model's own now. */
  consumeFuture(upto: StayDays) {
    const f = this.future;
    if (!f) return;
    const u = upto * DAY;
    while (f.head < f.count && f.ix[f.head]! * T2_BIN <= u) f.head++;
    while (f.visits.length && f.visits[0]!.b * DAY <= u) f.visits.shift();
    if (f.head >= f.count && !f.visits.length) { this.future = null; this.version++; return; }
    f.from = Math.min(f.head < f.count ? f.ix[f.head]! * T2_BIN : Infinity, f.visits.length ? f.visits[0]!.a * DAY : Infinity);
  }

  /**
   * The samples before the visit that is running (the engine's history, up to 14 s; model time, as the live ones): laid in ahead of it.
   * False when they cannot be (no visit, or it has outgrown the raw ring).
   */
  prepend(s: Packed): boolean {
    const tm = s.t;
    if (!this.open || !tm || !tm.length || !this.vis.length) return false;
    const v = this.vis[this.vis.length - 1]!, first = v.a * DAY, raw = this.raw;
    if (!raw.len || raw.at(0) > first + 1e-9) return false;
    const hist: number[] = [];
    for (let i = 0; i < tm.length; i++) if (this.base + tm[i]! < first - 1e-9) hist.push(i);
    if (!hist.length) return false;
    // the visit's own samples, copied out of the raw ring
    const i0 = raw.lower(first - 1e-9), m = raw.len - i0, cap = raw.cap;
    const tx = new Float64Array(m), tc: Float32Array[] = [];
    for (let c = 0; c < NCH; c++) tc.push(new Float32Array(m));
    for (let q = 0; q < m; q++) { const sl = raw.slot(i0 + q); tx[q] = raw.x[sl]!; for (let c = 0; c < NCH; c++) tc[c]![q] = raw.v[c * cap + sl]!; }
    // cut the visit out of every tier, and lay it in again behind the history
    const day = v.day, base = this.base;
    this.open = false;
    raw.truncateAfter(first - 1e-9);
    while (this.bLen && this.bx[(this.bStart + this.bLen - 1) % BEAT_CAP]! >= first - 1e-9) this.bLen--;
    this.t0.dropFrom(first); this.t1.dropFrom(first); this.t2.dropFrom(first);
    this.vis.pop();
    const lv = this.vis[this.vis.length - 1];
    this.lastX = lv ? lv.b * DAY : -Infinity;
    const hcols: (ArrayLike<number> | undefined)[] = CHANNELS.map((ch) => s[ch]);
    this.startVisit(base + tm[hist[0]!]!, day, base);
    for (const i of hist) this.lay(base + tm[i]!, hcols, i);
    for (let q = 0; q < m; q++) { if (tx[q]! <= this.lastX) continue; this.lay(tx[q]!, tc, q); }
    this.vis[this.vis.length - 1]!.b = this.lastX / DAY;
    this.version++;
    return true;
  }

  // ── reading ──

  span(): readonly [StayDays, StayDays] | null {
    if (this.lastX === -Infinity) return null;
    return [this.firstSec() / DAY, this.lastX / DAY];
  }
  private firstSec(): number {
    let f = Infinity;
    if (this.raw.len) f = Math.min(f, this.raw.at(0));
    for (const t of [this.t0, this.t1, this.t2]) { const s = this.tierFirst(t); if (s < f) f = s; }
    // (a bin starts on its grid, a little before the first sample it holds: the first visit says where the record really begins, unless the rings have let that go)
    const v = this.vis[0];
    return v ? Math.max(f, v.a * DAY) : f;
  }
  private tierFirst(t: Tier): number {
    if (t.len) return t.ix[t.slot(0)]! * t.w;
    return t.oIdx === t.oIdx ? t.oIdx * t.w : Infinity;
  }
  head(): StayDays | null { return this.lastX === -Infinity ? null : this.lastX / DAY; }
  visits(): readonly Visit[] { return this.vis; }
  futureFrom(): StayDays | null { return this.future ? this.future.from / DAY : null; }
  hr(): number | null { return this.lastHr === this.lastHr ? this.lastHr : null; }
  beats(a: StayDays, b: StayDays): Float64Array {
    const aS = a * DAY, bS = b * DAY, out: number[] = [];
    for (let i = 0; i < this.bLen; i++) { const x = this.bx[(this.bStart + i) % BEAT_CAP]!; if (x >= aS && x <= bS) out.push(x / DAY); }
    return Float64Array.from(out);
  }

  /** the tier to read a window from: the coarsest whose bin fits `maxS`, or a coarser one when the finer have let the window's start go (-1 is the raw ring) */
  private choose(aS: number, maxS: number, lowest: -1 | 1): number {
    const tiers = [this.t0, this.t1, this.t2];
    let k: number = lowest;
    for (let j = Math.max(0, lowest); j < 3; j++) if (tiers[j]!.w <= maxS * (1 + 1e-9)) k = j;
    const first = Math.max(aS, this.firstSec());
    let best = k, bestFirst = Infinity;
    for (let j = k; j < 3; j++) {
      const f = j < 0 ? (this.raw.len ? this.raw.at(0) : Infinity) : this.tierFirst(tiers[j]!);
      const w = j < 0 ? RAW_DT : tiers[j]!.w;
      if (f <= first + w) return j;
      if (f <= bestFirst) { bestFirst = f; best = j; }
    }
    return best;
  }

  band(key: TraceKey, a: StayDays, b: StayDays, maxBin: StayDays): Band {
    const ki = KEY_NO[key];
    if (ki == null || !(b > a)) return EMPTY;
    const aS = a * DAY, bS = b * DAY, maxS = Math.max(1e-9, maxBin * DAY), cap = (bS - aS) / maxS + 2;
    const j = this.choose(aS, maxS, -1);
    const tiers = [this.t0, this.t1, this.t2];
    // how many source bins the window holds, to see whether they fit the cap as they are
    let n0 = 0;
    const raw = this.raw;
    if (j < 0) n0 = raw.len ? raw.lower(bS + 1e-12) - raw.lower(aS) : 0;
    else {
      const t = tiers[j]!;
      n0 = t.len ? t.lower(Math.floor(bS / t.w) + 1) - t.lower(Math.floor(aS / t.w)) : 0;
      if (t.oIdx === t.oIdx && t.oCnt[ki]! > 0 && t.oIdx >= Math.floor(aS / t.w) && t.oIdx <= Math.floor(bS / t.w)) n0++;
    }
    if (!n0) return EMPTY;
    const W = n0 <= cap ? 0 : maxS;
    room(Math.min(n0, W ? Math.ceil((bS - aS) / W) + 3 : n0) + 2);
    let n = 0, cell = NaN, w = 0;
    const put = (start: number, bw: number, cnt: number, lo: number, hi: number, mean: number) => {
      if (!W) { SX[n] = start; SL[n] = lo; SH[n] = hi; SM[n] = mean; n++; w = bw; return; }
      const c = Math.floor((start + bw / 2) / W);
      if (c === cell && n) {
        if (lo === lo) { if (!(SL[n - 1]! === SL[n - 1]!) || lo < SL[n - 1]!) SL[n - 1] = lo; }
        if (hi === hi) { if (!(SH[n - 1]! === SH[n - 1]!) || hi > SH[n - 1]!) SH[n - 1] = hi; }
        if (mean === mean) {
          const wn = SN[n - 1]!, tot = wn + cnt;
          SM[n - 1] = SM[n - 1]! === SM[n - 1]! ? (SM[n - 1]! * wn + mean * cnt) / tot : mean; SN[n - 1] = tot;
        }
        return;
      }
      cell = c; SX[n] = c * W; SL[n] = lo; SH[n] = hi; SM[n] = mean; SN[n] = mean === mean ? cnt : 0; n++; w = W;
    };
    if (j < 0) {
      const i0 = raw.lower(aS), i1 = raw.lower(bS + 1e-12), cp = raw.cap, off = KEY_COL[ki]! * cp;
      for (let i = i0; i < i1; i++) { const sl = raw.slot(i), v = raw.v[off + sl]!; put(raw.x[sl]!, RAW_DT, 1, v, v, v); }
    } else {
      const t = tiers[j]!, c = t.cap, off = ki * c;
      if (t.len) {
        const i0 = t.lower(Math.floor(aS / t.w)), i1 = t.lower(Math.floor(bS / t.w) + 1);
        for (let i = i0; i < i1; i++) { const sl = t.slot(i); put(t.ix[sl]! * t.w, t.w, t.n[sl]!, t.lo[off + sl]!, t.hi[off + sl]!, t.mean[off + sl]!); }
      }
      if (t.oIdx === t.oIdx && t.oCnt[ki]! > 0 && t.oIdx >= Math.floor(aS / t.w) && t.oIdx <= Math.floor(bS / t.w)) {
        put(t.oIdx * t.w, t.w, t.oN, t.oLo[ki]!, t.oHi[ki]!, t.oSum[ki]! / t.oCnt[ki]!);
      }
    }
    // (a bin with no reading, a gap in the line, is left out)
    let kept = 0;
    for (let i = 0; i < n; i++) if (SM[i]! === SM[i]!) { SX[kept] = SX[i]!; SL[kept] = SL[i]!; SH[kept] = SH[i]!; SM[kept] = SM[i]!; kept++; }
    n = kept;
    const out: Band = { x: new Float64Array(n), lo: new Float32Array(n), hi: new Float32Array(n), mean: new Float32Array(n), n, bin: w / DAY };
    for (let i = 0; i < n; i++) { out.x[i] = SX[i]! / DAY; out.lo[i] = SL[i]!; out.hi[i] = SH[i]!; out.mean[i] = SM[i]!; }
    return out;
  }

  slow(key: string, a: StayDays, b: StayDays, maxBin: StayDays): SlowSeries | null {
    const ki = SLOW_NO[key];
    if (ki == null || !(b > a) || this.lastX === -Infinity) return null;
    const aS = a * DAY, bS = b * DAY, maxS = Math.max(1e-9, maxBin * DAY), cap = (bS - aS) / maxS + 2;
    const j = this.choose(aS, maxS, 1);
    const t = j === 2 ? this.t2 : this.t1, c = t.cap, off = ki * c;
    const ia = Math.floor(aS / t.w), ib = Math.floor(bS / t.w);
    const i0 = t.len ? t.lower(ia) : 0, i1 = t.len ? t.lower(ib + 1) : 0;
    const openOk = t.oIdx === t.oIdx && t.oIdx >= ia && t.oIdx <= ib && t.sCnt[ki]! > 0;
    const n0 = i1 - i0 + (openOk ? 1 : 0);
    if (!n0) return null;
    const W = n0 <= cap ? 0 : maxS;
    const xs: number[] = [], ys: number[] = [], wt: number[] = [];
    let cell = NaN;
    const put = (start: number, bw: number, cnt: number, mean: number) => {
      if (mean !== mean) return;
      if (!W) { xs.push(start / DAY); ys.push(mean); return; }
      const q = Math.floor((start + bw / 2) / W);
      if (q === cell && xs.length) {
        const k = xs.length - 1, tot = wt[k]! + cnt;
        ys[k] = (ys[k]! * wt[k]! + mean * cnt) / tot; wt[k] = tot;
        return;
      }
      cell = q; xs.push(q * W / DAY); ys.push(mean); wt.push(cnt);
    };
    for (let i = i0; i < i1; i++) { const sl = t.slot(i); put(t.ix[sl]! * t.w, t.w, t.n[sl]!, t.slow![off + sl]!); }
    if (openOk) put(t.oIdx * t.w, t.w, t.oN, t.sSum[ki]! / t.sCnt[ki]!);
    return xs.length ? { x: xs, y: ys } : null;
  }

  /** bytes the record holds now (the typed rings it has made) */
  get bytes() {
    const f = this.future, fb = f ? f.ix.byteLength + f.n.byteLength + f.lo.byteLength * 3 + f.slow.byteLength : 0;
    return this.raw.bytes + this.t0.bytes + this.t1.bytes + this.t2.bytes + this.bx.byteLength + fb;
  }
  /** bytes the record can hold at most (every ring full, no future) */
  static get maxBytes() {
    const tier = (cap: number, ns: number) => cap * (4 + 2 + 12 * NK + 4 * ns);
    return RAW_CAP * (8 + 4 * NCH) + tier(T0_CAP, 0) + tier(T1_CAP, NS) + tier(T2_CAP, NS) + BEAT_CAP * 8;
  }
}

/** The page's one record. */
export const chartRecord = new StayRecord();

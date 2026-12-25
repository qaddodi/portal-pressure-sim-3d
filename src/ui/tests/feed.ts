// The model's samples, kept for the traces. The engine posts a frame's worth of samples with every frame (model time t, heart phase ph, the probe's velocity, the portal and
// hepatic vein velocities, the wedged pressure and the HVPG, and the pressure at nine nodes); a trace needs the last few minutes of them, so every adopted frame's samples are
// appended here, and a pane that opens on a steady state asks the engine for the past it would have recorded (a `history` request, worker-core.js).
//   t  model seconds           ph  cardiac phase 0..1
//   vel  the Doppler probe's velocity (cm/s)    pvVel, hvVel  the portal and right hepatic vein velocities
//   whvp, hvpg  the true wedged pressure and HVPG (the model's, whatever the catheter has measured)
//   RA IVCS RHV CONF SIN_R VAR AO SV SMV  node pressures (mmHg)
import { onFrame, engine, holdTraces } from '../../engine/index.ts';
import type { EngineFrame } from '../../engine/index.ts';
import { createBeatClock } from './kit/ekg.js';
import { bandsPlaced } from '../action/bands-on.ts';
import { createFreewheel } from './kit/freewheel.js';
import { recordDay } from '../../engine/model/trail-calm.ts';
import { treatmentKey } from '../../engine/hales/portal/change-events.js';
import { TRACES, LAG_S } from '../charts/trace-shared.ts';
import { dayExtras } from '../bigtime/day-keys.ts';
import { eusNotMeasurable, hvpgNotMeasurable, validityReading } from '../../engine/hv-flag.ts';
import { calmedReadings } from '../bigtime/record.ts';
import { chartRecord } from '../record/record.ts';
import { CHANNELS as REC_CHANNELS, RAW_KEEP_S } from '../record/record.ts';

import { clock, type TimerId } from '../../clock/frame.ts';
// (the record's own list: the channels the stay record keeps are the ones the feed does)
export const CHANNELS = REC_CHANNELS;
export type Channel = (typeof CHANNELS)[number];
/** seconds of model time kept (the two-minute range plus slack) */
export const KEEP_S = RAW_KEEP_S;
/** a first sample this far ahead of the last kept one is a clock that was set, not the next frame */
export const JUMP_S = 0.5;
/** the stay moment (stay days) that ends disease day `day`, for an entry History goes back to that has none of its own: the whole day is the past (half a second short of the next) */
export const keepOfDay = (day: number): number => ((day + 1) * 86400 - 0.5) / 86400;
/** The samples as the stay record keeps them: a moment whose HVPG cannot be measured is a gap in the hepatic lines (the traces' own samples are whole). */
const forStay = (s: Packed, metrics: object | undefined): Packed => (hvpgNotMeasurable(metrics) ? { ...s, hvpg: [], whvp: [], RHV: [] } : s);
/** the width of a minutes-range bin, seconds */
export const BIN_S = 0.25;

type Packed = Record<string, ArrayLike<number>>;
/** the columns the trace lines and the HVPG lane read: what the freewheel replays */
export const KEYS = [...TRACES.map((t) => t.id), 'hvpg'] as const;
/** a time-lapse's newest sample's seconds the trace runs behind the model (LAG_S, charts/trace-shared.ts): the freewheel lays samples this far ahead of its head */
const FW_LAG_S = 0.12;
/** the frames' own fields the feed reads (the engine's frame, loosely: the params and the bands change the Days chart's steps) */
export type FeedFrame = Pick<EngineFrame, 'jump'> & {
  samples?: Packed | null; probe?: string; gen?: number; clock?: string; day?: number; t?: number; clockS?: number;
  metrics?: Record<string, unknown>; params?: unknown; bands?: unknown; morphing?: boolean; Pf?: ArrayLike<number>;
};
/** the bands on (the engine's count wears off a little each day): a whole number, or what a frame without one holds */
export const bandsOn = (b: unknown): unknown => (typeof b === 'number' ? bandsPlaced(b) : b);
/** what the paper's clock reads of a frame */
export type HeadFrame = { running?: boolean; clock?: string; morphing?: boolean; speed?: number } | null | undefined;

/** The head of a trace: the newest sample's time less the lag, plus the wall time since the frame came (never past the lag), at the model's speed. */
export function headOf(last: number, wallMs: number, nowMs: number, running: boolean, speed: number): number {
  if (!Number.isFinite(last)) return 0;
  if (!running) return last;
  const rate = speed || 1;
  return last - LAG_S * rate + Math.min(Math.max(0, nowMs - wallMs) / 1000, LAG_S) * rate;
}
/** one point of the Days chart: a day's readings (start: a treatment began a new piece here, so a calmed line steps there) */
export interface DayPoint { day: number; v: Record<string, number>; start?: boolean }

export class SampleFeed {
  t: number[] = [];
  ch: Record<Channel, number[]> = Object.fromEntries(CHANNELS.map((k) => [k, [] as number[]])) as Record<Channel, number[]>;
  /** the probe the `vel` channel follows */
  probe = 'PV_TRUNK';
  /** counts every change of what is kept (a pane redraws when it moves) */
  version = 0;
  /** the quarter-second bins the two-minute range draws: start time, and per channel the trough, the peak and the mean of the bin */
  binT: number[] = [];
  bin: Record<Channel, { lo: number[]; hi: number[]; mean: number[]; sum: number[]; n: number[] }> = Object.fromEntries(CHANNELS.map((k) => [k, { lo: [], hi: [], mean: [], sum: [], n: [] }])) as never;
  /** when the cardiac phase wrapped: each wrap starts a beat on the EKG strip */
  readonly beat = createBeatClock();
  /** the freewheel: while the model's own clock stands still under a running page it lays the last beat over the time that passes */
  readonly wheel = createFreewheel(KEYS);
  /** [the head as last drawn, the wall time it was drawn at]: the freewheel goes on from it */
  readonly head = new Float64Array(2);
  /** the model's time plus `off` is the trace's (the model's clock was set while the trace went on: a state restored, a time-lapse ended) */
  off = 0;
  /** the Days chart's points, one a day, and what changed them */
  days: DayPoint[] = [];
  /** the days after the moment History went back to: still the patient's course (Redo comes back to them), until the patient moves on from that moment or something new is done there */
  future: DayPoint[] = [];
  /** the day History went back to (the future is the days after it) */
  private futureAt: number | null = null;
  daysVer = 0;
  /** a patient that comes with its past: these days are laid in when the frame that replaced the model's state arrives (seedDays) */
  private seed: DayPoint[] | null = null;
  private treatKey: string | null = null;
  private bandsNow: unknown = null;
  private stepNext = false;
  /** the worker's generation the day record belongs to, and the day History is going back to (the next state change keeps the points up to it) */
  private daysGen = -1;
  private keepTo: number | null = null;
  /** the stay moment History went back to (stay days): the record keeps everything up to it, the days up to its day */
  private keepAt: number | null = null;
  private calmKept = new Map<string, { ver: number; x: number[]; mid: number[] }>();
  private waiting = false;
  /** the newest frame adopted: the past is asked on it when something other than a frame asks (an instrument opening, an ask that ended after the record began again) */
  private lastF: FeedFrame | null = null;
  /** the watchdog of the past: a timer that asks again when no frame will (it stands only while an instrument wants a past the record does not hold),
   *  the asks it made for this generation, and the asks under way */
  private watch: TimerId | null = null;
  private watchGen = -1;
  private watchAsks = 0;
  private asking = 0;
  /** what the engine last answered to a past asked for (the capture's log names it when a strip never fills): none asked yet, refused by the feed itself, an empty answer, too short, landed */
  private pastAnswer: 'none' | 'refused' | 'empty' | 'short' | 'landed' | 'stale' = 'none';
  /** this record's generation (a new one each time the record is emptied), and the one that has asked the engine for its past */
  private gen = 0;
  private askedGen = -1;
  /** the whole record shares `off` (set where it began): its past, asked for later, can be shifted by it and joined with no seam */
  private offAll = true;
  /** where the record's current time offset began (an index into `t`): what comes before it was kept under an older time (a state restored, the model's clock set), so a past laid in
   *  front of the record takes that older part's place; the whole record is one offset again then */
  private setAt = 0;
  /** the pasts the instruments on screen want (seconds), by tag, and what each does when the past has landed */
  private wants = new Map<string, { secs: number; landed?: () => void }>();
  /** the record as the freewheel reads it ({ t, ph, ...keys }, each column the kept one) */
  readonly fine: Record<string, number[]> = {};
  constructor() {
    Object.defineProperty(this.fine, 't', { get: () => this.t, enumerable: true });
    for (const k of CHANNELS) Object.defineProperty(this.fine, k, { get: () => this.ch[k], enumerable: true });
  }

  clear() {
    this.beat.reset(); this.wheel.stop(); this.off = 0; this.offAll = true; this.setAt = 0; this.gen++;
    this.t.length = 0; for (const k of CHANNELS) this.ch[k].length = 0;
    this.clearBins(); this.version++;
  }
  private clearBins() { this.binT.length = 0; for (const k of CHANNELS) { const b = this.bin[k]; b.lo.length = b.hi.length = b.mean.length = b.sum.length = b.n.length = 0; } }
  /** Lay samples i0..i1 of the kept arrays into the bins. */
  private binFrom(i0: number) {
    const T = this.binT;
    for (let i = i0; i < this.t.length; i++) {
      const b0 = Math.floor(this.t[i]! / BIN_S) * BIN_S;
      if (!T.length || T[T.length - 1] !== b0) {
        T.push(b0);
        for (const k of CHANNELS) { const b = this.bin[k]; b.lo.push(NaN); b.hi.push(NaN); b.mean.push(NaN); b.sum.push(0); b.n.push(0); }
      }
      const j = T.length - 1;
      for (const k of CHANNELS) {
        const v = this.ch[k][i]!;
        if (v !== v) continue;
        const b = this.bin[k];
        if (!b.n[j]) { b.lo[j] = v; b.hi[j] = v; }
        else { if (v < b.lo[j]!) b.lo[j] = v; if (v > b.hi[j]!) b.hi[j] = v; }
        b.sum[j]! += v; b.n[j]!++; b.mean[j] = b.sum[j]! / b.n[j]!;
      }
    }
  }
  private rebin() { this.clearBins(); this.binFrom(0); }
  get n() { return this.t.length; }
  get last() { return this.t.length ? this.t[this.t.length - 1]! : NaN; }

  /** The days of the patient who is going to be loaded (a model patient's history), laid in when the model's new state arrives; null for a patient who comes with none (a new patient clears any that were waiting). */
  seedDays(days: readonly DayPoint[] | null): Promise<void> {
    this.landed?.();
    this.seed = days ? structuredClone(days) as DayPoint[] : null;
    return days ? new Promise<void>((done) => { this.landed = done; }) : Promise.resolve();
  }
  /** resolves the promise seedDays gave, when the days are in (or when they were let go) */
  private landed: (() => void) | null = null;
  /** A replaced state came in: a history's days that were waiting are its record now. */
  private layInSeed() {
    if (this.seed) { this.days.push(...this.seed); this.seed = null; }
    this.landed?.(); this.landed = null;
  }

  /** Take in one frame: its samples into the record and its day into the Days list. A new patient (a jump) starts the record again; a clock that was set under
   *  a trace that went on (a state restored, a time-lapse ended, the freewheel's sweep) moves the trace's time on to start where it left off. */
  adopt(f: FeedFrame, nowMs = clock.now()) {
    const s = f.samples;
    this.lastF = f;
    if (f.probe && f.probe !== this.probe) { this.probe = f.probe; }
    const was = this.wheel.laid;
    if (f.jump) {
      this.clear();
      // The day record lives as long as the patient does: a jump of the clock (+1 month, run to the next event) is the same patient some days on, so its points stay. It starts over
      // only for a new patient, a reset or a morph (the worker's `gen` counts those), and goes back to the day of the entry History restored (keepDaysTo).
      const g = f.gen ?? 0, keep = this.keepTo, keepAt = this.keepAt; this.keepTo = null; this.keepAt = null;
      if (g !== this.daysGen) {
        this.daysGen = g;
        // (Going back keeps the later days as the future, as History keeps its later entries: Redo comes back to the whole course, not to a gap.)
        if (keep != null) {
          const all = this.days.concat(this.future);
          this.days.length = 0; this.future = [];
          for (const d of all) (d.day <= keep ? this.days : this.future).push(d);
          this.futureAt = this.future.length ? keep : null;
        } else { this.days.length = 0; this.future = []; this.futureAt = null; }
        // (the stay record goes back to the moment as the days do, or starts over with the patient)
        chartRecord.restart(keep != null ? keepAt ?? keepOfDay(keep) : null, g);
        this.treatKey = null; this.bandsNow = null; this.calmKept.clear(); this.daysVer++;
        this.layInSeed();
      }
    }
    if (s && s.t && s.t.length && f.clock !== 'disease') {
      const n = s.t.length, last = this.last, t0 = s.t[0]! + this.off;
      if (!this.t.length && this.head[1]) {
        // (A record that begins after the paper has been drawn (a slide's eased change of patient, a new patient) goes on from the head: the paper only ever moves on, whatever the model's clock now says.)
        this.off = this.head[0]! + Math.min(clock.hitchCap(250) / 1000, Math.max(0, nowMs - this.head[1]!) / 1000) + FW_LAG_S - s.t[n - 1]!;
      } else if (this.t.length && (t0 < last - 1e-9 || t0 > last + JUMP_S)) {
        // (After a freewheel the newest sample is put the lag ahead of the head as it has moved on, so the trace keeps its pace through the landing.)
        this.off = was ? Math.max(last, this.head[0]! + Math.min(clock.hitchCap(250) / 1000, (nowMs - this.head[1]!) / 1000) + FW_LAG_S) - s.t[n - 1]!
          : last + (n > 1 ? s.t[1]! - s.t[0]! : 0.004) - s.t[0]!;
        this.offAll = false; this.setAt = this.t.length;
      }
      this.wheel.land();
      this.push(s, this.off);
    }
    // (asked on EVERY frame, not only one that brings samples: a model at rest, a slide's state put back by the capture, sends a frame that begins the record again and carries no sample, and the past
    //  was then never asked: "0 samples over 0 s, past not asked", the Doppler of Two inflows 9 stood at "Acquiring…" for 12.4 s of the 13 Dec capture of d34fa43a)
    this.wantPast(f);
    if (this.wants.size) this.guard();
    // (the stay record takes every frame, in stay time: its own bedside visits, tiers and slow measures; the day's extras are made once and shared with the Days list)
    const ex = f.clock && f.day != null && f.metrics ? dayExtras(f) : null;
    chartRecord.adopt(f, s && forStay(s, f.metrics), ex);
    if (ex) this.noteDay(f, ex);
  }

  /** The trace's own clock, forward only (never the model's: while a slide eases in, the model's clock runs from the old moment to the slide's, here backwards, and the paper slid with it).
   *  A record that is there and live: a little behind its newest sample, glided by the wall time since the frame came. No record, or the model easing: the head goes on from where it was, at the model's pace.
   *  Never less than the last head given: a late frame that brought fewer samples than the wall time that passed holds the paper still instead of drawing it back. */
  headNow(f: HeadFrame, wallMs: number, nowMs: number): number {
    const running = !!f?.running, rate = f?.speed || 1;
    const drawn = this.head[1] !== 0;
    let h: number;
    if (this.t.length && !f?.morphing) h = headOf(this.last, wallMs, nowMs, running && f?.clock !== 'disease', rate);
    else if (drawn) h = this.head[0]! + (running ? Math.min(clock.hitchCap(250) / 1000, Math.max(0, nowMs - this.head[1]!) / 1000) * rate : 0);   // (a page that was hidden does not run the paper on by the minutes it was away)
    else if (Number.isFinite(this.last)) h = this.last;
    else return 0;   // (nothing drawn, nothing recorded: no paper has been laid, so no head is kept for a record to go on from)
    if (drawn && h < this.head[0]!) h = this.head[0]!;
    this.head[0] = h; this.head[1] = nowMs;
    return h;
  }

  /** An instrument wants this many seconds of past under its trace while it is on screen; the release is what it calls when it goes. `landed` redraws it once the past is in. */
  want(tag: string, secs: number, landed?: () => void): () => void {
    const mine = { secs, landed };
    this.wants.set(tag, mine);
    // (a trace on screen scrolls with the samples, so it asks the engine for a frame at every check while it stays: engine/boot.ts holdTraces; a settled model posts its heartbeat only)
    const unhold = holdTraces(`feed:${tag}`);
    // (an instrument that opens on a model at rest has no frame coming to ask on: asked now, on the frame the record last had)
    if (this.lastF) this.wantPast(this.lastF);
    this.guard();
    // (only its own: a card that leaves after the next one came in, a beat card on a slide that follows a beat card, let go of the tag the new card holds, and the new card's past was never asked,
    //  "0 samples, past not asked" for the 15 s of two pictures of Variceal bleed 2 and 16, 13 Dec run of eaf2ff76)
    return () => { unhold(); if (this.wants.get(tag) === mine) this.wants.delete(tag); };
  }
  private wanted(): number { let m = 0; for (const w of this.wants.values()) if (w.secs > m) m = w.secs; return m; }
  /** A record that has just begun on a landed state (the slide's easing is over) holds none of the past the instruments show: ask the engine for it once. (It answers empty while the model eases,
   *  and a past asked for at mount was refused then; nothing asked again, so the plot stood empty for the seconds it took the live samples to fill it.) */
  private wantPast(f: FeedFrame) {
    const need = this.wanted();
    if (!need || f.clock !== 'hemo' || f.morphing || this.waiting || this.askedGen === this.gen) return;
    if (this.holdsPast(need)) return;
    this.askPast(need);
  }
  private holdsPast(need: number): boolean { return this.t.length > 0 && this.last - this.t[0]! >= need - 1; }
  private askPast(need: number) {
    const generation = this.gen;
    this.askedGen = generation;
    this.asking++;
    void this.backfillRetry(need).then((ok) => {
      this.asking--;
      if (ok && generation === this.gen) for (const w of this.wants.values()) w.landed?.();
      // (the record began again under this ask, and the new one has none: asked for it now, not at the watchdog's next look)
      else if (generation !== this.gen && this.lastF && this.wanted()) this.wantPast(this.lastF);
    });
  }
  /** A backstop for the frames: while an instrument wants a past the record does not hold, the past is asked again every 100 ms of real time when no ask is under way, whatever the last frame
   *  said. The frame's own ask is refused while the model eases (the slide's state put back is such a frame) and a model at rest sends no frame after it, so the Doppler of Two inflows 8
   *  stood at "Acquiring…" for the 3 s of its deadline in the 13 Dec run of 0f1fdb44, "past not asked". The engine answers empty while the model eases, so the asks are safe; five asks
   *  at most for a record, then it is left to the next frame. */
  private guard() {
    if (this.watch !== null || !this.wanted()) return;
    this.watch = clock.afterReal(() => { this.watch = null; this.guardTick(); }, 100, 'feed-past');
  }
  private guardTick() {
    const need = this.wanted(), f = this.lastF;
    if (!need || this.holdsPast(need) || (f && f.clock === 'disease')) return;
    if (this.gen !== this.watchGen) { this.watchGen = this.gen; this.watchAsks = 0; }
    if (!this.waiting && !this.asking && this.watchAsks < 5) { this.watchAsks++; this.askPast(need); }
    if (this.watchAsks < 5 || this.asking) this.guard();
  }

  /** Samples (a frame's, the freewheel's) into the kept arrays, the bins and the beat clock; a sample not after the newest is skipped. */
  private push(s: Packed, o = 0) {
    const i0 = this.t.length;
    let lt = this.t.length ? this.last : -Infinity;
    const keep: number[] = [];
    for (let i = 0; i < s.t!.length; i++) { const t = s.t![i]! + o; if (t <= lt) continue; lt = t; keep.push(i); }
    if (!keep.length) return;
    for (const i of keep) this.t.push(s.t![i]! + o);
    if (s.ph) for (const i of keep) this.beat.push(s.t![i]! + o, s.ph[i]!);
    for (const k of CHANNELS) { const a = s[k]; const dst = this.ch[k]; if (a) for (const i of keep) dst.push(a[i] ?? NaN); else for (let q = 0; q < keep.length; q++) dst.push(NaN); }
    this.binFrom(i0);
    this.trim();
    this.version++;
  }

  /** The samples the freewheel laid over a wait (they follow the record's newest; the live ones that come next land it). */
  layWheel(smp: Packed) { this.push(smp, 0); }

  /** Today's readings into the Days list: a treatment or a procedure is a step, so the list cuts its trend there. */
  private noteDay(f: FeedFrame, extras: Record<string, number>) {
    const m = f.metrics as Record<string, number>;
    if (f.params) { const k = treatmentKey(f.params); if (k !== this.treatKey) { this.stepNext = this.stepNext || this.treatKey != null; this.treatKey = k; } }
    // (How many bands are on, not how much of the last is left: a band wears off by a fiftieth of a day, and each day's new fraction was a step in the list for the weeks after a banding.)
    const bands = bandsOn(f.bands);
    if (bands !== this.bandsNow) { this.stepNext = this.stepNext || this.bandsNow != null; this.bandsNow = bands; }
    const v: Record<string, number> = { hvpg: m.hvpg! };
    for (const t of TRACES) if (t.day) v[t.id] = m[t.day]!;
    Object.assign(v, extras);   // (the timeline chart's own lanes: ascites, the shunt, the cardiac output, the varix: bigtime/day-keys.ts)
    v.eusValid = eusNotMeasurable(f.metrics) ? 0 : 1;   // (a day without an EUS-PPG says why: the engine's verdict, audit H3)
    Object.assign(v, validityReading(f.metrics));   // (and whether the HVPG could be measured: calmedReadings leaves a gap where it could not)
    // (Playing the case: the days run along the course kept as the future, so they are its own points, laid in as the model reaches them, never a second copy that ends the course.)
    if (this.replaying) { this.replayTo(f.day!); chartRecord.consumeFuture(f.day!); this.stepNext = false; return; }
    // (The patient moved past the moment History went back to, or the clock went back: the course after it is not this patient's any more.)
    if (this.future.length && this.futureAt != null && f.day! !== this.futureAt) this.dropFuture();
    const grew = recordDay(this.days, f.day!, v, this.stepNext);
    this.stepNext = false;
    if (grew) { this.daysVer++; if (!this.days.length) this.calmKept.clear(); }
  }
  /** An action that moves a reading at once (a tap, a fluid) is a step, as a treatment is: the day's point before it stays as it was, and the next frame's starts a point of its own, so
   *  the calmed lane drops at the tap instead of smoothing it away (the Over time chart and the timeline's "right after" read the same record). */
  markStep() { this.stepNext = true; }
  /** Playing a case (ui/case/run.ts): while on, the model's days are the course's own, kept as the future; each day the model reaches moves its points into the record. */
  private replaying = false;
  replay(on: boolean) { this.replaying = on; }
  private replayTo(day: number) {
    let n = 0;
    while (n < this.future.length && this.future[n]!.day <= day + 1e-9) n++;
    if (!n) return;
    this.days.push(...this.future.splice(0, n));
    this.futureAt = this.future.length ? day : null;
    this.daysVer++;
  }
  /** History is restoring the entry of this day: the record keeps its points up to it, not the later ones. */
  keepDaysTo(day: number, at?: number) { this.keepTo = day; this.keepAt = at ?? null; }
  /** Something new was done at the moment History went back to (timeline.ts truncateFuture): the days after it go, as the entries after it do. */
  dropFuture() { this.futureAt = null; chartRecord.dropFuture(); if (this.future.length) { this.future = []; this.daysVer++; } }
  /** The Days list's trace, calmed: made once for each change of the days, never for a frame that drew the same ones. */
  calmOf(key: string): { x: number[]; mid: number[] } | null {
    const c = this.calmKept.get(key);
    if (c && c.ver === this.daysVer) return c;
    const d = this.days;
    if (!d.length || !(key in d[d.length - 1]!.v)) { this.calmKept.delete(key); return null; }
    const e = { ...calmedReadings(d, key), ver: this.daysVer };
    this.calmKept.set(key, e);
    return e;
  }

  private trim() {
    const n = this.t.length;
    if (n < 2) return;
    const cut = this.last - KEEP_S;
    if (this.t[0]! >= cut) return;
    let i = 0; while (i < n && this.t[i]! < cut) i++;
    if (i < 512 && n < 60000) return;   // (trimmed in chunks: splicing every frame would copy the whole record)
    this.t.splice(0, i); for (const k of CHANNELS) this.ch[k].splice(0, i);
    this.setAt = Math.max(0, this.setAt - i);
    this.beat.dropBefore(this.t[0]!);
    let b = 0; while (b < this.binT.length && this.binT[b]! < cut - BIN_S) b++;
    if (b) { this.binT.splice(0, b); for (const k of CHANNELS) { const q = this.bin[k]; q.lo.splice(0, b); q.hi.splice(0, b); q.mean.splice(0, b); q.sum.splice(0, b); q.n.splice(0, b); } }
  }

  /** The record before what is kept: the model's own history of the last `secs` seconds (the engine runs a scratch copy; null when it is not a steady state). */
  /** `backfill`, asked again while the engine refuses it. The engine answers empty while a restored state or a morph is still being laid in, and `backfill` itself says no while another
   *  is in flight; the one ask a pane made at that moment was then lost, and a model at rest sends no frame to ask on, so a record that began again on a paused state (a slide's state put
   *  back by the audit's capture, a Doppler that opens on a held patient) stayed empty: "Acquiring…" for good. Asked every `everyMs` of real time, at most `tries` times, and given up
   *  when the record began again (a new patient asks for itself). True when the record holds the past (it already did, or the backfill landed). */
  async backfillRetry(secs: number, tries = 60, everyMs = 50): Promise<boolean> {
    const gen = this.gen;
    for (let i = 0; i < tries && gen === this.gen; i++) {
      if (this.t.length && this.last - this.t[0]! >= secs - 1) return true;
      if (await this.backfill(secs)) return true;
      await new Promise<void>((ok) => { clock.afterReal(ok, everyMs, 'feed-past'); });
    }
    return false;
  }
  /** Why the record holds the past it holds, in a line: its length, whether its time is one offset, whether a past was asked for and what the engine said (the capture's log, settle-why.ts). */
  pastFacts(): string {
    const span = this.t.length ? Math.round((this.last - this.t[0]!) * 10) / 10 : 0;
    const asked = this.waiting ? 'in flight' : this.askedGen === this.gen ? 'asked' : 'not asked';
    return `${this.t.length} samples over ${span} s, time ${this.offAll ? 'one offset' : 'set part way'}${this.wheel.laid ? ', freewheel laid' : ''}, past ${asked}, last answer ${this.pastAnswer}`;
  }
  async backfill(secs: number): Promise<boolean> {
    // (a strip that went on by itself keeps its beats; so does a record whose time was set part way)
    // (A record whose time was set part way (a restored state: the model's clock moved under a record the page kept) takes the engine's past too: what it held before the set belonged to
    //  the older time, the new state's own past replaces it. Refusing it left the Doppler and the beat strip at "Acquiring…" for good on a model at rest, the 13 Dec capture.)
    if (this.waiting || this.wheel.laid) { if (!this.waiting) this.pastAnswer = 'refused'; return false; }
    this.waiting = true;
    const gen = this.gen;
    try {
      const m = await engine().request({ type: 'history', secs }) as unknown as { samples: Packed | null; t?: number };
      const s = m.samples;
      if (!s || !s.t || !s.t.length || gen !== this.gen || this.wheel.laid) { this.pastAnswer = !s || !s.t || !s.t.length ? 'empty' : 'stale'; return false; }
      const o = this.off, from = Math.min(this.setAt, this.t.length), firstLive = from < this.t.length ? this.t[from]! : Infinity;
      const keep: number[] = [];
      for (let i = 0; i < s.t.length; i++) if (s.t[i]! + o < firstLive - 1e-9) keep.push(i);
      if (!keep.length) { this.pastAnswer = 'short'; return false; }
      this.pastAnswer = 'landed';
      const t = keep.map((i) => s.t![i]! + o);
      const chs = Object.fromEntries(CHANNELS.map((k) => [k, keep.map((i) => (s[k] ? s[k]![i]! : NaN))])) as Record<Channel, number[]>;
      this.t = t.concat(this.t.slice(from));
      for (const k of CHANNELS) this.ch[k] = chs[k].concat(this.ch[k].slice(from));
      this.offAll = true; this.setAt = 0;
      this.rebin();
      chartRecord.prepend(forStay(s, this.lastF?.metrics));
      this.beat.reset(); for (let i = 0; i < this.t.length; i++) this.beat.push(this.t[i]!, this.ch.ph[i]!);
      this.version++;
      return true;
    } catch { return false; } finally {
      this.waiting = false;
      // (the record began again while this ask was in flight: the frame that began it found the ask under way and asked nothing, and a model at rest sends no other: asked now for the new record)
      if (gen !== this.gen && this.lastF) this.wantPast(this.lastF);
    }
  }
}

/** The one feed of the page, fed by every adopted frame once the app has started. */
export const feed = new SampleFeed();
let started = false;
export function startFeed(): void {
  if (started) return;
  started = true;
  onFrame((f) => feed.adopt(f as unknown as FeedFrame)); // (lives for the page)
}

/** A record as a trace reads it, over any feed (the page's own, or one filled from a baked recording for the printed notes). */
export const recordOf = (feed: SampleFeed) => ({
  get t() { return feed.t; }, get ch() { return feed.ch; }, get binT() { return feed.binT; }, get bin() { return feed.bin; }, get beats() { return feed.beat.times; },
  get days() { return feed.days; }, get daysVer() { return feed.daysVer; }, keepDaysTo: (day: number, at?: number) => feed.keepDaysTo(day, at), calm: (key: string) => feed.calmOf(key),
  get future() { return feed.future; }, dropFuture: () => feed.dropFuture(), markStep: () => feed.markStep(), replay: (on: boolean) => feed.replay(on),
});
/** The record as a trace reads it (arrays read when asked: a backfill replaces them). */
export const record = recordOf(feed);

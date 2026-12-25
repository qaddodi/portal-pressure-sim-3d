// THE frame loop. Nothing else in the app calls requestAnimationFrame (tests/one-clock.test.ts greps for it).
//
// One frame runs five phases in this fixed order:  engine → tween → camera → render → tags
//   engine  adopt the newest engine frame (vessel data texture, store)
//   tween   advance every eased value (card moves, shot blends, fades)
//   camera  place the camera and the projection shift from the tweened values
//   render  draw the 3D (the R3F bridge calls advance() here)
//   tags    write 3D-anchored label positions (transform and opacity only, straight on the DOM, never through React)
//
// Render on demand: the loop runs only while something needs it. A system asks for frames with
//   const hold = clock.hold('camera-shot');  …  hold.release();       (as long as it moves)
//   clock.invalidate('engine-frame');                                    (exactly one more frame)
//   clock.invalidate('flow-marks', { ambient: true });                    (one more frame of AMBIENT motion: marks going round, nothing the eye is waiting on)
// Ambient frames: when the only askers are ambient invalidations (no hold, no ordinary invalidation), the loop runs at ambientFps instead of the display's rate, so a figure that
// only shows flow marks costs half of the GPU work at 60 Hz and a quarter at 120 Hz. A gesture, a camera move, any eased change (a hold, or an ordinary invalidation) runs at the display's rate.
// and when nothing asks, no frame is drawn and no timer runs ("0 frames drawn when nothing moves").
// What a frame is FOR: every ask names what it moves, `draws: 'figure'` (the default: the scene, the camera, the engine's data, anything that changes
// a pixel of the 3D) or `draws: 'dom'` (a card gliding, a menu, a sheet,
// a chart or instrument painting its own canvas). A frame is a FIGURE frame when any live hold, or any ask made since the last frame, is for the
// figure; the render phase draws the 3D only then (`clock.figureFrame`,
// read by clock/r3f.tsx), and the canvas keeps its last picture otherwise, exactly as it does when nothing asks. An ask made for the figure DURING a
// frame, before its render phase, makes that frame a figure frame too
// (the scene's own update says "I moved" in the camera phase, so its last step is drawn). The default is the figure on purpose: a new asker that
// forgets to say draws a frame it did not need, never a stale picture.
// One stall rule (`FrameInfo.motionDt`): a frame that took longer than MOTION_HITCH_MS counts at most that much of motion, so a stalled frame pauses a glide where it stood and never jumps it.
// Every frame is timed; the slowest ones (with the tags that were asking for frames, and the phase that cost most) feed ?perf.

import { boundBy, type Bound } from './render-stats.ts';
import { createDrift, splitFrames } from './frame-split.ts';
import type { Ledger } from './ledger.ts';

export const PHASES = ['engine', 'tween', 'camera', 'render', 'tags'] as const;
export type Phase = (typeof PHASES)[number];

export interface FrameInfo {
  /** ms on the page's own clock (performance.now at the start of this frame) */
  time: number;
  /** ms since the previous frame that ran; 0 on the first frame after the loop woke */
  dt: number;
  /**
   * The ms of motion this frame counts: `dt` under the ONE stall rule (never more than MOTION_HITCH_MS of page time, 16 on the first frame after
   * the loop woke). A glide that integrates by the frame adds this, never `dt`.
   */
  motionDt: number;
  /** frames run since the page started */
  frame: number;
  /** ms of WORK the previous frame took (its systems and the draw), 0 on the first frame after the loop woke: what a frame cost, not how far apart they came */
  prevMs: number;
  /** whether the frame before this one drew the 3D figure (a frame asked only by a card, a menu or a chart does not): whoever judges what the figure costs reads `prevMs` only when this is true */
  prevFig: boolean;
  /**
   * the longest gap before this frame that the clock itself CHOSE (ambient pacing or the lite frame floor), ms; 0 when the gap was the display's own.
   * A gap this long is a cadence, not slowness: whoever judges frame gaps (the detail governor) must allow for it
   */
  pace: number;
}
export type System = (f: FrameInfo) => void;
export interface Hold { release(): void }
/** What an ask moves: the 3D figure (the default) or only the page around it. */
export type Draws = 'figure' | 'dom';
/**
 * The ONE stall rule, ms of page time at 1x (the audit's speed scales it, hitchCap): a frame that took longer counts as this much motion, so a
 * stall pauses a glide and the glide goes on from where it was.
 */
export const MOTION_HITCH_MS = 50;
// A motion hold that has run this many ms of motion is taken as leaked (a hidden tab or a frozen page does not age it). It keeps
// its frames, so what it moves still arrives, but at the ambient pace. Nothing here runs a fifth as long; steady holds have no limit.
export const HOLD_MAX_MS = 120_000;
/**
 * The order of the draws in the render phase. The charts draw BEFORE the 3D figure: a chart is drawn on the shared chart context and handed to its canvas as a bitmap
 * (ui/charts/gl.ts), and the hand-over waits until the GPU has done everything queued before it. Drawn after the figure, every chart waited for the figure's whole frame on the GPU
 * (iPhone ?perf at e405279b, the endoscope over the body: "painter endo-scope gpu" 15 ms a typical frame and up to 75; the beat card paid it, 21 ms, in the frames it drew first).
 * The painters only ask (charts); every chart asked for is drawn and handed over together right after them (chartsHandOver), once a frame, still before the figure.
 */
export const RENDER_ORDER = { charts: -5, chartsHandOver: -4, figure: 0 } as const;
/** The ask options of a frame that moves only the page around the figure: `clock.hold(tag, DOM)`, `clock.invalidate(tag, DOM)`. */
export const DOM = { draws: 'dom' } as const;

/** The handle of a wait made by `clock.after` / `afterReal` / `every`. Opaque on purpose: it is not a number, so it cannot be handed to the browser's `clearTimeout` (which would cancel nothing, or someone else's timer),
 *  and a number from `window.setTimeout` cannot be handed to `clock.cancel`. A timer is cancelled by the source that made it, and the compiler checks the pairing. */
export class TimerId {
  readonly #n: number;
  constructor(n: number) { this.#n = n; }
  /** the clock's own key (only the clock reads it) */
  get key(): number { return this.#n; }
}

export interface SlowFrame {
  frame: number;
  at: number;
  /** ms from the start of the frame's work to its end (the draw is included; the browser's own present is not) */
  ms: number;
  /** ms between this frame's start and the previous one's (what the eye sees as a hitch) */
  gap: number;
  /** the browser's own clock (performance.now, real ms) at the frame's start, and its gap in real ms: where a main-thread block the page's timer saw (clock/blocks.ts) is matched to the gap */
  real?: { at: number; gap: number };
  phases: Record<Phase, number>;
  tags: string[];
  /** what the frame was waiting on: its scripts, or the GPU / compositor (a long gap after short work); null when neither stood out */
  bound: Bound | null;
  /** the renderer's numbers for the frame (draw calls, triangles, programs, geometries, textures), when a probe is set */
  gl?: unknown;
  /** the costliest systems of the frame by name, ms, most first (a system's own parts, `clock.noteParts`, as "scene: camera"): names what a phase's time went to */
  top?: [string, number][];
}

export interface Env {
  raf(cb: (t: number) => void): number;
  cancel(id: number): void;
  now(): number;
  /** a timer that fires `cb` after `ms` (default: setTimeout, looked up at the call so a test's fake timers answer) */
  timer?(cb: () => void, ms: number): unknown;
  untimer?(id: unknown): void;
  /** a repeating timer in real time (default: setInterval) */
  every?(cb: () => void, ms: number): unknown;
  unevery?(id: unknown): void;
}

/** A timer's scaled wait: 1/n of it, but a short one (a poll, a retry, a debounce) keeps at least 16 ms, or it becomes a hot loop (a 50 ms poll at 20x would run every 2.5 ms and starve the page). */
export const scaledDelay = (ms: number, n: number): number => (ms <= 0 ? ms : Math.max(ms / n, Math.min(ms, 16)));

/** Frames a second for frames asked only by ambient motion (a phone: AMBIENT_FPS_PHONE). */
export const AMBIENT_FPS = 30, AMBIENT_FPS_PHONE = 15;
/**
 * The pace of the Lobule's and the Sinusoid's own traffic when nothing else moves (review 16 Dec, GPU-01): a steady 30 a second on every device,
 * never the display's rate, never the phone's 15 of the flow marks.
 */
export const MICRO_AMBIENT_FPS = 30;
const RING = 240;      // frames of history kept for ?perf
const FLOOR_SLACK_MS = 8;   // (the frame floor lets a frame through this much early: half a 60 Hz vsync)
const SLOW_KEEP = 40;  // slowest frames listed (by the longer of their work and their gap)
/**
 * Frames kept for their own work alone. iPhone ?perf at e2e625d7 had 969 frames waiting 20 ms or more on the GPU, so a frame of 50 to 80 ms
 * of the page's own script (its six long tasks) never made the forty by gap.
 */
export const SLOW_WORK_KEEP = 12;
/** The index in PHASES of the phase that took longest (the first of equals, as the reduce it replaces kept). */
function worstPhase(ph: Record<Phase, number>): number {
  let w = 0;
  for (let i = 1; i < PHASES.length; i++) if (ph[PHASES[i]!] > ph[PHASES[w]!]) w = i;
  return w;
}
const TOP_KEEP = 5;    // systems named per slow frame (a system's own parts are nested names: five reach the leaf, `camera: scene micro lobule 3d update plate`)
const TOP_MIN_MS = 1;  // (a system under this is not named)
/** About how many frames the typical frame's means cover, and the share of each new frame in them. */
export const TYPICAL_FRAMES = 240;
const TYPICAL_K = 1 / TYPICAL_FRAMES;
/** The typical frame's costliest systems and parts, ms a frame, most first (the means are scaled up while fewer frames than they cover have run). Pure. */
export function typicalNow(m: ReadonlyMap<string, number>, frames: number, keep = 10): [string, number][] {
  const norm = 1 - Math.pow(1 - TYPICAL_K, Math.max(1, frames));
  return [...m].map(([k, v]) => [k, v / norm] as [string, number]).filter(([, v]) => v >= 0.1).sort((a, b) => b[1] - a[1]).slice(0, keep);
}
export const SLOW_MS = 20;   // done bar: no frame over 20 ms in a 10 s run of the deck

let faultSink: ((phase: string, err: unknown) => void) | null = null;
/** Who hears a system that throws (the crash net, boot/crash-net.ts): the loop still catches it so one system cannot stop the others. */
export const setClockFaultSink = (fn: ((phase: string, err: unknown) => void) | null): void => { faultSink = fn; };

export function createClock(env: Env) {
  // ONE source of time (R3). `now()` is page time: the real clock times `scale` from the moment the scale was set, so the audit's speed mode
  // (?audit&speed=N) changes one number and every tween, delay and sampler that reads the clock follows. Nothing else reads performance.now().
  let scale = 1, page0 = 0, real0 = 0;
  // (a frozen page: page time stands still at one moment, `freeze`; null otherwise)
  let frozenAt: number | null = null;
  const now = () => (frozenAt !== null ? frozenAt : scale === 1 && page0 === real0 ? env.now() : page0 + (env.now() - real0) * scale);
  const sched = env.timer ?? ((cb, ms) => setTimeout(cb, ms));
  const unsched = env.untimer ?? ((id) => clearTimeout(id as number));
  const repeat = env.every ?? ((cb, ms) => setInterval(cb, ms));
  const unrepeat = env.unevery ?? ((id) => clearInterval(id as number));
  let nextTimer = 1;
  const timers = new Map<number, { tag: string; cancel: () => void }>();
  const wait = (fn: (...a: never[]) => void, ms: number, tag: string): TimerId => {
    const id = nextTimer++;
    const h = sched(() => { timers.delete(id); (fn as () => void)(); }, ms);
    timers.set(id, { tag, cancel: () => unsched(h) });
    return new TimerId(id);
  };   // waits made by after()/every() and not yet fired or cancelled
  // (`key`: the system's line in a slow frame's costs, built once when it is added, never per frame: review P10-14, 3 Dec)
  type Sys = { order: number; fn: System; gated: boolean; name: string; key: string };
  const systems = Object.fromEntries(PHASES.map((p) => [p, [] as Sys[]])) as Record<Phase, Sys[]>;
  // (each phase's systems as a frame runs them: a copy, because a system may add or remove systems while it runs, made again only after the list changed, not every frame)
  const runList: Record<Phase, Sys[] | null> = { engine: null, tween: null, camera: null, render: null, tags: null };
  const listOf = (p: Phase): Sys[] => (runList[p] ??= systems[p].slice());
  // (this frame's cost by system name, and the parts a system reported of itself (noteParts): a slow frame keeps the costliest few, ?perf names them)
  const cost = new Map<string, number>();
  const holds = new Map<symbol, string>();
  const domHolds = new Set<symbol>();     // holds that move only the page around the figure (draws: 'dom'): they ask for frames, not for a redraw of the 3D
  const steady = new Set<symbol>();       // holds that last as long as something RUNS (a live Doppler, a running trace), not a motion the eye follows: they ask for frames, but `moving` does not count them
  const due = new Map<symbol, number>();   // (the motion time, `ran`, at which each motion hold is over its limit)
  const stale = new Set<symbol>();         // holds past their limit: asked for as ambient motion, and not `moving` any more
  let ran = 0, staleFig = 0;               // (ms of motion the frames have counted; the stale holds that are for the figure)
  const asked = new Set<string>();       // one-frame invalidations made since the last frame started
  const askCounts = new Map<string, number>();   // (frames each asker was one of the askers of, since Reset: ?perf names who keeps the figure drawing)
  let nextAsked = new Set<string>();     // invalidations made while a frame runs: they ask for the following frame
  let skipOn = false, drawing = true;
  let ambientMs = 1000 / AMBIENT_FPS;     // (the shortest wait between frames asked for only by ambient motion)
  let askedFull = false, nextFull = false;   // (an ordinary invalidation is in `asked` / `nextAsked`: the frame is not ambient)
  // (an invalidation for the figure is in `asked` / `nextAsked`, an ordinary one (Full) or an ambient one (Amb):
  // an ordinary one draws the 3D, an ambient one draws it on the ambient cadence, even in a loop a page-only hold keeps at the display's rate)
  let askedFigFull = false, nextFigFull = false, askedFigAmb = false, nextFigAmb = false;
  let figDue = 0;   // (the page time the next ambient-only figure frame is due)
  let frameFig = false, inFrame = false, figureDraws = 0, domFrames = 0;   // (this frame draws the 3D; a frame is running; counts for ?perf)
  // (the 3D was asked for by a hold or an ordinary ask that is not the scene carrying its own motion on, invalidate's `self`)
  let frameOther = false, askedOther = false, nextOther = false;
  // (the page time the next ambient frame is due: it moves by whole intervals, so 24 a second on a 60 Hz display is 2 and 3 ticks in turn, not 20)
  let ambientDue = 0;
  // (the shortest wait an ambient ask has named for itself (invalidate's `fps`), in the asks waiting and in the asks made while a frame ran; Infinity when none did)
  let askedMs = Infinity, nextMs = Infinity;
  const drift = createDrift();   // (figure frames' waits through the session, for ?perf)
  let deferred = 0;                          // (animation callbacks that waited for the ambient interval and drew nothing, for ?perf)
  let letGo = false;                         // (one did since the last frame: that gap was the clock's choice, whatever woke the next frame)
  let rafId = 0, running = false, last = 0, frame = 0, lastStart = 0;
  let floorMs = 0, floorAt = 0;   // (the frame floor: the lite figure's pacing, setFrameFloor)
  const behind = new Map<string, number>();   // (sheets that cover the figure, by tag: the slowest figure cadence each allows, ms)
  let behindMs = 0, behindAt = 0;
  let beforeRender = false;
  const ring = new Float32Array(RING);   // frame work times (ms)
  const gaps = new Float32Array(RING);
  const idleKind = new Uint8Array(RING);   // (?perf's split, FrameSplit's bits: 1 ambient only, 2 asked after a let-go tick, 4 cards only, no figure)
  const realAt = new Float64Array(RING), realMs = new Float32Array(RING), worstPh = new Uint8Array(RING);   // (when each recent frame really ran, for naming what a long task was: frameAround)
  let ringAt = 0, drawn = 0, wokeAt = 0;
  let framePaced = false;   // (the figure's frame being drawn waited for the clock's own pace: asked by ambient motion alone)
  let lastMs = 0, lastAmbient = false, lastFig = false;   // (the previous frame's work time, and whether it was an ambient-only frame: the next gap is then the clock's own choice)
  const slow: SlowFrame[] = [];
  let probe: (() => unknown) | null = null;   // (?perf and ?audit hand in a reader of the renderer's numbers: read only for a slow frame)
  let ledger: Ledger | null = null;   // (?perf's budget ledger, clock/ledger.ts: every frame held to the frame budget, not only the slowest kept)
  let boundCpu = 0, boundGpu = 0;           // (frames that waited on the scripts / on the GPU or compositor, since the last reset)
  // (where an ordinary frame's work goes, by system and part: each one's mean over about the last TYPICAL_FRAMES frames. ?perf listed only the slow frames, so a median of 12 ms on an
  //  iPhone, 5 Dec at 00e43f8b, could not be told apart; a few dozen keys, decayed once a frame)
  const typical = new Map<string, number>();
  const listeners = new Set<(awake: boolean) => void>();
  const calmListeners = new Set<() => void>();   // (told when the last hold lets go: the background-work slot, clock/idle.ts, waits on it)

  // (a stalled-frame cap in page ms: `realMs` at 1x times the speed, so the audit's 20x does not make every glide take twenty times the frames)
  const hitchCap = (realMs: number) => realMs * Math.max(1, scale);
  let lost = 0;   // (page ms that stalled frames did not count as motion: motionAt)
  let motionMark: number | null = null;
  // A start recorded between frames must already exclude the stall the next frame will discard.
  const pendingLoss = (t: number) => motionMark === null ? 0 : Math.max(0, t - motionMark - hitchCap(MOTION_HITCH_MS));
  function markMotion(t: number) {
    lost += pendingLoss(t);
    motionMark = t;
  }
  function motionAt(t?: number) {
    if (inFrame && motionMark !== null) return Math.min(t ?? motionMark, motionMark) - lost;
    const at = t ?? now();
    // Hand-driven scene updates can supply dates beyond this clock's current frame.
    if (!running || motionMark === null || (env === browserEnv && handTime) || (t !== undefined && t > now())) return at - lost;
    // Skip mode replays the gap in substeps. A stamp between frames cannot get ahead of the first one.
    if (skipOn) return Math.min(at, motionMark) - lost;
    return at - lost - pendingLoss(at);
  }
  function changePace(at: number) {
    if (!running || inFrame || motionMark === null) return;
    markMotion(at);
    last = at;
  }
  const wanted = () => holds.size > 0 || asked.size > 0 || nextAsked.size > 0;

  // (a hold past its limit stops counting as motion, and what waits on calm is told: clock/idle.ts)
  function expire(): void {
    for (const [key, at] of due) {
      if (ran < at) continue;
      due.delete(key); stale.add(key);
      if (!domHolds.has(key)) staleFig++;
      console.warn(`[clock] hold '${holds.get(key)}' is past its limit: taken as leaked, drawn at the ambient pace`);
      if (holds.size - steady.size - stale.size === 0) for (const l of [...calmListeners]) l();
    }
  }

  function schedule() {
    if (rafId || !wanted()) return;
    if (!running) { running = true; last = 0; motionMark = null; wokeAt = now(); for (const l of listeners) l(true); }
    rafId = env.raf(run);
  }

  function run() {
    rafId = 0;
    const start = now();
    // (the ambient interval of this frame: the clock's own, or shorter when an ask named a faster pace for itself)
    const paceMs = Math.min(ambientMs, askedMs, nextMs);
    // An ambient-only frame (asked, and only by ambient invalidations) waits for its interval: nothing is consumed or drawn, the next display tick asks again.
    // A hold, an ordinary invalidation or skip mode keep the display's rate.
    // (a frozen page keeps the display's rate too: its time never reaches the interval)
    const lively = holds.size - stale.size;   // (the holds that keep the display's rate)
    const ambientOnly = lively === 0 && !askedFull && !nextFull && (asked.size > 0 || nextAsked.size > 0 || stale.size > 0);
    if (last && !skipOn && frozenAt === null && ambientOnly && start < ambientDue - 1) { deferred++; letGo = true; rafId = env.raf(run); return; }
    askedMs = Infinity; nextMs = Infinity;   // (answered by this frame)
    // The frame floor (lite figure): a vsync that falls inside the floor is let go by, the frame asked for waits for the next one. Real time, so the audit's
    // speed mode does not change it; half a vsync of slack, so 50 ms is every third frame at 60 Hz.
    if (floorMs > 0 && floorAt > 0) { const t = env.now(); if (t - floorAt < floorMs - FLOOR_SLACK_MS) { rafId = env.raf(run); return; } }
    if (floorMs > 0) floorAt = env.now();
    const hold0 = lively > 0 || askedFull || nextFull || !(asked.size > 0 || nextAsked.size > 0 || stale.size > 0);   // (not an ambient-only frame)
    const tags = [...holds.values(), ...asked, ...nextAsked];
    for (const t of new Set(tags)) askCounts.set(t, (askCounts.get(t) ?? 0) + 1);
    // (asked and nextAsked are both answered by this frame; an invalidate made while it runs asks for the next)
    nextAsked = new Set();
    askedFull = false; nextFull = false;   // (this frame answers everything asked so far, of either kind)
    // (a figure frame: a live hold or an ask for the figure; an ask for the figure made while this frame runs adds to it, invalidate / hold below)
    const figFull = holds.size - domHolds.size > staleFig || askedFigFull || nextFigFull, figAmb = askedFigAmb || nextFigAmb || staleFig > 0;
    framePaced = !figFull;
    askedFigFull = false; nextFigFull = false; askedFigAmb = false; nextFigAmb = false; inFrame = true;
    // (an ambient-only figure ask is answered when its interval is due, so a card glide or a running instrument at the display's rate
    // does not redraw the figure at the display's rate; skip mode draws every ask)
    frameFig = figFull || (figAmb && (skipOn || frozenAt !== null || start >= figDue - 1));
    frameOther = holds.size > domHolds.size || askedOther || nextOther;
    askedOther = false; nextOther = false;
    beforeRender = true;
    const dtRaw = last ? start - last : 0;
    const info: FrameInfo = {
      time: start, dt: dtRaw, frame: frame++, prevMs: last ? lastMs : 0, prevFig: last ? lastFig : false,
      motionDt: frozenAt !== null ? 0 : dtRaw > 0 ? Math.min(dtRaw, hitchCap(MOTION_HITCH_MS)) : 16,
      // (the gap before this frame was waited for on purpose after an ambient-only frame or a let-go tick, for an ambient-only one, and by the lite floor)
      pace: Math.max(floorMs, hold0 && !lastAmbient && !letGo ? 0 : paceMs),
    };
    last = start;
    // (a frame run for a hold or an ordinary ask restarts the count; an ambient one keeps to whole intervals, and never bursts after a stall)
    ambientDue = hold0 ? start + paceMs : Math.max(ambientDue + paceMs, start + paceMs * 0.5);
    asked.clear();
    // Skip mode (the audit's "Animations: Skipped"): a frame at a huge scale is seconds of page time, and the systems that integrate by dt clamp it (50 ms, 0.05 s), so a glide would still take many
    // frames. The frame's time is cut into steps of SKIP_CHUNK ms and the motion phases (not the render) run once per step, so every glide finishes inside one drawn frame.
    if (skipOn && info.dt > SKIP_CHUNK * 1.5) {
      const n = Math.min(SKIP_MAX_STEPS, Math.ceil(info.dt / SKIP_CHUNK)), step = info.dt / n, t0 = info.time - info.dt;
      for (let i = 1; i < n; i++) {
        const sub: FrameInfo = { time: t0 + i * step, dt: step, motionDt: Math.min(step, hitchCap(MOTION_HITCH_MS)), frame: info.frame, prevMs: 0, prevFig: false, pace: 0 };
        markMotion(sub.time);
        for (const p of SKIP_PHASES) for (const s of listOf(p)) { try { s.fn(sub); } catch (err) { console.error(`[clock] ${p} system threw`, err); } }
      }
      info.dt = step; info.motionDt = Math.min(step, hitchCap(MOTION_HITCH_MS));
    }
    markMotion(start);
    ran += info.motionDt;
    const phases = { engine: 0, tween: 0, camera: 0, render: 0, tags: 0 } as Record<Phase, number>;
    cost.clear();
    for (const p of PHASES) {
      // Apply the sheet's cadence after the camera can request a draw, even on a frame that began for the page alone.
      if (p === 'render') {
        beforeRender = false;
        if (frameFig && behindMs > 0 && !skipOn && behindAt > 0 && start - behindAt < behindMs - 1) {
          frameFig = false; nextFigFull = true; nextOther ||= frameOther; nextAsked.add('figure-behind');
        } else if (frameFig) {
          behindAt = start;
          figDue = figFull || !figAmb || !figDue ? start + paceMs : Math.max(figDue + paceMs, start + paceMs * 0.5);
        }
      }
      const t0 = now();
      let at = t0;
      for (const s of listOf(p)) {
        if (s.gated && !drawing) continue;   // (skip mode: the figure is not drawn while a slide is on its way, so the first picture on screen is the landed one; the charts' own painters are not gated, their glides must finish)
        try { s.fn(info); } catch (err) { console.error(`[clock] ${p} system threw`, err); try { faultSink?.(p, err); } catch { /* (the net must never stop a frame) */ } }
        const t1 = now();
        cost.set(s.key, (cost.get(s.key) ?? 0) + t1 - at); at = t1;
      }
      phases[p] = now() - t0;
    }
    inFrame = false;
    for (const [k, v] of typical) typical.set(k, v * (1 - TYPICAL_K));
    for (const [k, v] of cost) typical.set(k, (typical.get(k) ?? 0) + v * TYPICAL_K);
    if (frameFig) figureDraws++; else domFrames++;
    const ms = now() - start;
    ledger?.frame(info.frame, start, ms, phases, cost, tags);
    lastMs = ms; lastAmbient = !hold0; lastFig = frameFig;
    const gap = lastStart ? start - lastStart : 0;
    lastStart = start;
    if (gap > 0 && info.pace === 0 && info.prevFig) drift.add(start, gap);   // (no pause chosen: the frame before drew the figure)
    realAt[ringAt] = env.now() - ms / scale; realMs[ringAt] = ms / scale; worstPh[ringAt] = worstPhase(phases);
    ring[ringAt] = ms; gaps[ringAt] = gap; idleKind[ringAt] = (hold0 ? (letGo ? 2 : 0) : 1) | (frameFig ? 0 : 4); letGo = false; ringAt = (ringAt + 1) % RING; drawn++;
    // (the part of the gap the clock chose itself, the ambient cadence or the lite floor (info.pace), is no wait on anything: 24 ambient frames a second have 42 ms gaps, which were each
    // counted as "waited on the GPU or compositor" in ?perf, 3 Dec)
    // (and so is the frame before's own work: what is left of the gap is the wait that no frame's work filled, 6 Dec)
    const bound = boundBy(ms, Math.max(0, gap - info.pace - info.prevMs));
    if (bound === 'cpu') boundCpu++; else if (bound === 'gpu/compositor') boundGpu++;
    if (ms > SLOW_MS || gap > 50) {
      const top = [...cost].filter(([, v]) => v >= TOP_MIN_MS).sort((a, b) => b[1] - a[1]).slice(0, TOP_KEEP);
      const real = { at: realAt[(ringAt + RING - 1) % RING]!, gap: gap / scale };
      slow.push({ frame: info.frame, at: start, ms, gap, real, phases, tags: [...new Set(tags)], bound, gl: probe ? probe() : undefined, top });
      slow.sort((a, b) => Math.max(b.ms, b.gap) - Math.max(a.ms, a.gap));
      if (slow.length > SLOW_KEEP) {
        const keep = new Set(slow.slice(0, SLOW_KEEP));
        for (const f of [...slow].sort((a, b) => b.ms - a.ms).slice(0, SLOW_WORK_KEEP)) keep.add(f);
        const kept = slow.filter((f) => keep.has(f)); slow.length = 0; slow.push(...kept);
      }
    }
    if (due.size) expire();
    if (wanted()) schedule();
    else { running = false; letGo = false; lastStart = 0; lastMs = 0; lastAmbient = false; lastFig = false; for (const l of listeners) l(false); }
  }

  return {
    /** Add a system to a phase (lower `order` first inside the phase). `name` says who it is in ?perf's slow frames. Returns its remover. */
    on(phase: Phase, fn: System, order = 0, o: { gated?: boolean; name?: string } = {}): () => void {
      const name = o.name ?? 'unnamed', s = { order, fn, gated: !!o.gated, name, key: `${phase}: ${name}` };
      const list = systems[phase];
      list.push(s);
      list.sort((a, b) => a.order - b.order);
      runList[phase] = null;
      return () => { const i = list.indexOf(s); if (i >= 0) { list.splice(i, 1); runList[phase] = null; } };
    },
    /** A system tells the frame running now what its own time went to (the scene's systems, by id), ms each: a slow frame names the costliest with the rest, as "camera: scene camera". */
    noteParts(phase: Phase, owner: string, parts: Iterable<readonly [string, number]>): void {
      if (!inFrame) return;
      for (const [k, v] of parts) if (v > 0) { const key = `${phase}: ${owner} ${k}`; cost.set(key, (cost.get(key) ?? 0) + v); }
    },
    /** Ask for frames for as long as the hold lives. `tag` names the asker in ?perf; `maxMs`, the motion it may run before it is taken as leaked. */
    hold(tag: string, o: { steady?: boolean; draws?: Draws; maxMs?: number } = {}): Hold {
      const key = Symbol(tag);
      holds.set(key, tag);
      if (o.steady) steady.add(key); else due.set(key, ran + (o.maxMs ?? HOLD_MAX_MS));
      if (o.draws === 'dom') domHolds.add(key); else if (beforeRender) frameFig = frameOther = true;
      schedule();
      const release = (): void => {
        due.delete(key);
        const wasStale = stale.delete(key);
        if (wasStale && !domHolds.has(key)) staleFig--;
        domHolds.delete(key);
        const was = steady.delete(key);
        if (holds.delete(key) && !was && !wasStale && holds.size - steady.size - stale.size === 0) for (const l of [...calmListeners]) l();
      };
      return { release };
    },
    /** Ask for frames for `ms` milliseconds (a motion whose length is known). */
    frameFor(tag: string, ms: number, o: { draws?: Draws } = {}) {
      const h = this.hold(tag, o);
      this.after(() => h.release(), ms, tag);   // (a timer that only lets go: it paints nothing)
    },
    /** Page time in ms: the one reader of time (replaces performance.now()). Scaled by `scale`. */
    now,
    /** REAL time in ms, never scaled: for a wait on work the page does not drive (a layout, a measure, a font), the way `afterReal` is for a timer. The audit's speed mode must not shorten it. */
    nowReal: () => env.now(),
    /** The speed of page time (1 = real). Only the audit sets it. */
    get scale() { return scale; },
    /** A stalled-frame cap in page ms: `realMs` (what a stall may count for at 1x) times the speed, so the audit's 20x does not make every glide take twenty times the frames (a frame of 100 ms real is 2000 ms of page time, which the 50 ms and 64 ms caps cut to 1/40 of it). */
    hitchCap,
    /** Motion time at page time `t` (default now): page time with every stall cut to the one stall rule's MOTION_HITCH_MS, so a timed move that reads its progress as
     *  `motionAt(now) - motionAt(start)` pauses where it stood across a stall, as `f.motionDt` does, instead of jumping (review A8-02). Off the clock's frames (a node test
     *  turning time by hand) it is page time itself. */
    motionAt,
    /** Skip mode: one drawn frame runs the motion systems in steps of SKIP_CHUNK ms, so every glide lands in a frame (the audit's Animations: Skipped, with a big scale). */
    setSkip(on: boolean) { if (on !== skipOn) changePace(now()); skipOn = on; },
    get skipping() { return skipOn; },
    /**
     * Freeze (the snapshot tool, docs/snapshot.md): page time stands still at the moment of the call. `now()` and every frame's `time` read that moment,
     * `dt` and `motionDt` are 0, so a trace, a pulse,
     * a flow mark or a shader that moves with time draws the same picture in every frame: a picture of ONE set moment of a thing that never comes to rest. Frames still run (the holds ask as before);
     * only time is stopped. `freeze(false)` lets time go on from the moment it stopped (the stopped stretch is not counted). Debug use: nothing in the app calls it.
     */
    freeze(on: boolean) {
      if (on === (frozenAt !== null)) return;
      if (on) { frozenAt = now(); changePace(frozenAt); }
      else { const at = frozenAt!; frozenAt = null; page0 = at; real0 = env.now(); }
      last = 0;
      this.invalidate('freeze');
    },
    get frozen() { return frozenAt !== null; },
    /** false holds back the systems added with `gated` (the figure's GL draw, clock/r3f.tsx) until true again: the screen keeps what it shows. Skip mode only; always set back to true. */
    setDrawing(on: boolean) { drawing = on; if (on) this.invalidate('drawing'); },
    setScale(n: number) {
      const k = Number.isFinite(n) && n > 0 ? n : 1;
      page0 = now(); real0 = env.now();
      if (k !== scale) changePace(page0);
      scale = k;
    },
    /** Run `fn` after `ms` of PAGE time (1/scale of the wall time, never under 16 ms for a short wait). Holds no frames. Returns an id for cancel(). `tag` names it in ?perf. */
    after(fn: (...a: never[]) => void, ms: number, tag = 'after'): TimerId {
      return wait(fn, scaledDelay(ms, scale), tag);
    },
    /** Like `after`, but in REAL time, never scaled: a human's wait (a press-and-hold, a double-tap window) must not be shortened by the audit's speed mode. */
    afterReal(fn: (...a: never[]) => void, ms: number, tag = 'after-real'): TimerId {
      return wait(fn, ms, tag);
    },
    /** Run `fn` every `ms` of REAL time (a poll, a readout; not scaled, as setInterval never was). Returns an id for cancel(). */
    every(fn: (...a: never[]) => void, ms: number, tag = 'every'): TimerId {
      const id = nextTimer++;
      const h = repeat(fn as () => void, ms);
      timers.set(id, { tag, cancel: () => unrepeat(h) });
      return new TimerId(id);
    },
    /** The phase of the frame that ran during real time [t0, t1] (ms on the browser's own clock, as a long-task entry gives it), or null when no recent frame did. */
    frameAround(t0: number, t1: number): { frame: number; phase: Phase } | null {
      const n = Math.min(drawn, RING);
      for (let k = 1; k <= n; k++) {
        const i = (ringAt - k + RING) % RING;
        if (realAt[i]! < t1 && realAt[i]! + realMs[i]! > t0) return { frame: drawn - k, phase: PHASES[worstPh[i]!]! };
        if (realAt[i]! + realMs[i]! < t0 - 1000) break;
      }
      return null;
    },
    /** Cancel an after() or every() (an id that already fired, was cancelled, or is undefined does nothing, like clearTimeout). */
    cancel(id: TimerId | null | undefined) {
      if (id == null) return;
      const t = timers.get(id.key);
      if (t) { timers.delete(id.key); t.cancel(); }
    },
    /** Ask for exactly one more frame. */
    invalidate(tag: string, o: { ambient?: boolean; draws?: Draws; fps?: number; self?: boolean } = {}) {
      const full = !o.ambient, fig = o.draws !== 'dom', other = full && fig && !o.self;
      // (an ambient ask may name the pace it needs, `fps`: the frame waits the shortest interval any of its asks named, never longer than the clock's ambient one)
      const ms = !full && o.fps !== undefined && Number.isFinite(o.fps) && o.fps > 0 ? 1000 / o.fps : Infinity;
      if (inFrame) {
        nextMs = Math.min(nextMs, ms);
        if (other) { nextOther = true; if (beforeRender) frameOther = true; }
        nextAsked.add(tag);
        if (full) nextFull = true;
        if (fig) { if (full) { nextFigFull = true; if (beforeRender) frameFig = true; } else nextFigAmb = true; }
      } else {
        askedMs = Math.min(askedMs, ms);
        askedOther ||= other;
        asked.add(tag);
        if (full) askedFull = true;
        if (fig) { if (full) askedFigFull = true; else askedFigAmb = true; }
      }
      schedule();
    },
    /** The frame rate for frames asked only by ambient motion (30 by default, 24 on a phone). Held and ordinary frames are never limited. */
    setAmbientFps(fps: number) { ambientMs = Number.isFinite(fps) && fps > 0 ? 1000 / fps : 1000 / AMBIENT_FPS; },
    get ambientFps() { return 1000 / ambientMs; },
    /** Every asker's frame count since Reset, whole (`stats().askedBy` keeps the top 14): the snapshot names who asked for a frame it did not expect. */
    askedAll(): [string, number][] { return [...askCounts]; },
    /**
     * Whether the frame now running (or the last one that ran) is for the 3D figure: the render phase draws it only then (clock/r3f.tsx).
     * False for a frame asked only by the page around it (`draws: 'dom'`).
     */
    get figureFrame() { return frameFig; },
    /** The 3D is drawn this frame for the scene's own motion alone (ambient, or its `self` ask): no hold and no other asker changed it (scene/organ-still.ts). */
    get figureSceneOnly() { return frameFig && !frameOther; },
    get pacedFrame() { return framePaced; },
    /** How many holds are live: a tween, a camera move, a gesture, a deck entry or an instrument asking for frames as long as it moves (not the one-frame invalidations of the ambient flow). 0 is "nothing is moving". */
    get held() { return holds.size; },
    /** How many MOTION holds are live (a tween, a camera move, a gesture, a card glide): `held` less the steady and the stale ones. 0 is "nothing
     *  the eye follows is moving"; the background slot (clock/idle.ts) waits on this, so a live Doppler or trace never parks the background work. */
    get moving() { return holds.size - steady.size - stale.size; },
    /** The tags of the motion holds live now (what parks the background slot, for ?perf). */
    movingTags(): string[] { const out: string[] = []; for (const [k, t] of holds) if (!steady.has(k) && !stale.has(k)) out.push(t); return out; },
    /** Called each time the last live MOTION hold lets go (steady holds do not count). Returns its remover. */
    onCalm(fn: () => void) { calmListeners.add(fn); return () => { calmListeners.delete(fn); }; },
    /** Whether the loop is awake (frames being drawn). */
    get awake() { return running; },
    onAwake(fn: (awake: boolean) => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    stats() {
      const n = Math.min(drawn, RING), times = Array.from(ring.subarray(0, n)).sort((a, b) => a - b);
      const q = (p: number) => (n ? times[Math.min(n - 1, Math.floor(p * n))]! : 0);
      return {
        timers: [...timers.values()].map((t) => t.tag), framesDrawn: drawn, windowFrames: n, p50: q(0.5), p95: q(0.95), max: n ? times[n - 1]! : 0,
        split: splitFrames(ring, gaps, idleKind, ringAt, drawn), drift: drift.read(),
        figureDraws, domFrames, slow: slow.slice(), awake: running, holds: [...holds.values()], stale: [...stale].map((k) => holds.get(k)!), asked: [...asked, ...nextAsked],
        ambientFps: 1000 / ambientMs, deferred, wokeAt, boundCpu, boundGpu,
        typical: typicalNow(typical, drawn),
        askedBy: [...askCounts].sort((a, b) => b[1] - a[1]).slice(0, 14),
      };
    },
    resetStats() {
      ledger?.reset(); typical.clear(); askCounts.clear(); drift.clear(); figureDraws = 0; domFrames = 0; deferred = 0;
      ring.fill(0); gaps.fill(0); idleKind.fill(0); ringAt = 0; drawn = 0; slow.length = 0; boundCpu = 0; boundGpu = 0;
    },
    /**
     * One drawn frame in this many ms of real time at the most (0: every frame the display gives, the default). The lite figure sets it (state/lite.ts
     * LITE_FRAME_MS): the same frames, further apart, so a machine that cannot keep up has room.
     */
    setFrameFloor(ms: number) { floorMs = Number.isFinite(ms) && ms > 0 ? ms : 0; floorAt = 0; },
    /**
     * A sheet that covers the figure (the Chart on a phone) says so: while any does, the 3D is drawn at most once every `ms` (the longest any asks for), its asks carried so the last
     * picture is always drawn; the engine and the page keep their rate. `ms` 0 (or a release) takes it back. Returns the release.
     */
    setFigureBehind(tag: string, ms: number): () => void {
      if (ms > 0) behind.set(tag, ms); else behind.delete(tag);
      behindMs = behind.size ? Math.max(...behind.values()) : 0;
      if (!behindMs) { behindAt = 0; if (nextFigFull) schedule(); }
      return () => { behind.delete(tag); behindMs = behind.size ? Math.max(...behind.values()) : 0; if (!behindMs) behindAt = 0; schedule(); };
    },
    get figureBehindMs() { return behindMs; },
    get frameFloor() { return floorMs; },
    /** A reader of the renderer's numbers, called only for a frame kept as slow. */
    setProbe(fn: (() => unknown) | null) { probe = fn; },
    /** The budget ledger every frame is handed to (?perf), or null (the default: nothing is kept). Reset with the other stats. */
    setLedger(l: Ledger | null) { ledger = l; },
    get ledger(): Ledger | null { return ledger; },
  };
}
export const SKIP_CHUNK = 33, SKIP_MAX_STEPS = 160;
const SKIP_PHASES: Phase[] = ['engine', 'tween', 'camera'];
export type Clock = ReturnType<typeof createClock>;

// (page time as the browser gives it, unless a node harness drives it by hand: see driveClockTime)
let handTime: (() => number) | null = null;
const pageTime = (): number => (handTime ? handTime() : performance.now());
/**
 * For a node harness that turns `scene.update(now)` by hand on its own timeline (the scene audit): page time is read from `fn` instead of the wall
 * clock, so an Ease that stamps `clock.now()` when it is
 * asked to move and is stepped with the harness's `now` measure the same thing. Without it the first step of every ease measured the gap between the two
 * timelines (capped at 100 ms of motion) and looked
 * like a pop. `null` gives page time back to the browser. Never called by the app.
 */
export const driveClockTime = (fn: (() => number) | null): void => { handTime = fn; };

const browserEnv: Env = typeof window !== 'undefined'
  // (the one raw requestAnimationFrame in the app)
  ? { raf: (cb) => window.requestAnimationFrame(cb), cancel: (id) => window.cancelAnimationFrame(id), now: pageTime }
  : { raf: (cb) => setTimeout(() => cb(pageTime()), 16) as unknown as number, cancel: (id) => clearTimeout(id), now: pageTime };

/** The app's clock. */
export const clock: Clock = createClock(browserEnv);
export const frameFor = (tag: string, ms: number) => clock.frameFor(tag, ms);

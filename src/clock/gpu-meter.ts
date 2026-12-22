// The chip's side of a frame (spike plan, 10 Dec, sections E2 and E3), for ?perf only. Two questions the readout could not answer: when a gap of 86 to 167 ms comes while orbiting with
// short work on the page, was it the graphics chip, or Safari and its compositor (the glass over the canvas)? And what did the frame before it create on the chip?
//
// 1. A fence after each drawn frame (WebGL2 `fenceSync`). Its state is read without waiting (`getSyncParameter`, never a blocking `clientWaitSync`): every POLL_MS until it is signalled,
//    and once more as the next frame begins. The time from the fence to the first poll that sees it signalled is how long the chip took for that frame (to POLL_MS or so). A long gap
//    after a quick fence is Safari or the compositor; a slow fence is the chip, or whatever else the chip is doing then: the compositor's blur under the glass runs on the same chip and the
//    fence waits behind it
//    (the split below tells which: a long wait before the frame's first command is the chip busy with something else; a long pass is that pass). iOS Safari has no GPU timer queries (caniuse:
//    EXT_disjoint_timer_query_webgl2), so this is the one way.
//    Whether a fence signals at all on iOS is shown too: "never signalled" counts the fences dropped after NEVER_MS.
//    THE SPLIT (11 Dec, ?perf of d4cac9db: fence median 42 ms with 4 ms of the page's own work, and no way to say which pass or whether the chip was busy elsewhere): a fence goes in at the
//    frame's start, after each
//    pass (scene/parts/render.ts gpuMark) and at its end. Each part is the time from the fence before it to the poll that saw its own signalled. The first part (the start fence, from the
//    frame's start) is how long the
//    chip took to reach this frame's first command. A mark may end the chip's pass early, so only every other frame is marked; the plain frames carry two fences and say what a frame costs.
// 2. What a frame made on the chip: framebuffers, render-buffer room (with its size), textures, linked programs, vertex layouts, and FIRST DRAWS: a program drawn into a framebuffer it was
//    never drawn into before (Metal builds a pipeline state for a new program and target pairing, the one-off stall a first draw can wait on). Counted apart inside and outside drawn frames
//    (the quiet background's warmers draw outside them, as they should); "inside drawn frames after the lift" is the number that must reach 0.
// Nothing here runs until ?perf (or Settings > Diagnostics) starts it: the context is wrapped then, never before, and the wraps only count.
import { setFrameHook, watchedContext, type FrameExtra } from './render-stats.ts';

/** A poll of an unsignalled fence every this many ms of real time (the browser's timers rarely go finer). */
export const POLL_MS = 2;
/** A fence still unsignalled after this long is dropped and counted as never signalled. */
export const NEVER_MS = 1000;
/** The meter looks for this long of every cycle and rests (no fence, no read) the rest: in WebKit each call is a round trip to the
 *  GPU process, so looking may slow the page it measures, and the readout sets the two side by side. */
export const ON_MS = 3000, CYCLE_MS = 10_000;
/** Frames farther apart than this were not drawn one after the other. */
const NEXT_MS = 250;
const KEEP = 600;
/** A view's "first" and "latest" chip times are each over this long of its own frames, and the load is over the same: the session's ends, side by side (a warm phone slows the same view). */
export const VIEW_WINDOW_MS = 60_000;

export interface Created {
  targets: number; rooms: string[]; textures: number; programs: number; layouts: number; firstDraws: number;
  /** a drawn frame's first-drawn programs (the context's own objects), and their names once render-stats has looked them up */
  drew?: unknown[]; names?: string[];
}
const zero = (): Created => ({ targets: 0, rooms: [], textures: 0, programs: 0, layouts: 0, firstDraws: 0 });
const any = (c: Created): boolean => c.targets + c.rooms.length + c.textures + c.programs + c.layouts + c.firstDraws > 0;
/** "2 framebuffers, room 1320 x 2682 (4 samples), 3 first draws": a frame's creations in words. Empty when it made nothing. */
export function createdWords(c: Created | undefined): string {
  if (!c || !any(c)) return '';
  const w: string[] = [];
  const n = (k: number, one: string, many: string) => { if (k) w.push(`${k} ${k === 1 ? one : many}`); };
  n(c.targets, 'framebuffer', 'framebuffers');
  if (c.rooms.length) w.push(`room ${c.rooms.slice(0, 3).join(', ')}${c.rooms.length > 3 ? ` and ${c.rooms.length - 3} more` : ''}`);
  n(c.textures, 'texture', 'textures');
  n(c.programs, 'program linked', 'programs linked');
  n(c.layouts, 'vertex layout', 'vertex layouts');
  n(c.firstDraws, 'first draw', 'first draws');
  if (c.firstDraws && c.names?.length) w[w.length - 1] += ` (${c.names.join(', ')})`;
  return w.join(', ');
}

export interface ChipBefore {
  /** the chip had finished the frame before when this one began */
  done: boolean;
  /** ms from the fence to the poll that saw it signalled (done), or how long it had run so far (not done) */
  ms: number;
}

type GL2 = WebGL2RenderingContext;
/** One frame's fences, in the order they went in: the frame's start, a mark after each pass (marked frames only), and the end. `left` counts the fences not yet read. */
interface Part { names: string[]; fences: Fence[]; left: number; bad: boolean; marked: boolean }
/** `end`: the fence after a frame's last draw, the one the whole-frame chip time is read from (the others only split the frame) */
interface Fence { sync: WebGLSync; at: number; lo: number; ms: number | null; seen?: number; part?: Part; end?: boolean; view?: string }

/** The name the last fence of a frame carries: what the chip did after the last mark (the glow, the blur and the copy onto the canvas). */
export const END_PART = 'glow, blur and resolve';
/** The name of the first: how long the chip took to reach this frame's first command (what was still on it from before, and whatever else the chip was busy with). */
export const START_PART = 'before this frame\'s draws';

export interface GpuMeterStats {
  /** fences read; their chip ms (median, p95, worst); fences that never signalled */
  fences: number; median: number; p95: number; worst: number; never: number;
  // the frame split by pass (spike plan, 11 Dec): each part's chip ms (median, p95) over the marked frames, in drawing order, and the whole frame from its start to its last
  // fence, over the plain ones (start and end fences only) and the marked ones
  split: { name: string; median: number; p95: number }[];
  whole: { plain: { n: number; median: number; p95: number }; marked: { n: number; median: number; p95: number } };
  /** marked frames whose fences were all first seen signalled in one poll (within 1 ms), of all marked frames read: where most are, the parts cannot place a frame's time */
  together: { n: number; of: number };
  /** made on the chip inside drawn frames since `from` (the lift) and Reset, and outside them */
  inFrames: Created; outside: Created;
  /** whether a WebGL2 context is measured (false: no fences, WebGL1 or no context yet) */
  fenced: boolean;
  /** drawn frames after the lift by the view on screen: the median chip ms over its first minute of frames and over its latest */
  views?: { view: string; frames: number; first: number; latest: number }[];
  /** over the last minute (or since the first frame): frames drawn a second, and the share of the time the chip had a frame of the figure unfinished (0 to 1) */
  load?: { fps: number; busy: number } | null;
  /** frame to frame at the display's rate while the meter looks and while it rests (median ms), and what its own calls took per looked-at frame */
  self?: { on: { n: number; median: number }; off: { n: number; median: number }; calls: number };
}

/** The meter over one context: `now` is the browser's real clock (ms); `timer` schedules a poll. Separate from the page so a test can hand in a stand-in context. */
type MeterEnv = {
  now(): number; timer(fn: () => void, ms: number): void; from?: () => number | undefined; pageNow?: () => number; view?: () => string;
  /** the frame being drawn waited for the clock's own pace (ambient motion only): its gap says nothing of the meter */
  paced?: () => boolean;
  /** the share of the time the meter looks (1 when it always does) */
  share?: number;
};
export function createGpuMeter(cx: object, env: MeterEnv) {
  const gl = cx as GL2;
  const fenced = typeof gl.fenceSync === 'function' && typeof gl.getSyncParameter === 'function';
  const pending: Fence[] = [];
  const chip: number[] = [];
  let worst = 0, never = 0, fences = 0, polling = false;
  // the frame split by pass: per-part chip ms of the marked frames, and the whole frame of the plain and the marked ones (a mark may end the chip's pass early, so the plain frames say what
  // a frame costs and the marked ones where)
  const parts = new Map<string, number[]>();
  const wholes = { plain: [] as number[], marked: [] as number[] };
  const together = { n: 0, of: 0 };
  let part: Part | null = null, frameNo = 0;
  let inFrame = false, cur = zero(), inFrames = zero(), outside = zero();
  let last: Fence | null = null;   // (the newest fence: the frame before the next one)
  const views = new Map<string, { frames: number; from: number; first: number[]; latest: [number, number][] }>();
  const loadRows: [number, number][] = [];   // (when a frame was seen done, and the chip time it added past the frame before it: queued frames are not counted twice)
  let busyTo = 0, loadFrom: number | null = null;
  const byView = (f: Fence, t: number): void => {
    loadRows.push([t, Math.max(0, t - Math.max(f.at, busyTo))]); busyTo = t; loadFrom ??= f.at;
    while (loadRows.length && loadRows[0]![0] < t - VIEW_WINDOW_MS) loadRows.shift();
    let v = views.get(f.view!);
    if (!v) views.set(f.view!, v = { frames: 0, from: f.at, first: [], latest: [] });
    v.frames++;
    if (f.at - v.from < VIEW_WINDOW_MS && v.first.length < KEEP) v.first.push(f.ms!);
    v.latest.push([f.at, f.ms!]);
    while (v.latest.length > KEEP || v.latest[0]![0] < f.at - VIEW_WINDOW_MS) v.latest.shift();
  };
  const median = (a: number[]): number => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)]! : 0; };

  // (the meter's own calls, timed: ms since the looked-at frame began, one row a frame)
  let callMs = 0, was: { at: number; looks: boolean; paced: boolean } | null = null;
  const calls: number[] = [], apart = { on: [] as number[], off: [] as number[] };
  const own = <T>(fn: () => T): T => { const t = env.now(); const r = fn(); callMs += env.now() - t; return r; };
  const fence = (): WebGLSync | null => own(() => gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0));
  const signalled = (f: Fence): boolean => own(() => gl.getSyncParameter(f.sync, gl.SYNC_STATUS)) === gl.SIGNALED;
  const keep = (a: number[], v: number): void => { a.push(v); if (a.length > KEEP) a.shift(); };
  const settle = (f: Fence, t: number): void => {
    f.seen = t;
    if (f.end) {
      // (the frame's end fence is the one that was always there: the frame's chip time from the end of its draws)
      f.ms = t - f.at; fences++;
      chip.push(f.ms); if (chip.length > KEEP) chip.shift();
      if (f.ms > worst) worst = f.ms;
      if (f.view !== undefined) byView(f, t);
    }
    gl.deleteSync(f.sync);
    if (f.part && --f.part.left === 0) record(f.part);
  };
  /** A frame's fences are all read: each part is the time between one fence seen signalled and the one before it (the first from the frame's start). */
  const record = (p: Part): void => {
    if (p.bad) return;
    const fs = p.fences, first = fs[0]!, lastF = fs[fs.length - 1]!;
    const whole = Math.max(0, (lastF.seen ?? 0) - first.at);
    const w = p.marked ? wholes.marked : wholes.plain;
    w.push(whole); if (w.length > KEEP) w.shift();
    if (!p.marked) return;
    together.of++;
    if (fs.length > 2 && Math.max(...fs.map((x) => x.seen ?? 0)) - Math.min(...fs.map((x) => x.seen ?? 0)) <= 1) together.n++;
    for (let i = 0; i < fs.length; i++) {
      const from = i === 0 ? fs[0]!.at : fs[i - 1]!.seen ?? 0;
      const ms = Math.max(0, (fs[i]!.seen ?? 0) - from), name = p.names[i]!;
      let a = parts.get(name); if (!a) { a = []; parts.set(name, a); }
      a.push(ms); if (a.length > KEEP) a.shift();
    }
  };
  /** Reads every unsignalled fence once; true while some are left. */
  const poll = (): boolean => {
    const t = env.now();
    for (let i = 0; i < pending.length; i++) {
      const f = pending[i]!;
      if (signalled(f)) { settle(f, t); pending.splice(i--, 1); continue; }
      f.lo = t - f.at;
      if (f.lo > NEVER_MS) {
        if (f.end) never++;
        gl.deleteSync(f.sync); pending.splice(i--, 1);
        if (f.part) { f.part.bad = true; f.part.left--; }
      }
    }
    return pending.length > 0;
  };
  const chain = (): void => {
    if (polling) return;
    polling = true;
    const go = (): void => { if (poll()) env.timer(go, POLL_MS); else polling = false; };
    env.timer(go, POLL_MS);
  };

  // ---- what the context makes --------------------------------------------------------------------------------------------------------------------------------------------------------------
  const ids = new WeakMap<object, number>();
  let nextId = 1;
  const idOf = (o: unknown): number => {
    if (!o || typeof o !== 'object') return 0;
    let v = ids.get(o);
    if (!v) { v = nextId++; ids.set(o, v); }
    return v;
  };
  let program = 0, framebuffer = 0, programObj: unknown = null;
  const drawn = new Set<number>();
  const here = (): Created => (inFrame ? cur : outside);
  const c = cx as Record<string, (...a: unknown[]) => unknown>;
  const wrap = (name: string, before: (a: unknown[]) => void): void => {
    const f = c[name];
    if (typeof f !== 'function') return;
    c[name] = function (this: unknown, ...a: unknown[]) { try { before(a); } catch { /* (a count never stops a call) */ } return f.apply(this, a); };
  };
  const firstDraw = (): void => {
    const k = program * 65536 + framebuffer;
    if (drawn.has(k)) return;
    drawn.add(k); here().firstDraws++;
    // (named on a slow frame's line: iPhone ?perf at f34ae760, a 496 ms gap said only "3 first draws")
    if (inFrame && (cur.drew ??= []).length < 8) cur.drew.push(programObj);
  };
  wrap('createFramebuffer', () => { here().targets++; });
  wrap('renderbufferStorage', (a) => { here().rooms.push(`${a[2] as number} x ${a[3] as number}`); });
  wrap('renderbufferStorageMultisample', (a) => { here().rooms.push(`${a[3] as number} x ${a[4] as number} (${a[1] as number} samples)`); });
  wrap('createTexture', () => { here().textures++; });
  wrap('linkProgram', () => { here().programs++; });
  wrap('createVertexArray', () => { here().layouts++; });
  wrap('useProgram', (a) => { programObj = a[0]; program = idOf(a[0]); });
  // (FRAMEBUFFER and DRAW_FRAMEBUFFER set where draws go; READ_FRAMEBUFFER alone does not)
  wrap('bindFramebuffer', (a) => { if (a[0] !== gl.READ_FRAMEBUFFER) framebuffer = idOf(a[1]); });
  for (const d of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) wrap(d, firstDraw);

  const add = (into: Created, f: Created): void => {
    into.targets += f.targets; into.textures += f.textures; into.programs += f.programs; into.layouts += f.layouts; into.firstDraws += f.firstDraws;
    for (const r of f.rooms) if (into.rooms.length < 24) into.rooms.push(r);
  };

  return {
    /** A drawn frame begins: the fence of the frame before is read once more (did the chip finish it before this frame?). `looks` false: the meter rests. */
    begin(looks = true): ChipBefore | undefined {
      inFrame = true; cur = zero();
      const at = env.now(), paced = env.paced?.() ?? false;
      if (was && at - was.at < NEXT_MS && was.looks === looks && !was.paced && !paced) keep(looks ? apart.on : apart.off, at - was.at);
      if (was?.looks) keep(calls, callMs);
      was = { at, looks, paced }; callMs = 0;
      // (the frame's first fence: how long the chip takes to reach this frame's commands. Every other frame is marked after each pass; the rest carry only this and the end fence, so they cost
      // what a frame costs)
      part = null;
      if (!looks) { last = null; return undefined; }
      if (fenced) {
        const sync = fence();
        if (sync) {
          part = { names: [START_PART], fences: [], left: 0, bad: false, marked: (frameNo++ & 1) === 0 };
          const s0: Fence = { sync, at: env.now(), lo: 0, ms: null, part }; part.fences.push(s0); part.left++; pending.push(s0); chain();
        }
      }
      if (!fenced || !last) return undefined;
      const f = last;
      if (f.ms === null) poll();
      return f.ms !== null ? { done: true, ms: f.ms } : { done: false, ms: env.now() - f.at };
    },
    /** A pass of the frame is over: a fence goes in after it (marked frames only), named for it. */
    mark(name: string): void {
      if (!inFrame || !fenced || !part || !part.marked) return;
      const sync = fence();
      if (!sync) return;
      const f: Fence = { sync, at: env.now(), lo: 0, ms: null, part };
      part.names.push(name); part.fences.push(f); part.left++; pending.push(f); chain();
    },
    /** A drawn frame ends: a fence goes in after its draws; what it made is kept. Returns what the frame made. */
    end(): Created {
      inFrame = false;
      const made = cur;
      const from = env.from ? env.from() : 0, lifted = from !== undefined && (env.pageNow ? env.pageNow() : 0) >= from;
      if (lifted) add(inFrames, made);
      if (fenced && (was?.looks ?? true)) {
        const sync = fence();
        if (sync) {
          last = { sync, at: env.now(), lo: 0, ms: null, end: true, view: lifted ? env.view?.() : undefined }; pending.push(last);
          if (part) { last.part = part; part.names.push(END_PART); part.fences.push(last); part.left++; }
          chain();
        }
      }
      part = null;
      return made;
    },
    stats(): GpuMeterStats {
      const load = (): GpuMeterStats['load'] => {
        const t = env.now(), rows = loadRows.filter((r) => r[0] >= t - VIEW_WINDOW_MS), span = Math.min(VIEW_WINDOW_MS, t - (loadFrom ?? t)) * (env.share ?? 1);
        return span < 1000 ? null : { fps: (rows.length * 1000) / span, busy: Math.min(1, rows.reduce((a, r) => a + r[1], 0) / span) };
      };
      const s = [...chip].sort((a, b) => a - b), q = (p: number) => (s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))]! : 0);
      const sp = (a: number[]) => { const b = [...a].sort((x, y) => x - y), z = (p: number) => (b.length ? b[Math.min(b.length - 1, Math.floor(p * b.length))]! : 0); return { n:
b.length, median: z(0.5), p95: z(0.95) }; };
      const split = [...parts].map(([name, a]) => { const r = sp(a); return { name, median: r.median, p95: r.p95 }; });
      return { fences, median: q(0.5), p95: q(0.95), worst, never, split, whole: { plain: sp(wholes.plain), marked: sp(wholes.marked) }, together: { ...together }, inFrames: { ...inFrames, rooms:
[...inFrames.rooms] }, outside: { ...outside, rooms: [...outside.rooms] }, fenced,
        self: { on: { n: apart.on.length, median: median(apart.on) }, off: { n: apart.off.length, median: median(apart.off) }, calls: median(calls) },
        views: [...views].map(([view, v]) => ({ view, frames: v.frames, first: median(v.first), latest: median(v.latest.map((r) => r[1])) })), load: load() };
    },
    reset(): void {
      together.n = 0; together.of = 0; parts.clear(); wholes.plain.length = 0; wholes.marked.length = 0; chip.length = 0;
      worst = 0; never = 0; fences = 0; inFrames = zero(); outside = zero();
      views.clear(); loadRows.length = 0; loadFrom = null;
      calls.length = 0; apart.on.length = 0; apart.off.length = 0; was = null; callMs = 0;
    },
  };
}
export type GpuMeter = ReturnType<typeof createGpuMeter>;

let meter: GpuMeter | null = null;
let waiting = false;
/**
 * Starts the meter on the figure's context (the first one render-stats watched; if none yet, it starts at the next drawn frame). `from` is the lift's page time; `pageNow` the clock's.
 * Called by ?perf and by Settings > Diagnostics; a second call does nothing.
 */
export function startGpuMeter(o: Pick<MeterEnv, 'from' | 'pageNow' | 'view' | 'paced'> = {}): void {
  if (meter || waiting) return;
  const tryStart = (): boolean => {
    const cx = watchedContext();
    if (!cx) return false;
    meter = createGpuMeter(cx, {
      now: () => performance.now(),
      timer: (fn, ms) => { setTimeout(fn, ms); },
      from: o.from, pageNow: o.pageNow, view: o.view, paced: o.paced, share: ON_MS / CYCLE_MS,
    });
    let before: ChipBefore | undefined;
    const since = performance.now();
    setFrameHook({
      begin: () => { before = meter!.begin((performance.now() - since) % CYCLE_MS < ON_MS); },
      end: (): FrameExtra => { const made = meter!.end(); return { chipBefore: before, created: made }; },
    });
    return true;
  };
  if (tryStart()) return;
  // (no context watched yet: the hook waits for the first drawn frame, which watches it)
  waiting = true;
  setFrameHook({ begin: () => undefined, end: () => { if (tryStart()) waiting = false; return {}; } });
}
/** A pass of the figure's frame is over (scene/parts/render.ts): the meter, when it runs, puts a fence after it. Nothing happens without ?perf. */
export const gpuMark = (name: string): void => { meter?.mark(name); };
/** The meter's numbers, or null when it is not running. */
export const gpuMeterStats = (): GpuMeterStats | null => (meter ? meter.stats() : null);
export const resetGpuMeter = (): void => { meter?.reset(); };

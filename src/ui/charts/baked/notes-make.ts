// Works out what only the printed lecture notes read (notes.ts), in node, from each slide's own state on the engine core: for a Doppler slide the record
// the model would have kept of its vessel had the
// state stood (the engine's own `history`, worker-core.js), for a beat-by-beat slide its pressures the same way, for a procedure's graph the run of the live model after the change. The file is made
// from the chain the charts bake already runs (make.ts hands in each slide's result), so the build takes one more history for each of these slides (about 0.4 s) and no second pass over the decks.
import { createCore } from '../../../engine/hales/host/worker-core.js';
import { deckSig } from './key.ts';
import { NOTES_VERSION, notesKey, type DopNote, type NotesDeck, type RecPack } from './notes.ts';
import type { CopiedDeck } from '../../../decks/hp/types.ts';
import type { StepResult } from '../../../decks/hp/numbers.ts';
import { planOf } from '../../talk/instruments.ts';
import { eventGraphOf, EVENT_S } from '../evgraph/model.ts';
import { evSample } from '../evgraph/model.ts';
import { liveFp, type Fp } from '../evgraph/data.ts';
import { procPlanOf, specFor } from '../../deck/procs-plan.ts';
import { afterProcedureFp } from '../../deck/proc-after.ts';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/** Model seconds each recording holds (the Doppler's sweep is 3 s or 6 s; the beat card shows 5), and how many of the engine's 4 ms samples make a step of it. */
export const DOP_SECS = 8, DOP_EVERY = 5, BEAT_SECS = 8, BEAT_EVERY = 3, STEP_S = 0.004;
const r = (v: number, d: number): number => { const k = 10 ** d; return Math.round(v * k) / k; };

/** The engine core's history on a state: what a recording instrument would have kept had that state stood for `secs`, on a probe. One core for the whole bake. */
export function historyEngine() {
  let id = 1;
  const waiting = new Map<number, (m: Any) => void>();
  const core = createCore((m: Any) => { if (m.type === 'history') waiting.get(m.reqId)?.(m); });
  core.handle({ type: 'run', running: false });
  return {
    async of(snap: unknown, probe: string, secs: number): Promise<Record<string, number[]> | null> {
      await core.handle({ type: 'restore', snap });
      await core.handle({ type: 'probe', id: probe });
      const reqId = id++, done = new Promise<Any>((ok) => waiting.set(reqId, ok));
      await core.handle({ type: 'history', secs, reqId });
      const m = await done;
      waiting.delete(reqId);
      return m.samples ?? null;
    },
    dispose() { core.dispose(); },
  };
}

/** Every Nth sample of the channels asked for, as a recording: the first sample's time and the step between them. */
export function pack(s: Record<string, number[]>, keys: readonly (keyof RecPack['ch'])[], every: number, digits: Partial<Record<string, number>>): RecPack {
  const t = s.t!, ix: number[] = [];
  for (let i = t.length - 1; i >= 0; i -= every) ix.unshift(i);
  const ch: RecPack['ch'] = {};
  for (const k of keys) if (s[k]) ch[k] = ix.map((i) => { const v = s[k]![i]!; return Number.isFinite(v) ? r(v, digits[k] ?? 2) : NaN; });
  return { t0: r(t[ix[0]!]!, 6), dt: r(every * STEP_S, 6), ch };
}

// (the message the page sends through sendParams: here the core is driven directly in node, with no page copy of the parameters to keep)
const SET_PARAMS = 'setParams';

/** The worker's own clock on a virtual one, for a run of the live model that is timed by the wall (a procedure's graph: the frames after a change are posted every 99 ms of the clock the page's
 * worker keeps, and its easing is in the wall's milliseconds). The core's interval is driven by hand, 33 ms a tick, so the run is the same
 *  every build and takes no real time; the clock is put back after. */
export async function onVirtualClock<T>(fn: (advance: (ms: number) => Promise<void>) => Promise<T>): Promise<T> {
  const g = globalThis as Any, perf = g.performance, was = { now: perf.now, si: g.setInterval, ci: g.clearInterval };
  let now = 0, id = 1;
  const timers = new Map<number, { fn: () => void; ms: number; at: number }>();
  perf.now = () => now;
  g.setInterval = (f: () => void, ms: number) => { const k = id++; timers.set(k, { fn: f, ms, at: now + ms }); return k; };
  g.clearInterval = (k: number) => { timers.delete(k); };
  try {
    return await fn(async (ms) => {
      for (const end = now + ms; now < end;) {
        now += 33;
        for (const t of [...timers.values()]) if (now >= t.at) { t.at += t.ms; t.fn(); }
        for (let i = 0; i < 4; i++) await Promise.resolve();   // (the core's queue of messages: a setParams sent in a tick is taken before the next)
      }
    });
  } finally { perf.now = was.now; g.setInterval = was.si; g.clearInterval = was.ci; }
}

/** One procedure graph's run: the live model standing in the slide's state before the procedure, the procedure's change made (the page's own
`setParams`, nothing settled for it), and the readings it gives
 *  every 0.1 model second for the graph's seconds (ui/charts/evgraph/live.ts), each taken toward where the procedure leaves the patient as the graph takes them. */
async function evRunOf(slide: Any, own: Any, seqOf: (steps: unknown[], base?: unknown) => Promise<Any[]>): Promise<number[][] | null> {
  const plan = procPlanOf(slide), spec = eventGraphOf(slide), sp = plan ? specFor(plan.kind) : null;
  if (!plan || !spec || !sp || !own?.snap) return null;
  const had = !!own.params && sp.had(own.params), settled = await afterProcedureFp(sp, own, seqOf);
  const frames: Any[] = [];
  return onVirtualClock(async (advance) => {
    const core = createCore((m: Any) => { if (m.type === 'frame') frames.push(m); });
    try {
      await core.handle({ type: 'run', running: false });
      // (2D `pre`: a slide that plays its procedure lands on the state before it, which the deck's chain keeps: hp/link.ts)
      const pre = own.before?.snap;
      await core.handle({ type: 'restore', snap: pre ?? own.snap });
      // (a slide that already has the result lands on the state before it: the procedure's own undo, settled)
      if (had && !pre) await core.handle({ type: SET_PARAMS, params: sp.undo(structuredClone((core.engine() as Any).params)), settle: true });
      await core.handle({ type: 'run', running: true, speed: 1, clock: 'hemo' });
      await advance(200);
      const f0 = frames[frames.length - 1]!, from = frames.length;
      await core.handle({ type: SET_PARAMS, params: sp.apply(structuredClone((core.engine() as Any).params)), settle: false });
      const pts: number[][] = [];
      let last = -Infinity;
      for (let guard = 0; guard < 1000 && !(pts.length && pts[pts.length - 1]![0]! >= EVENT_S); guard++) {
        await advance(100);
        for (; frames.length > from;) {
          const fr = frames.splice(from, 1)[0]!, t = fr.t - f0.t;
          if (!Number.isFinite(t) || t - last < 0.1) continue;
          last = t;
          const [a, b] = evSample(spec, t, liveFp(fr, (core.engine() as Any).params), settled);
          pts.push([r(Math.min(t, EVENT_S), 2), r(a, 3), r(b, 3)]);
        }
      }
      return pts.length ? pts : null;
    } finally { core.dispose(); }
  });
}

/** A deck's notes file, from the chain's results (`out[i]`: slide i's state). */
export async function bakeNotesDeck(deck: CopiedDeck, out: readonly (StepResult | undefined)[],
  seqOf: (steps: unknown[], base?: unknown) => Promise<Any[]>, hist = historyEngine()): Promise<NotesDeck> {
  const n: NotesDeck = { v: NOTES_VERSION, key: notesKey(), sig: deckSig(deck), doppler: {}, beats: {}, ev: {} };
  for (let i = 0; i < deck.slides.length; i++) {
    const s = deck.slides[i]! as Any, tool = (s.tool ?? {}) as Record<string, Any>, res = out[i] as Any;
    if (!res?.snap) continue;
    if (tool.kind === 'doppler') {
      const plan = planOf('doppler', tool as Any).doppler!, samples = await hist.of(res.snap, plan.vessel, DOP_SECS);
      if (!samples?.t?.length) continue;
      const at = (res.fp?.at ?? {}) as { D?: ArrayLike<number>; Q?: ArrayLike<number> };
      const note: DopNote = {
        probe: plan.vessel, gate: plan.gate, params: res.params ?? null, D: Array.from(at.D ?? [], (v) => r(v, 3)), Q: Array.from(at.Q ?? [], (v) => r(v, 3)),
        rec: pack(samples, ['ph', 'vel', 'pvVel', 'hvVel'], DOP_EVERY, { ph: 3, vel: 1, pvVel: 1, hvVel: 1 }),
      };
      n.doppler[s.id] = note;
    } else if (tool.kind === 'trace' && tool.range === 'beats') {
      const samples = await hist.of(res.snap, 'PV_TRUNK', BEAT_SECS);
      if (!samples?.t?.length) continue;
      n.beats[s.id] = pack(samples, ['ph', 'whvp', 'RHV', 'CONF'], BEAT_EVERY, { ph: 3, whvp: 2, RHV: 2, CONF: 2 });
    } else if (tool.kind === 'evgraph' && s.procedure) {
      const pts = await evRunOf(s, res, seqOf);
      if (pts) n.ev[s.id] = { pts };
    }
  }
  return n;
}

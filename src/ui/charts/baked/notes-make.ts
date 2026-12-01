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

/** A deck's notes file, from the chain's results (`out[i]`: slide i's state). */
export async function bakeNotesDeck(deck: CopiedDeck, out: readonly (StepResult | undefined)[], hist = historyEngine()): Promise<NotesDeck> {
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
    }
  }
  return n;
}

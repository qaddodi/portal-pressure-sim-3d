// The procedure graph's live run, kept apart from the card and the link that feed it (2D presenter-case.js evStart / evRun, 100 ms poll). One run per slide key: the card (ToolCardBody EvGraph)
// asks for it with `evRunFor`, the procedure link (ui/deck/procs-link.ts) starts it when the procedure changes the patient (`startEvRun`), resets it going back past that moment, and stashes it when
// the slide is left so Back onto the played slide shows the line whole (`leaveEvRun` / `restoreEvRun`). The engine is not imported here: the caller hands in where the frames come from.
import type { EngineFrame } from '../../../engine/hales/host/protocol.d.ts';
import { evFeeder, liveFp, type Fp } from './data.ts';
import { EvRun, EVENT_S, eventGraphOf, type EvSpec } from './model.ts';

/** Where the frames come from: the newest one, and a tap on each new one. */
/** `run`: sets the model going on its own clock at real time (2D liveSet's LIVE_RUN): a paused model, or one on the disease clock, gives no seconds after the change. */
export interface FrameSource { now(): EngineFrame | null; on(fn: (f: EngineFrame) => void): () => void; run(): void }
/** One reading per this many model seconds (2D polled every 100 ms of the model's own clock). */
export const FEED_DT = 0.1;

let key = '';
let run: EvRun | null = null;
let stash: ReturnType<EvRun['kept']> = null;
let stashKey = '';
let off: (() => void) | null = null;

const stopFeed = (): void => { off?.(); off = null; };

/** Whether the slide's run has started and its graph's seconds have not all run (the model's own clock, 20 s). The head's hold ('chart:evgraph') lets go each time the head has caught the newest reading, a hundred
 *  milliseconds of model time apart, so it is not a sign that the run is over: the capture took Gastric varices 8 at +1 s with the PPG on its way to 19.4 (capture 52ef8e63). */
export const evRunPending = (): boolean => !!run && run.on && !!off && run.goal < EVENT_S;

/** The slide's run (made on first ask; the card and the link get the same one while the slide stands). */
export function evRunFor(k: string, spec: Pick<EvSpec, 'lines'>): EvRun {
  if (k !== key || !run) { stopFeed(); run?.reset(); key = k; run = new EvRun(spec.lines); }
  return run;
}

/** The procedure has changed the patient: the run starts at this moment and takes each frame of the live model after it. Does nothing twice for a run already going. */
export function startEvRun(k: string, spec: EvSpec, settled: Fp | null, params: unknown, src: FrameSource): void {
  const r = evRunFor(k, spec);
  stopFeed();
  src.run();   // (before the change's moment is read: the seconds the graph counts are the model's own, so the model must be running)
  const feeder = evFeeder(r, spec, settled, params), f0 = src.now();
  feeder.start(f0?.t ?? 0);
  let last = -Infinity;
  off = src.on((fr) => {
    if (!Number.isFinite(fr.t) || fr.t - last < FEED_DT) return;
    last = fr.t;
    if (feeder.frame(fr)) stopFeed();   // (the graph's seconds have run: the line stands as drawn)
  });
}

/** Back before the change: what was drawn after it goes. */
export function resetEvRun(k: string): void {
  if (k !== key || !run) return;
  stopFeed(); run.reset();
}

/** The slide is left: its run is kept (when it ran) for Back, and the graph's feed stops. */
export function leaveEvRun(k: string): void {
  if (k !== key || !run) return;
  stopFeed();
  const kept = run.kept();
  if (kept) { stash = kept; stashKey = k; }
  run.reset();
}

/** Back onto a slide played through: its line comes back whole. */
export function restoreEvRun(k: string, spec: Pick<EvSpec, 'lines'>): void {
  if (!stash || stashKey !== k) return;
  evRunFor(k, spec).restore(stash);
}

// ── Around the last procedure (the Decide card, rec 89) ──
// A run of the live patient's own, apart from the slides' (one per slide key above): whenever a procedure changes the patient, from Watch a procedure, Treat or an order,
// the two readings around that moment are kept here until the patient is changed again (a setting, an undo, another patient).
// It is armed by the params change itself (ui/action/boot.ts), so it is there when the card is opened after the procedure played. The card reads it with `aroundNow` / `onAround`; nothing here draws.
/** The two readings each procedure's graph follows (the slide decks' own tiles: a stent on the PPG and the liver's flow, a shunt closed on the PPG and the gastric varix). */
const AROUND_TILES: Record<string, readonly string[]> = { tips: ['ppg', 'liver'], brto: ['ppg', 'gv'], bato: ['ppg', 'gv'] };
export interface Around { kind: string; spec: EvSpec; before: [number, number]; run: EvRun }
let around: Around | null = null, aroundOff: (() => void) | null = null;
const aroundSubs = new Set<() => void>();
const aroundFire = (): void => { for (const f of aroundSubs) f(); };
const stopAround = (): void => { aroundOff?.(); aroundOff = null; };

/** The run of the last procedure played on the live patient, or null (none yet, or the patient has changed since). */
export const aroundNow = (): Around | null => around;
/** Hears when the run is armed or let go (the points come through the run's own subscribe). Returns the remover. */
export function onAround(fn: () => void): () => void { aroundSubs.add(fn); return () => { aroundSubs.delete(fn); }; }
/** The patient has changed (not by a procedure): the run is let go. */
export function clearAround(): void { if (!around) return; stopAround(); around.run.reset(); around = null; aroundFire(); }

/** Which procedure a change of settings is, or null: a stent put in (TIPS), or the gastrorenal shunt closed (BRTO; `label` BATO when it is the portal-side one, which the model takes the same way). */
export function procedureOf(prev: unknown, next: unknown, label = ''): string | null {
  const a = (prev ?? {}) as { tips?: { on?: boolean }; occluded?: { C5?: boolean } }, b = (next ?? {}) as typeof a;
  if (!a.tips?.on && b.tips?.on) return 'tips';
  if (!a.occluded?.C5 && b.occluded?.C5) return label === 'BATO' ? 'bato' : 'brto';
  return null;
}

/** A change of settings: a procedure arms the run (its first reading is the patient as they stood just before, `before`), any other change lets the last one go.
 *  `prev`/`next`: the settings before and after; `before`: the model's frame just before the change. */
export function noteAround(prev: unknown, next: unknown, label: string, src: FrameSource, before: EngineFrame | null = src.now()): void {
  const kind = procedureOf(prev, next, label), tiles = kind ? AROUND_TILES[kind] : null;
  const spec = kind && tiles ? eventGraphOf({ procedure: kind, tiles }) : null;
  if (!kind || !spec) { clearAround(); return; }
  const f0 = before;
  if (!f0?.metrics) { clearAround(); return; }
  const [a, b] = spec.lines, was = liveFp(f0, prev);
  stopAround(); around?.run.reset();
  const run = new EvRun(spec.lines);
  around = { kind, spec, before: [was[a] as number, was[b] as number], run };
  src.run();
  const feeder = evFeeder(run, spec, null, next);
  feeder.start(f0.t ?? 0);
  let last = -Infinity;
  aroundOff = src.on((fr) => {
    if (!Number.isFinite(fr.t) || fr.t - last < FEED_DT) return;
    last = fr.t;
    if (feeder.frame(fr)) stopAround();   // (the graph's seconds have run: the line stands as drawn)
  });
  aroundFire();
}

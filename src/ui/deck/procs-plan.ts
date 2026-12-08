// What a slide asks of the figure's procedures, read from the copied 2D slide (pure: no scene, no clock). The 2D fields are `procedure` ('tips' | { kind, then?, auto?, target?, stented? }),
// `stented` (veins shown with a stent in them), `layers` (the lobule's layers the slide turns on), `wash` and `cath`/`cathKeep`. procs-link.ts carries each out on the scene; the node
// test (tests/deck-procs-link.test.ts) holds every slide of every deck to a procedure kind the layer can play and a scene call that exists.
import { procKindOf, specOf } from '../../scene/procedures/copied/proc-anim.js';
import '../../scene/procedures/instrument-specs.ts';   // (registers EVL, tamponade, DIPS, DSRS and paracentesis in the procedure table)
import { stepShot } from './cath-shot.ts';
import { lensDistance, type Shot } from '../../scene/camera/shots.ts';
import type { CopiedSlide } from '../../decks/hp/types.ts';
import { UNIT_IDS, type UnitId } from '../../scene/lobule/geometry.ts';

type Spec = { name: string; T: { apply: number; end: number; back?: number }; stops: number[]; steps: string[][]; graft?: boolean; route?: string; measure?: boolean; had(p: unknown): boolean; can(p: unknown, m?: unknown): string | false;
  apply(p: unknown): unknown; undo(p: unknown): unknown };
export const specFor = (kind: string): Spec | null => specOf(kind) as Spec | null;

export interface ProcPlan {
  /** the spec the slide plays ('brto' with a target plays that target's: 'brtoC6') */
  kind: string;
  /** a reading played after it on the same card ({ kind: 'tips', then: 'tipsgrad' }) */
  then: string | null;
  /** plays as the slide lands going forward (2D `auto`); every slide's Play button plays it */
  auto: boolean;
}

export function procPlanOf(s: { procedure?: unknown }): ProcPlan | null {
  const p = s.procedure as unknown;
  if (!p) return null;
  const kind = procKindOf(p) as string | null;
  if (!kind) return null;
  const o = typeof p === 'object' ? (p as { then?: string; auto?: boolean }) : {};
  return { kind, then: o.then ?? null, auto: !!o.auto || !!(specFor(kind) as { auto?: boolean } | null)?.auto };
}

/** The steps the card lists: the procedure's, then its reading's. */
export function stepsOfPlan(plan: ProcPlan): string[][] {
  return [...(specFor(plan.kind)?.steps ?? []), ...(plan.then ? specFor(plan.then)?.steps ?? [] : [])];
}

/** A procedure's moves, one per step: [from, to] ms of its own time, each step to its stop, the last on to the end (the catheter's way out). */
export function legsOf(kind: string): [number, number][] {
  const sp = specFor(kind);
  if (!sp) return [];
  const stops = [...new Set(sp.stops.filter((t) => t > 0 && t <= sp.T.end))].sort((a, b) => a - b);
  if (!stops.length || stops[stops.length - 1]! < sp.T.end) stops.push(sp.T.end);
  return stops.map((to, i) => [i ? stops[i - 1]! : 0, to] as [number, number]);
}

/** The veins a slide shows stented (edge ids; a `visual` slide shows none, as in 2D). */
export const stentedOf = (s: { stented?: unknown; visual?: unknown }): string[] => (!s.visual && Array.isArray(s.stented) ? (s.stented as unknown[]).filter((x): x is string => typeof x === 'string') : []);

/** The lobule layers a slide turns on. */
export const layersOf = (s: { layers?: unknown } | CopiedSlide): string[] => (Array.isArray(s.layers) ? (s.layers as unknown[]).filter((x): x is string => typeof x === 'string') : []);

/** The wedge's wash: only a slide that says `wash` and has no visual over the figure. */
export const washOf = (s: { wash?: unknown; visual?: unknown }): boolean => !!s.wash && !s.visual;

export type LayerKey = 'lymph' | 'zones' | 'zonemarks' | 'units' | 'bile' | 'wedge' | 'trichrome' | 'reticulin' | 'hne';
export const LAYER_KEYS: readonly LayerKey[] = ['lymph', 'zones', 'zonemarks', 'units', 'bile', 'wedge', 'trichrome', 'reticulin', 'hne'];

/** The layers a slide owns outright: off unless the slide names them, whatever the viewer has on.
 *  (The trichrome stain: Mohammad, 30 Nov, "make sure the slides know when to turn on and off trichrome"; the reticulin stain and H&E the same, 1 Dec.) */
export const SLIDE_OWNED_LAYERS: readonly LayerKey[] = ['zones', 'zonemarks', 'units', 'wedge', 'trichrome', 'reticulin', 'hne'];

/** The lobule's layers on a slide (2D slideLayers): the viewer's own lymph and bile, the slide-owned layers off, and whatever the slide names on. */
type ViewerLayers = Omit<Record<LayerKey, boolean>, 'zonemarks' | 'units' | 'wedge'> & { wedge?: boolean };
export function layersWant(viewer: ViewerLayers, s: { layers?: unknown } | CopiedSlide): Record<LayerKey, boolean> {
  // (the zone marks, the numbers 1 2 3 with their arrows, and the lobule unit's outline (geometry.ts units) belong to a slide alone: the viewer has no switch for them)
  // (Wedge routes has a viewer switch, and a slide owns it too: off unless the slide names it)
  const want: Record<LayerKey, boolean> = { ...viewer, wedge: viewer.wedge === true, zonemarks: false, units: false };
  for (const k of SLIDE_OWNED_LAYERS) want[k] = false;
  for (const k of layersOf(s)) if ((LAYER_KEYS as readonly string[]).includes(k)) want[k as LayerKey] = true;
  return want;
}

/** Everything a slide asks of the figure's procedures, as a plain record (the test reads it, procs-link.ts carries it out). */
export interface ProcsAsk { procedure: ProcPlan | null; stented: string[]; layers: string[]; wash: boolean; cath: string | null; ghostStent: boolean }
export function askOf(s: CopiedSlide): ProcsAsk {
  return { procedure: procPlanOf(s), stented: stentedOf(s), layers: layersOf(s), wash: washOf(s), cath: typeof s.cath === 'string' ? s.cath : null, ghostStent: (s as { ghostStent?: unknown }).ghostStent === true };
}

/** The camera's own shots for a procedure's steps, on the tip (the 2D `way`, `tip`, `fill`, `work` legs). */
const SHOT_R: Record<string, number> = { way: 3.7, tip: 2.4, fill: 2.4, work: 2.8 };
const SHOT_HALF: Record<string, [number, number]> = { way: [0.9, 0.8], tip: [0.6, 0.5], fill: [0.6, 0.5], work: [0.7, 0.6] };
/** The EUS-PPG's camera stands a little to the left of its shot (Mohammad, 23 Nov: "pan a little to the left"): the figure moves right, so the PV tag is not at the screen's edge. A share of the shot's half width. */
export const EUS_PAN = 0.3;
export function tipShot(name: string, at: { x: number; y: number; z: number }, kind?: string): Shot | null {
  const sh = tipShot0(name, at, kind);
  return kind === 'eus' ? eusPan(sh) : sh;
}
export function eusPan(sh: Shot | null): Shot | null {
  return sh ? { ...sh, target: [sh.target[0] - sh.half[0] * EUS_PAN, sh.target[1], sh.target[2]] } : null;
}
function tipShot0(name: string, at: { x: number; y: number; z: number }, kind?: string): Shot | null {
  // a procedure with a route is framed from its own geometry (cath-shot.ts stepShot); the fixed table below is for the rest (a scope, a graft)
  if (kind) { const route = specFor(kind)?.route ?? kind, d = stepShot(kind, name, at, route); if (d) return d; }
  const r = SHOT_R[name];
  return r ? { yaw: -0.12, pitch: 0.03, r: lensDistance(r), target: [at.x, at.y, at.z], half: SHOT_HALF[name]! } : null;
}

// ── guided by Next (2D presenter.js procNext / procBack, his ask 29 Oct) ──
/** The vein the EUS-PPG's scope stands at on a step (the needle's position): the portal vein first, then the hepatic vein, and the result step stays where the needle last read, in the hepatic vein: the
 *  tracing's "needle in HV", the HV reading and the figure agree (HVPG deck review 1, 23 Nov 2026: step 4 stood the needle back in the portal vein, a station the fallback `pv` gave every step that was not 'hv'). */
export const eusStationOf = (stepId: string): 'pv' | 'hv' => (stepId === 'hv' || stepId === 'done' ? 'hv' : 'pv');

/** The stop step k ends at, ms of the procedure's own time (2D `P.stops[k]`: one stop for each step; the last of a kind that holds its last frame, the glue slide's scope, stops before the fade-out leg). */
export function stopOf(kind: string, k: number): number | null {
  const sp = specFor(kind);
  if (!sp || !sp.stops.length) return null;
  return sp.stops[Math.max(0, Math.min(sp.stops.length - 1, k | 0))] ?? null;
}

/** Where a slide's procedure stands for the keys: `wait` not started (or taken back to before its first step), `run` a run is on the figure (stepping), `between` the main run has played through and its reading
 *  (`then`) is still to come, `done` played through. */
export type ProcPhase = 'wait' | 'run' | 'between' | 'done';
export interface ProcCursor {
  phase: ProcPhase;
  /** a run is on the figure (a held last frame counts) */
  run: boolean;
  /** the step Next or Back has navigated to (the ring), -1 none */
  at: number;
  /** steps of the run's kind */
  n: number;
  /** the run is still going to its stop */
  moving: boolean;
}
export type ProcAct =
  | { act: 'pass' }                        // not the procedure's: the slide moves on (Next) or back (Back)
  | { act: 'start' }                       // the first Next: the catheter goes in, to step 1's stop
  | { act: 'then' }                        // the reading after the main run
  | { act: 'aim'; at: number }             // to this step's stop, forward or back
  | { act: 'rush' }                        // the last step is still playing: it plays out fast, this Next is spent on it
  | { act: 'rewind' };                     // Back from step 1: the run goes back to before its start, the slide as it was

/** What a Next (dir 1) or Back (dir -1) does: exactly one step, and the slide moves on only once the procedure has played through. Pure. */
export function procKey(c: ProcCursor, dir: 1 | -1): ProcAct {
  if (dir > 0) {
    if (c.phase === 'done') return { act: 'pass' };
    if (c.phase === 'between') return { act: 'then' };
    if (!c.run) return { act: 'start' };
    if (c.at < c.n - 1) return { act: 'aim', at: c.at + 1 };
    return c.moving ? { act: 'rush' } : { act: 'pass' };
  }
  if (!c.run) return { act: 'pass' };
  return c.at > 0 ? { act: 'aim', at: c.at - 1 } : { act: 'rewind' };
}


/** The way the lobule is drawn on a slide (geometry.ts units): the slide's own `unit`, else the Classic lobule; a talk never draws the viewer's free-play pick (Inside the lobule, slides 4 and 5). */
export const unitOf = (s: { unit?: unknown } | CopiedSlide): UnitId => {
  const u = (s as { unit?: unknown }).unit;
  return typeof u === 'string' && (UNIT_IDS as readonly string[]).includes(u) ? (u as UnitId) : 'classic';
};

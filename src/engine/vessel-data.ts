// Each engine frame, pressure, flow and width of every vessel go into one small float texture: one texel per vessel (edge), in the
// engine's edge order. Shaders read colour shifts, swelling and flow-mark speed from it by the vessel's index, so a new engine frame
// costs one texture upload and no per-vessel work on the CPU beyond filling this array.
//
//   texel r = pressure at the vessel's upstream end   (mmHg, eased: Pf)
//   texel g = flow                                    (mL/s, signed, eased: Qf; negative = reversed)
//   texel b = diameter                                (mm)
//   texel a = pressure at the downstream end          (mmHg, eased)
//
// The vessel's name is its topology edge id (PV_TRUNK, SMV, SV…); `indexOf(id)` is the mapping from engine to mesh.
import { EDGES, NODES } from './hales/portal/topology.js';
import type { EngineFrame } from './hales/host/protocol.d.ts';
import { clock } from '../clock/frame.ts';
import { cappedShuntCount, cappedShuntId, cappedShuntRule, capShuntD } from './shunt-source.ts';
import { drawnWidthD, hasDrawnDiameters } from './tract-override.ts';

// The ends the app reads an engine edge between. The engine models the lobes' arterial plexus (PBP_R, PBP_L, engine topology ARTERIAL_PLEXUS) inside the hepatic
// artery's bed: the lobar artery runs into it, and the plexus feeds the sinusoids and the diffuse arterioportal shunt. The app reads the plexus collapsed, as the
// figure has always drawn it: an edge that ends at a plexus ends where the plexus feeds (the hepatic artery ends at the sinusoids, on the figure, the skins,
// the Circuit and its card), and an edge that leaves a plexus leaves where the artery into it starts (the arterioportal shunt leaves the hepatic artery).
// The plexus edges keep their own ends: they are modelled, never drawn (anatomy/source.ts HIDDEN_EDGES). Every reader of where an edge starts or ends reads
// FIGURE_EDGES (or figureEdge), never the engine's own ends (tests/figure-ends.test.ts). The texture below reads its ends there too.
interface EngineEdge { id: string; from: string; to: string; plexus?: boolean }
const ALL = EDGES as readonly EngineEdge[];
const PLEXUS = ALL.filter((e) => e.plexus);
/** The engine's plexus edges (modelled, not drawn). */
export const PLEXUS_EDGES: readonly string[] = PLEXUS.map((e) => e.id);
/** A plexus node -> the node it feeds (an edge into it ends there) and the node its artery starts at (an edge out of it starts there). */
const FEEDS: ReadonlyMap<string, string> = new Map(PLEXUS.map((e) => [e.from, e.to] as const));
const FED_FROM: ReadonlyMap<string, string> = new Map(PLEXUS.map((p) => {
  const into = ALL.filter((o) => o.to === p.from && !o.plexus);
  if (into.length !== 1) throw new Error(`vessel-data: the plexus ${p.from} has ${into.length} arteries into it, not one`);
  return [p.from, into[0]!.from] as const;
}));
/** The engine's edges, in the engine's order, with the ends the app reads; an edge with no moved end is the engine's own object. */
export const FIGURE_EDGES: readonly EngineEdge[] = ALL.map((e) =>
  (e.plexus || (!FEEDS.has(e.to) && !FED_FROM.has(e.from)) ? e : { ...e, from: FED_FROM.get(e.from) ?? e.from, to: FEEDS.get(e.to) ?? e.to }));
const BY_ID = new Map(FIGURE_EDGES.map((e) => [e.id, e]));
/** One edge with the ends the app reads. */
export const figureEdge = (id: string): EngineEdge => BY_ID.get(id)!;

interface Edge { id: string; from: string; to: string }
const edges = EDGES as Edge[];
// (the pressure at a drawn vessel's two ends is read where the figure draws them: FIGURE_EDGES above)
const drawnEnds = FIGURE_EDGES as readonly Edge[];
const nodeIndex = new Map<string, number>((NODES as { id: string }[]).map((n, i) => [n.id, i]));

export const EDGE_IDS: readonly string[] = edges.map((e) => e.id);
export const EDGE_COUNT = edges.length;
const indexById = new Map(EDGE_IDS.map((id, i) => [id, i]));
export const indexOf = (id: string): number => {
  const i = indexById.get(id);
  if (i === undefined) throw new Error(`no vessel named ${id} in the engine's topology`);
  return i;
};
export const hasVessel = (id: string) => indexById.has(id);

const fromNode = Int16Array.from(drawnEnds.map((e) => nodeIndex.get(e.from) ?? -1));
const toNode = Int16Array.from(drawnEnds.map((e) => nodeIndex.get(e.to) ?? -1));

/** Width of the data texture: one row, one texel per vessel (a few hundred at most). */
export const TEXTURE_WIDTH = EDGE_COUNT;

/**
 * What one renderer's fill remembers between frames: the diameter each vessel last had while it was not going embolized (mm; what a vessel thinning to its closed width eases from).
 * One per renderer (VesselData owns its own), never shared: two renderers on different patients would write each other's history.
 */
export class VesselFillState {
  readonly lastOpenD = new Float32Array(EDGE_COUNT);
  /** Forget the history: a new patient's first frame starts as a fresh renderer would. */
  reset(): void { this.lastOpenD.fill(0); }
}
/** Fill `out` (length 4 × EDGE_COUNT) from a frame, remembering in `state` (the renderer's own). Allocation-free: it walks the registered keys by index; tests call it without a GPU. */
export function fillVesselData(f: Pick<EngineFrame, 'Pf' | 'Qf' | 'D'>, out: Float32Array, state: VesselFillState): Float32Array {
  for (let i = 0; i < EDGE_COUNT; i++) {
    const a = fromNode[i]!, b = toNode[i]!;
    out[i * 4] = a >= 0 ? f.Pf[a]! : 0;
    out[i * 4 + 1] = f.Qf[i]!;
    out[i * 4 + 2] = f.D[i]!;
    out[i * 4 + 3] = b >= 0 ? f.Pf[b]! : 0;
  }
  // a surgical shunt is drawn no wider than the vein it leaves (shunt-source.ts)
  for (let n = 0, c = cappedShuntCount(); n < c; n++) {
    const k = indexById.get(cappedShuntId(n)), rule = cappedShuntRule(n), src = indexById.get(rule.source);
    if (k !== undefined) out[k * 4 + 2] = capShuntD(rule, out[k * 4 + 2], src === undefined ? undefined : out[src * 4 + 2])!;
  }
  // a vessel a procedure is making is drawn from its own table until the model has it, then at the larger of the two (tract-override.ts)
  if (hasDrawnDiameters()) for (let i = 0; i < EDGE_COUNT; i++) out[i * 4 + 2] = drawnWidthD(EDGE_IDS[i]!, out[i * 4 + 2])!;
  // an embolized vessel's width eases to the thinnest and back (below): the open width is remembered while it lasts, never read while it thins
  // (a closed width of 0 is never remembered: the model closes the vessel in the frame BEFORE the scene says so, and that frame must not overwrite the open width)
  const lastOpenD = state.lastOpenD;
  for (let i = 0; i < EDGE_COUNT; i++) if (!embolGoal[i] && out[i * 4 + 2]! > 0) lastOpenD[i] = out[i * 4 + 2]!;
  for (let i = 0; i < EDGE_COUNT; i++) if (embolOn[i]) out[i * 4 + 2] = embolDrawnK(out[i * 4 + 2]!, lastOpenD[i]!, embolK[i]!, embolGoal[i] === 1);
  return out;
}

// How wide an EMBOLIZED vessel is drawn while it thins (docs/approved/embolized-vessel.md). The model closes an occluded collateral at once; what is drawn eases from the width it had to the thinnest
// the width rule allows (diameter 0), and back when the occlusion is undone, so the width never snaps. The scene (vessels/embolized-tracks.ts) writes it; the texture above reads it.
interface Ease { /** 0 as it was, 1 as thin as it goes */ k: number; /** the vessel is embolized now (it is going to 1) */ goal: boolean }
const m = new Map<string, Ease>();
// (the same widths by edge index, kept beside the map by setEmbolWidth, so the fill reads them with no lookup and no iterator)
const embolOn = new Uint8Array(EDGE_COUNT), embolGoal = new Uint8Array(EDGE_COUNT), embolK = new Float32Array(EDGE_COUNT);
const keep = (id: string, on: boolean, k: number, goal: boolean): void => {
  const i = indexById.get(id);
  if (i === undefined) return;
  embolOn[i] = on ? 1 : 0; embolGoal[i] = on && goal ? 1 : 0; embolK[i] = on ? k : 0;
};
let version = 0;
/** Where vessel `id` stands: `k` of the way to the thinnest width, `goal` whether it is going there (false: it is coming back). k 0 and no goal lets it go. */
export function setEmbolWidth(id: string, k: number, goal: boolean): void {
  const e = m.get(id);
  if (!e) { if (k <= 0 && !goal) return; m.set(id, { k, goal }); keep(id, true, k, goal); version++; return; }
  if (e.k === k && e.goal === goal) return;
  e.k = k; e.goal = goal;
  if (k <= 0 && !goal) { m.delete(id); keep(id, false, 0, false); } else keep(id, true, k, goal);
  version++;
}
/** Bumps whenever any width moved (the vessel texture refills when it does). */
export const embolWidthVersion = (): number => version;
export const hasEmbolWidth = (): boolean => m.size > 0;
export const embolWidthIds = (): IterableIterator<[string, Ease]> => m.entries();
/** The diameter drawn (mm) from a width's parts: `d` the model's now, `open` the one the vessel last had while open. Going to thin it is `open` shrinking to 0 (the thinnest); coming back it is the model's open `d` growing from 0. */
export function embolDrawnK(d: number, open: number, k: number, goal: boolean): number {
  if (k >= 1) return goal ? d : 0;
  return (goal ? open : d) * (1 - k);
}
/** The same for a width record. */
export const embolDrawnD = (d: number, open: number, e: Ease): number => embolDrawnK(d, open, e.k, e.goal);

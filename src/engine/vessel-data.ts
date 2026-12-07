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
import { DataTexture, FloatType, NearestFilter, RGBAFormat } from 'three';
import { EDGES, NODES } from './hales/portal/topology.js';
import type { EngineFrame } from './hales/host/protocol.d.ts';
import { easeInOutCubic } from '../clock/tween.ts';

import { clock } from '../clock/frame.ts';
import { cappedShuntIds, drawnShuntD } from './shunt-source.ts';
import { drawnDiameterIds, drawnDiameterVersion, drawnWidthD, hasDrawnDiameters } from './tract-override.ts';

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

/** The diameter each vessel last had while it was not going embolized (mm): what a vessel thinning to its closed width eases from (below). */
const lastOpenD = new Float32Array(EDGE_COUNT);
/** Fill `out` (length 4 × EDGE_COUNT) from a frame. Pure, allocation-free: tests call it without a GPU. */
export function fillVesselData(f: Pick<EngineFrame, 'Pf' | 'Qf' | 'D'>, out: Float32Array): Float32Array {
  for (let i = 0; i < EDGE_COUNT; i++) {
    const a = fromNode[i]!, b = toNode[i]!;
    out[i * 4] = a >= 0 ? f.Pf[a]! : 0;
    out[i * 4 + 1] = f.Qf[i]!;
    out[i * 4 + 2] = f.D[i]!;
    out[i * 4 + 3] = b >= 0 ? f.Pf[b]! : 0;
  }
  // a surgical shunt is drawn no wider than the vein it leaves (shunt-source.ts)
  for (const id of cappedShuntIds()) { const k = indexById.get(id); if (k !== undefined) out[k * 4 + 2] = drawnShuntD(id, out[k * 4 + 2], (e) => { const j = indexById.get(e); return j === undefined ? undefined : out[j * 4 + 2]; })!; }
  // a vessel a procedure is making is drawn from its own table until the model has it, then at the larger of the two (tract-override.ts)
  if (hasDrawnDiameters()) for (const [id] of drawnDiameterIds()) { const k = indexById.get(id); if (k !== undefined) out[k * 4 + 2] = drawnWidthD(id, out[k * 4 + 2])!; }
  // an embolized vessel's width eases to the thinnest and back (below): the open width is remembered while it lasts, never read while it thins
  const going = new Set<number>();
  for (const [id, e] of embolWidthIds()) { const k = indexById.get(id); if (k !== undefined && e.goal) going.add(k); }
  // (a closed width of 0 is never remembered: the model closes the vessel in the frame BEFORE the scene says so, and that frame must not overwrite the open width)
  for (let i = 0; i < EDGE_COUNT; i++) if (!going.has(i) && out[i * 4 + 2]! > 0) lastOpenD[i] = out[i * 4 + 2]!;
  for (const [id, e] of embolWidthIds()) { const k = indexById.get(id); if (k !== undefined) out[k * 4 + 2] = embolDrawnD(out[k * 4 + 2]!, lastOpenD[k]!, e); }
  return out;
}

/** How long what is drawn takes to travel from the old patient's numbers to the new one's (the 2D app's surface time). */
export const PATIENT_EASE_MS = 420;
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The texture the scene's materials sample. Created once; `update` is called from the clock's engine phase.
 *  The model's numbers are never blended (a new patient's first frame is a `jump`: nothing the model reports blends across it). What is DRAWN does: the texture holds the display's copy,
 *  which glides from the old patient's numbers to the new one's (pressure, flow, width) over PATIENT_EASE_MS while the model's own are already the new patient's. */
export class VesselData {
  readonly data = new Float32Array(EDGE_COUNT * 4);
  readonly texture = new DataTexture(this.data, TEXTURE_WIDTH, 1, RGBAFormat, FloatType);
  private readonly target = new Float32Array(EDGE_COUNT * 4);
  private readonly from = new Float32Array(EDGE_COUNT * 4);
  private seen = -1;
  private ovSeen = 0;
  private ovOn = false;
  private last: EngineFrame | null = null;
  private had = false;
  private t0 = 0;
  private gliding = false;
  private wasMorphing = false;
  /** Whether the last `update` took a newer frame (the scene's other layers then read it too), as opposed to only stepping the glide. */
  fresh = false;
  constructor() {
    this.texture.minFilter = NearestFilter; this.texture.magFilter = NearestFilter;
    this.texture.generateMipmaps = false; this.texture.needsUpdate = true;
  }
  /** True while the drawn numbers are still travelling to the new patient's (the clock goes on asking for frames). */
  get easing(): boolean { return this.gliding; }
  /** Adopt a frame if it is newer than the one already in the texture, and step the glide. Returns whether the texture changed. */
  update(frame: EngineFrame | null, version: number, now: number = clock.now()): boolean {
    this.fresh = false;
    let changed = false;
    // (a drawn diameter moved: the width is refilled from the same frame; the scene is told only when a vessel comes or goes, since its presence is the one thing that needs more than the texture)
    const ov = drawnDiameterVersion() + embolWidthVersion() * 4096, ovMoved = ov !== this.ovSeen && !!frame;
    if (frame) this.last = frame;
    if (frame && (version !== this.seen || ovMoved)) {
      const newer = version !== this.seen, on = hasDrawnDiameters();
      this.seen = version; this.ovSeen = ov; changed = true;
      if (newer || on !== this.ovOn) this.fresh = true;
      this.ovOn = on;
      fillVesselData(frame, this.target);
      // (a slide's change of patient lands as it ends: the vessels the blend could not carry on the way, a collateral's width among them, take their landed width in that one frame, so it is
      // glided like the change itself, never a snap: measured in node, a collateral 1.37 to 1.97 mm in one frame, tests/vessel-data-landing.test.ts)
      const landing = this.wasMorphing && !frame.morphing;
      if (newer) this.wasMorphing = !!frame.morphing;
      if (newer && (frame.jump || landing) && this.had && !reduced()) { this.from.set(this.data); this.t0 = now; this.gliding = true; }
      else if (!this.gliding) this.data.set(this.target);
      this.had = true;
    }
    if (this.gliding) {
      const k = Math.min(1, Math.max(0, (now - this.t0) / PATIENT_EASE_MS)), e = easeInOutCubic(k);
      for (let i = 0; i < this.data.length; i++) this.data[i] = this.from[i]! + (this.target[i]! - this.from[i]!) * e;
      if (k >= 1) this.gliding = false;
      changed = true;
    }
    if (changed) this.texture.needsUpdate = true;
    return changed;
  }
  dispose() { this.texture.dispose(); }
}

// How wide an EMBOLIZED vessel is drawn while it thins (docs/approved/embolized-vessel.md). The model closes an occluded collateral at once; what is drawn eases from the width it had to the thinnest
// the width rule allows (diameter 0), and back when the occlusion is undone, so the width never snaps. The scene (vessels/embolized-tracks.ts) writes it; the texture above reads it.
interface Ease { /** 0 as it was, 1 as thin as it goes */ k: number; /** the vessel is embolized now (it is going to 1) */ goal: boolean }
const m = new Map<string, Ease>();
let version = 0;
/** Where vessel `id` stands: `k` of the way to the thinnest width, `goal` whether it is going there (false: it is coming back). k 0 and no goal lets it go. */
export function setEmbolWidth(id: string, k: number, goal: boolean): void {
  const e = m.get(id);
  if (!e) { if (k <= 0 && !goal) return; m.set(id, { k, goal }); version++; return; }
  if (e.k === k && e.goal === goal) return;
  e.k = k; e.goal = goal;
  if (k <= 0 && !goal) m.delete(id);
  version++;
}
/** Bumps whenever any width moved (the vessel texture refills when it does). */
export const embolWidthVersion = (): number => version;
export const hasEmbolWidth = (): boolean => m.size > 0;
export const embolWidthIds = (): IterableIterator<[string, Ease]> => m.entries();
/** The diameter drawn (mm): `d` the model's now, `open` the one the vessel last had while open. Going to thin it is `open` shrinking to 0 (the thinnest); coming back it is the model's open `d` growing from 0. */
export function embolDrawnD(d: number, open: number, e: Ease): number {
  if (e.k >= 1) return e.goal ? d : 0;
  return (e.goal ? open : d) * (1 - e.k);
}

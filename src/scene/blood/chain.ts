// Parcels carried through junctions: the stream chain (blood.js createStreamChain, copied by the retired copy script), run on the same items stage-blood.js chainRows
// builds. A vessel whose blood comes on from another (its parent: the largest inflow at the node where its blood enters) draws the parent's heads, carried on at its own speed: the
// shader reads a head's place as se = A + B s along the root's stream, so a head runs out of one vessel and into the next instead of fading at each end. Each link eases its
// weight in and out, so nothing pops. One 208 x 2 float texture goes to the GPU (row 0: root + 1, A, B, weight; row 1: the weights of a link at the vessel's from and to end,
// parent + 1, the root's tube radius); nothing is made per frame once the items exist.
// What is not here is the head-run bookkeeping (stage-blood.js headRun: the lattice each row keeps while a link forms, lets go or moves, and the zoom's level swap): the
// weights' easing hides a link changing, and the spacing follows the zoom in the shader (shaders.ts chevOne).
import { DataTexture, FloatType, NearestFilter, RGBAFormat } from 'three';
import { FIGURE_EDGES } from '../../engine/vessel-data.ts';
import { createStreamChain, displaySpeed } from './blood.js';
import { NETWORK_BY_ID, isArteryEdge } from '../vessels/network.ts';
import type { Streams } from './streams.ts';
import { flowLenAt } from '../circuit/mates.ts';
import { piecesOf } from '../anatomy/whole-pieces.ts';
import { clock } from '../../clock/frame.ts';

interface Item { key: number; k: number; up: string; down: string; upPt: readonly [number, number]; downPt: readonly [number, number]; s0: number; sj: number; q: number; m: number }
interface Chained { par: number[]; root: number[]; A: number[]; B: number[]; w: number[]; ef: number[]; et: number[]; easing: boolean; step(items: Item[], kW: number, kB: number): Chained }

/** The cava's two stretches below the hepatic veins are one vein cut where the DIPS joins it: they keep their own pattern (stage-blood.js NO_CHAIN). */
export const NO_CHAIN: ReadonlySet<string> = new Set([...piecesOf('IVC_IS'), 'IVCS_RA']);
/** The hepatic artery is the one artery whose blood runs on through a junction into both its branches (Mohammad, 20 Nov: "the chevrons don't continue to both branches"). */
export const CHAIN_ARTERIES: ReadonlySet<string> = new Set(['A_HEP', 'A_HR', 'A_HL']);

interface EdgeInfo { id: string; from: string; to: string; path: readonly (readonly [number, number])[]; len: number }
// (the ends the figure draws, the arterial plexus collapsed: the hepatic artery ends at the sinusoids, engine/vessel-data.ts)
const edges = FIGURE_EDGES as { id: string; from: string; to: string; kind: string; shunt?: string }[];
const NE = edges.length;

/** Each chainable vessel's course (the figure's own units: the chain's ends sit within CHAIN_NEAR of one another there) and its length. Arteries and the NO_CHAIN veins carry none. */
export const INFO: readonly (EdgeInfo | null)[] = edges.map((e) => {
  const v = NETWORK_BY_ID.get(e.id);
  if (!v || v.feeder || (isArteryEdge(e as never) && !CHAIN_ARTERIES.has(e.id)) || NO_CHAIN.has(e.id) || v.plan?.kind !== 'coil') return null;
  const path = v.plan.base;
  let len = 0;
  for (let i = 1; i < path.length; i++) len += Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]);
  return len > 0 ? { id: e.id, from: e.from, to: e.to, path, len } : null;
});

/** Equal to the eye: within a ten-thousandth (the chain's weights and speeds move by more than that the frame anything is changed). */
export const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-4 * Math.max(1, Math.abs(a), Math.abs(b));
const sstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A head carried on through a join is cut by the tube's end and drawn again, turned, on the next tube: past this turn between the two courses it shows as a black wedge at the fork,
 *  so the link's end weights ease to nothing there (the heads fade at the ends as they do at a free end). Straight on (within `STRAIGHT_COS`) a link keeps them whole. */
export const TURN_FULL_COS = 0.98, TURN_NONE_COS = 0.82;   // 11 and 35 degrees
const dirAt = (path: readonly (readonly [number, number])[], atEnd: boolean): number[] => {
  const n = path.length, a = atEnd ? path[n - 1]! : path[0]!, b = atEnd ? path[Math.max(0, n - 1 - Math.min(4, n - 1))]! : path[Math.min(4, n - 1)]!;
  const dx = atEnd ? a[0] - b[0] : b[0] - a[0], dy = atEnd ? a[1] - b[1] : b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
};
/** How straight on a link runs: 1 where the child carries the parent's course on, 0 where it turns away (a fork's branch). `childFwd` / `parFwd`: each vessel's flow runs from its path's start. */
export function linkStraightness(child: readonly (readonly [number, number])[], childFwd: boolean, parent: readonly (readonly [number, number])[], parFwd: boolean): number {
  // the way the blood travels where it leaves the parent and where it enters the child
  const pd = parFwd ? dirAt(parent, true) : dirAt(parent, false).map((x) => -x), cd = childFwd ? dirAt(child, false) : dirAt(child, true).map((x) => -x);
  return sstep(TURN_NONE_COS, TURN_FULL_COS, pd[0]! * cd[0]! + pd[1]! * cd[1]!);
}

export class StreamChain {
  readonly texture: DataTexture;
  private readonly data = new Float32Array(NE * 8);
  private readonly itemAt = new Int16Array(NE);
  private readonly chain = createStreamChain() as unknown as Chained;
  private readonly items: Item[] = [];
  private last: Chained | null = null;
  private lastNow = -1;

  constructor() {
    const t = new DataTexture(this.data, NE, 2, RGBAFormat, FloatType);
    t.minFilter = t.magFilter = NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    this.texture = t;
  }

  /** The weight of the link that carries edge k's blood on from its parent now (0: none), for tests and the checks. */
  weightOf(k: number): number { return this.data[k * 4 + 3]!; }
  parentOf(k: number): number { return this.data[NE * 4 + k * 4 + 2]! - 1; }

  /** Works the links out for this frame. `view` is the Circuit change's share (0 the body, 1 the map): the arcs are the lengths the vessels are drawn at in it (circuit/mates.ts flowLenAt). `drawn(id)`: the vessel is drawn and carries blood. Returns true while a link is still easing (the figure is kept awake). */
  /** The snapshot tool's finish (debug/snapshot): the next step puts every link's weight and B where it is going at once. Once. */
  private finishNext = false;
  finishOnce(): void { this.finishNext = true; }
  /** The easing under way follows a link made or broken (a vessel drawn or not, a reversed or stopped stream): a change the eye follows. Easing after a speed or flow alone is ambient. */
  reshaping = false;

  step(nowMs: number, streams: Streams, drawn: (id: string) => boolean, view = 0): boolean {
    const dt = this.lastNow < 0 ? 0 : Math.min(clock.hitchCap(100) / 1000, Math.max(0, (nowMs - this.lastNow) / 1000));
    this.lastNow = nowMs;
    const items = this.items;
    let n = 0, changed = !this.last || this.last.easing, moving = false, shaped = !this.last;
    for (let k = 0; k < NE; k++) {
      const inf = INFO[k];
      if (!inf || !drawn(inf.id)) continue;
      const sm = streams.stream(k), sg = sm.sgn || 1, fwd = sg > 0;
      const m = displaySpeed(sg * Math.max(0, sg * (sm.vSlow ?? 0)));
      if (!m) continue;
      let it = items[n];
      if (!it) { it = items[n] = { key: k, k, up: '', down: '', upPt: inf.path[0]!, downPt: inf.path[0]!, s0: 0, sj: 0, q: 0, m: 0 }; changed = shaped = true; }
      const P = inf.path, upPt = fwd ? P[0]! : P[P.length - 1]!, downPt = fwd ? P[P.length - 1]! : P[0]!;
      const up = fwd ? inf.from : inf.to, down = fwd ? inf.to : inf.from, len = flowLenAt(inf.id, inf.len, view), s0 = fwd ? 0 : len, sj = fwd ? len : 0, q = streams.flowOf(k);
      if (it.key !== k || it.up !== up || it.down !== down || it.upPt !== upPt || it.downPt !== downPt || it.s0 !== s0 || it.sj !== sj) changed = shaped = true;
      it.key = k; it.k = k; it.up = up; it.down = down; it.upPt = upPt; it.downPt = downPt; it.s0 = s0; it.sj = sj;
      // (a speed or flow that only creeps toward its mean (vSlow's endless approach) is no change: it made every frame a change and kept a phone's figure at 60 a second at rest, 19 Dec)
      if (!near(it.q, q) || !near(it.m, m)) { changed = true; it.q = q; it.m = m; }
      n++;
    }
    if (items.length !== n) { items.length = n; changed = shaped = true; }
    const moves = streams.moving;
    const fin = this.finishNext; this.finishNext = false;
    const c = changed || fin ? (this.last = this.chain.step(items, fin ? 1 : 1 - Math.exp(-dt / (moves ? 0.25 : 0.08)), fin ? 1 : 1 - Math.exp(-dt / (moves ? 1 : 0.12)))) : this.last!;
    if (changed || c.easing) {
      const d = this.data;
      d.fill(0);
      // the end weights, eased to nothing where a link turns away (see TURN_NONE_COS): the child's entry end by its own link, the parent's exit end by the straightest of its children
      const exF = Float32Array.from(c.ef.slice(0, n)), exT = Float32Array.from(c.et.slice(0, n)), keep = new Float32Array(n), isParent = new Uint8Array(n), at = this.itemAt.fill(-1);
      for (let i = 0; i < n; i++) at[items[i]!.key] = i;
      for (let i = 0; i < n; i++) {
        const pi = c.par[i]! >= 0 ? at[c.par[i]!]! : -1;   // (par holds the parent's key, its edge)
        if (!(c.w[i]! > 0) || pi < 0) continue;
        const it = items[i]!, pt = items[pi]!, ci = INFO[it.k], pinf = INFO[pt.k];
        if (!ci || !pinf) continue;
        const f = linkStraightness(ci.path, it.s0 === 0, pinf.path, pt.s0 === 0);
        if (it.s0 === 0) exF[i] = exF[i]! * f; else exT[i] = exT[i]! * f;
        keep[pi] = Math.max(keep[pi]!, f); isParent[pi] = 1;
      }
      for (let i = 0; i < n; i++) {
        if (!isParent[i]) continue;
        const f = keep[i]!;
        if (items[i]!.s0 === 0) exT[i] = exT[i]! * f; else exF[i] = exF[i]! * f;
      }
      for (let i = 0; i < n; i++) {
        const k = items[i]!.key, w = c.w[i]!, ef = exF[i]!, et = exT[i]!;
        const o = k * 4, o2 = NE * 4 + k * 4;
        if (w > 0) { d[o] = c.root[i]! + 1; d[o + 1] = c.A[i]!; d[o + 2] = c.B[i]!; d[o + 3] = w; d[o2 + 2] = c.par[i]! + 1; }
        d[o2] = ef; d[o2 + 1] = et;
      }
      this.texture.needsUpdate = true;
    }
    if (c.easing) moving = true;
    // (only while a link fades in or out: it was latched until every easing ended, which held a phone's figure at 60 a second for half a minute after each patient change, 21 Dec)
    let fading = false;
    for (let i = 0; i < n; i++) { const w = c.w[i]!; if (w > 0 && w < 1) { fading = true; break; } }
    this.reshaping = moving && (shaped || fin || fading);
    return moving;
  }
}

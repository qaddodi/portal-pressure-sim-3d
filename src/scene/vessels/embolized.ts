// An EMBOLIZED vessel (docs/approved/embolized-vessel.md): a collateral the model has closed by a procedure (BRTO, the plug, the glue: params.occluded). It stays on the figure at the
// thinnest width the
// width rule allows (diameter 0), faded to EMBOL_FADE, with a plain red ring and a small X on it. THE ONE RULE: which vessels, and how far each has come. Presence (network.ts presenceOf),
// the shapes (shape-track.ts),
// the flow marks, the fade (views.ts composeFade), the width (engine/vessel-data.ts) and the ring (disease/embol-marks.ts) all read it here.
import { EDGES, edgePresent } from '../../engine/hales/portal/topology.js';
import { setEmbolWidth } from '../../engine/vessel-data.ts';
import { isGraft } from '../../shared/graft.ts';
import { easeCamera } from '../gesture/ease.ts';

/** What stays of an embolized vessel's opacity (his pick H1, 29 Nov: "fade the vessel"). */
export const EMBOL_FADE = 0.55;
/** How long it takes to thin and fade, ms: the collaterals' own draw time (presence-track.ts PRESENCE_TIMES.collateral). */
export const EMBOL_MS = 1150;
/**
 * The ring (his pick H1c): its radius as a multiple of the vessel's open radius, its X's arm as a share of the ring's radius, its line's weight as a multiple of the base line (the larger
 * of 3 px and 0.16 of the ring's radius).
 */
export const RING_K = 1.9, RING_X = 0.38, RING_LINE_K = 1;

interface Collateral { kind: string; id: string }
const collaterals = (EDGES as Collateral[]).filter((e) => e.kind === 'collateral');

/**
 * The ids of the collaterals that are embolized in a patient: occluded by a procedure and in the patient at all (a shunt the patient has not got is not drawn closed). The fundal varices
 * (C2) are closed with the gastrorenal shunt (BRTO), as the model has them.
 */
export function embolizedIds(p: { liverSize?: number; occluded?: Record<string, boolean>; spontaneous?: Record<string, boolean> } | null | undefined): string[] {
  if (!p?.occluded) return [];
  const out: string[] = [];
  for (const e of collaterals) {
    const on = !!p.occluded[e.id] || (e.id === 'C2' && !!p.occluded.C5);
    if (on && edgePresent(e, p) && !(e.id === 'C3' && isGraft(p))) out.push(e.id);
  }
  return out;
}

let now: ReadonlySet<string> = new Set();
/** The vessels that are embolized now (written by the scene each frame of the model; read by presence and the shapes). */
export const setEmbolized = (ids: Iterable<string>): void => { now = new Set(ids); };
export const isEmbolized = (id: string): boolean => now.has(id);
const factors = new Map<string, number>();
/**
 * The share of its opacity vessel `id` has now for being embolized (1: none). A junction skin reads it:
 * it takes the arm's alpha with it but keeps the arm's weld, so the join stays whole while the vessel fades.
 */
export const embolFactorOf = (id: string): number => factors.get(id) ?? 1;
/** The opacity an embolized vessel has at `k` (0 whole .. 1 as faded as it goes). */
export const embolFadeAt = (k: number): number => 1 - k * (1 - EMBOL_FADE);

/** How far each vessel has come to the embolized look, 0..1, on the one clock. */
export class EmbolTracks {
  private p = new Map<string, { p: number; goal: boolean }>();
  /** Where each vessel should be: ids in `ids` go to 1, the rest back to 0. `instant` lands them (a new patient, the first frame). */
  set(ids: readonly string[], instant: boolean): boolean {
    const want = new Set(ids);
    let moved = false;
    for (const id of want) {
      const t = this.p.get(id);
      if (!t) { this.p.set(id, { p: instant ? 1 : 0, goal: true }); moved = true; }
      else if (!t.goal || instant) { t.goal = true; if (instant) t.p = 1; moved = true; }
    }
    for (const [id, t] of this.p) if (!want.has(id) && (t.goal || instant)) { t.goal = false; if (instant) t.p = 0; moved = true; }
    this.push();
    return moved;
  }
  /** Eases on the clock (dt in ms); true while anything moves. */
  step(dt: number): boolean {
    let moving = false;
    for (const [id, t] of this.p) {
      const want = t.goal ? 1 : 0;
      if (t.p === want) { if (!t.goal) this.p.delete(id); continue; }
      const k = dt / EMBOL_MS;
      t.p = Math.abs(want - t.p) <= k ? want : t.p + Math.sign(want - t.p) * k;
      moving = true;
    }
    if (moving) this.push();
    return moving;
  }
  /** How far `id` has come, eased (0 not at all, 1 whole). */
  k(id: string): number { const t = this.p.get(id); return t ? easeCamera(t.p) : 0; }
  /** The ids with anything to show now (coming, whole or going back). */
  ids(): IterableIterator<string> { return this.p.keys(); }
  private push(): void {
    for (const [id, t] of this.p) { setEmbolWidth(id, easeCamera(t.p), t.goal); factors.set(id, embolFadeAt(easeCamera(t.p))); }
    // (a vessel that has gone back to nothing is let go of: its width is the model's again)
    for (const id of this.gone) if (!this.p.has(id)) { setEmbolWidth(id, 0, false); factors.delete(id); }
    this.gone = new Set(this.p.keys());
  }
  private gone = new Set<string>();
}

// The scene's side of the figure claims (figure-faults.ts `SceneClaim`): what the 3D figure draws, read from the scene's own objects,
// against what the slide's patient and the model's newest frame say. One claim per stent (the TIPS and the DIPS): it is drawn when its mesh is in
// (at least half shown and the ease finished), wanted when the shown parameters have it on and its shunt is open as a stent (STENT_OPEN_D).
// A stent that is still easing in or out, or drawn as a ghost (a slide asking whether to place one), is not a claim.
import { sceneBuilt, scene } from '../../../scene/api.ts';
import { latest, shownParams, indexOf } from '../../../engine/index.ts';
import { STENT_OPEN_D } from '../../../engine/hales/portal/stent-ease.js';
import type { Fault, SceneClaim } from './figure-faults.ts';
import { readPicture } from './figure-read.ts';
import type { Hit } from './collide.ts';

/** What a stent device says of itself (StentDevice's `amount`, `goal`, `isGhost`). */
export interface StentSeen { amount: number; goal: number; ghost: boolean }
/** The claim of one stent from plain values: the device, the shown parameters' record of it (`{ on }`) and the shunt's diameter in the newest frame (mm; null: no frame). Pure. */
export function stentClaim(id: string, s: StentSeen, record: { on?: boolean } | undefined, d: number | null): SceneClaim | null {
  if (s.ghost || s.amount !== s.goal) return null;
  const on = record?.on === true, open = d !== null && d >= STENT_OPEN_D, mm = d === null ? 'no frame' : `${Math.round(d * 10) / 10} mm`;
  return {
    name: `the ${id} stent`, drawn: s.amount >= 0.5, wanted: on && open,
    drawnSays: `the slide's patient has it and the shunt is ${mm}`,
    wantedSays: !on ? `the slide's patient has no ${id}` : `the shunt is shut (${mm}, a stent is open from ${STENT_OPEN_D} mm)`,
  };
}

/** The claims of the scene as it stands (none while the scene is not built). */
export function readSceneClaims(): SceneClaim[] {
  if (!sceneBuilt()) return [];
  const frame = latest.frame as { D: ArrayLike<number> } | null, params = shownParams() as Record<string, { on?: boolean } | undefined> | null;
  const out: SceneClaim[] = [];
  for (const [id, dev] of scene().procs.stents) {
    const k = indexOf(id), c = stentClaim(id, { amount: dev.amount, goal: dev.goal, ghost: dev.isGhost }, params?.[id.toLowerCase()], frame && k >= 0 ? frame.D[k] ?? 0 : null);
    if (c) out.push(c);
  }
  return out;
}

/** The page's collisions and figure faults, the scene's claims included: what every capture writes into a picture's state file (`hits` and `faults`). */
export const readPictureLive = (doc: Document = document, win: Window = window): { hits: Hit[]; faults: Fault[] } => readPicture(doc, win, readSceneClaims);

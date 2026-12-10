// A device's solid body on the screen, as the room the labels keep clear of (the labels are over every device; they never draw under one, and nothing cuts them): the tube rings' centres projected.
import { Vector3 } from 'three';
import type { Ring } from '../tube-rings.ts';
import { projectorOf, type Pt, type ScreenEnv } from './screen.ts';
import type { Box } from '../../labels/geometry.ts';
import { TUBE_CLAIM_CAP, addClaim } from '../../labels/probe-claims.ts';

export interface RingRun { rings: readonly Ring[]; from: number; to: number }   // rings from..to inclusive
/** One box per this many px of a tube's length on screen. */
export const STRIDE_PX = 36;
const P: Pt = { x: 0, y: 0 }, V = new Vector3();
/** The room a tube device's body takes on the screen, as claim boxes (labels/probe-claims.ts): the rings' centres projected, a box every few rings, each as wide as the tube at that stretch plus `pad` px. The scope's shaft
 *  was drawn over the station names and callouts (capture 52ef8e63, Endoscopy 3 "Varices 18.4 mmHg" lost its V; Ten years 10 "3.1 mm"); with its body claimed, the solver places them clear of it, as it does for the probe. */
export function ringsClaims(env: ScreenEnv, runs: readonly RingRun[], sc: number, out: Box[], pad = 6, stride = STRIDE_PX): void {
  // (A box per `stride` px of the tube's own length on screen, up to TUBE_CLAIM_CAP of them: a box every five rings met the 12-box cap of the probe's list 70 rings down a 300-ring shaft, so the lower
  //  shaft, where "Varices 0.3" stands, was never claimed (3 Dec 2026).)
  let n = 0, x0 = 0, y0 = 0, r0 = 0, xe = 0, ye = 0, re = 0, len = 0;
  const project = projectorOf(env);   // (thousands of rings down a shaft: the figure's place read once, not once a ring)
  for (const run of runs) for (let i = run.from; i <= run.to; i++) {
    const g = run.rings[i];
    if (!g) continue;
    project(V.copy(g.c), P);
    const r = g.r * sc;
    if (n === 0) { x0 = P.x; y0 = P.y; r0 = r; len = 0; }
    else len += Math.hypot(P.x - xe, P.y - ye);
    r0 = Math.max(r0, r); xe = P.x; ye = P.y; re = r; n++;
    if (len >= stride) { addClaim(out, x0, y0, xe, ye, r0 + pad, TUBE_CLAIM_CAP); n = 0; }
  }
  if (n > 1 || (n === 1 && out.length === 0)) addClaim(out, x0, y0, xe, ye, Math.max(r0, re) + pad, TUBE_CLAIM_CAP);   // (the last stretch, shorter than a stride)
}

// The camera's close-up of the HVPG catheter's tip (2D presenter.js cathTo: cathFocus('tip', ..., { both: true })): centred between the tip and the vein ahead of it, where the wedged reading hangs, and
// framed so the balloon just behind the tip fills the free room. 2D shows it about six times closer than the whole figure; the slice's old wedge shot was 2 to 3 times wider than that, so the balloon read as a speck.
// The frame is read from the route itself (what the balloon is: fitBalloon in devices/catheters/proc-catheter.ts), so it follows the vein's real size. Pure: no scene, no clock.
import { Vector3 } from 'three';
import { route3d } from '../../scene/procedures/route3d.ts';
import { OSTIUM_U } from '../../scene/procedures/ostium.ts';
import { smoothJoinsOn } from '../../scene/vessels/join-mode.ts';
import { UNITS_PER_SCENE } from '../../scene/figure-frame.ts';
import type { Shot } from '../../scene/camera/shots.ts';
import { lensDistance, viewAxes, viewOffsetOf } from '../../scene/camera/shots.ts';

/** The turn the catheter shots keep (shots.ts free/wedge): a little off the front, because they look past the liver at the hepatic veins. */
const YAW = -0.18, PITCH = 0.04;
/** How far ahead of the tip the frame reaches, in radii of the vein the tip is in (2D: `ahead` is 6.4 of them). */
export const AHEAD_RADII = 6.4;
/** How far behind the tip the balloon reaches, in the vein's radii: the gap (4.2 catheter radii, the catheter is 0.3 of the vein) and the balloon's own length when fully up (2 x 1.6 radii), a little over. */
export const BEHIND_RADII = 4.6;

const kept = new Map<string, Shot | null>();

/** The frame of `points` as the catheter shots see them (turned YAW and PITCH): the aim at the middle of their bounds in the view plane, and their half extents there (C-10, one way to measure a
 *  frame: camera/shots.ts viewOffsetOf). Raw x and y read the turned shot's frame a little wrong, by the depth the route runs through. */
function viewBounds(points: readonly Vector3[]): { mid: [number, number, number]; half: [number, number] } {
  const o: Shot = { yaw: YAW, pitch: PITCH, r: 0, half: [0, 0], target: [0, 0, 0] };
  const c = points.reduce((m, p) => m.add(p), new Vector3()).multiplyScalar(1 / points.length);
  o.target = [c.x, c.y, c.z];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of points) { const [x, y] = viewOffsetOf([p.x, p.y, p.z], o); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const { right, up } = viewAxes(YAW, PITCH), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return { mid: [c.x + right[0] * cx + up[0] * cy, c.y + right[1] * cx + up[1] * cy, c.z + right[2] * cx + up[2] * cy], half: [(x1 - x0) / 2, (y1 - y0) / 2] };
}

/** The close-up of the catheter's tip in the right hepatic vein: `tip` (free, wedged, the result) or `ostium` (a blocked vein: the tip waits at its mouth, so the frame holds the tip and the vein it cannot enter). */
export function tipCloseShot(mode: 'tip' | 'ostium' = 'tip'): Shot | null {
  const r3 = route3d('hvpg');
  // (kept by what the frame is made of: the route is made again when the join mode changes, and the vein's radius moves with the anatomy, so the close-up never keeps an old vein's size: C-22)
  const key = `${mode}|${smoothJoinsOn()}|${r3 ? r3.lumen(r3.route.free).toFixed(5) : '-'}`;
  if (kept.has(key)) return kept.get(key)!;
  if (!r3) { kept.set(key, null); return null; }
  const r = r3.route, R = r3.lumen(r.free) * UNITS_PER_SCENE;   // the vein's radius in the route's own units
  const d = r3.tipD(mode === 'ostium' ? OSTIUM_U : 1);
  // The viewer sees the way in (a stretch of the cava, the vein's mouth) and where the tip sits in the vein, not a macro of the balloon (Mohammad, 20 Nov: "far too tight, the vein fills the screen"):
  // the frame starts a few radii before the vein's mouth and holds the balloon and the vein ahead of the tip.
  const mouth = r3.tipD(OSTIUM_U);
  const a = r3.point(Math.max(0, Math.min(d - R * BEHIND_RADII, mouth - R * 6)), new Vector3()), b = r3.point(Math.min(r.total, d + R * AHEAD_RADII), new Vector3());
  const pad = (R / UNITS_PER_SCENE) * 4, v = viewBounds([a, b]);
  const half: [number, number] = [Math.max(0.3, v.half[0] + pad), Math.max(0.25, v.half[1] + pad)];
  const shot: Shot = { yaw: YAW, pitch: PITCH, r: lensDistance(0.3), target: v.mid, half };
  kept.set(key, shot);
  return shot;
}

/** Whether a catheter state is read close up at the tip (the route slide shows the whole way in; the others stand at the tip). */
export const closeUpOf = (c: string | null | undefined): 'tip' | 'ostium' | null => (c === 'free' || c === 'wedge' || c === 'result' ? 'tip' : c === 'blocked' ? 'ostium' : null);

/** Where along a route (length, figure units) a scene point is: the nearest of its samples. */
function lengthOf(kind: string, at: { x: number; y: number; z: number }): number | null {
  const r3 = route3d(kind);
  if (!r3) return null;
  let best = Infinity, bi = 0;
  r3.pos.forEach((p, i) => { const d = (p.x - at.x) ** 2 + (p.y - at.y) ** 2 + (p.z - at.z) ** 2; if (d < best) { best = d; bi = i; } });
  return r3.route.cum[bi]!;
}

/**
 * The frame of a procedure step, derived from the step's own geometry (no per-slide numbers): the stretch of the route the step works on, its bounds in the view plane plus a margin of vein radii,
 * handed to the camera's room solver, which fits it into the free area (clear of the cards) on a phone and on a Mac alike.
 *   way  the tip's surroundings as it travels (a window of vein radii either side, moving with the tip)
 *   tip  the balloon behind the tip and the vein ahead of it; where the step works across a tract (the TIPS) the whole tract and the veins it joins
 *   fill, work  the legs the procedure works in (the route's focus legs), with the tip's surroundings
 * Pure. Null when the procedure has no route (a graft, a scope): the caller keeps its own frame.
 */
export function stepShot(kind: string, shot: string, at: { x: number; y: number; z: number }, route = kind): Shot | null {
  const r3 = route3d(route);
  if (!r3 || !['way', 'tip', 'fill', 'work'].includes(shot)) return null;
  const r = r3.route, U = UNITS_PER_SCENE, d = lengthOf(route, at) ?? r3.tipD(1);
  const R = Math.max(r3.lumen(Math.min(r.total, d)) * U, r3.rc * U * 2);
  let a = d - R * (shot === 'way' ? 12 : BEHIND_RADII), b = d + R * (shot === 'way' ? 12 : AHEAD_RADII);
  const acrossTract = r.spans.tract !== undefined;
  if (shot === 'fill' || shot === 'work' || (shot === 'tip' && acrossTract)) { a = Math.min(a, r.focus[0] - R * 1.5); b = Math.max(b, r.focus[1] + R * 1.5); }
  a = Math.max(0, a); b = Math.min(r.total, b);
  const pts: Vector3[] = [], step = Math.max(R * 0.5, 1);
  for (let s = a; s <= b + 1e-6; s += step) pts.push(r3.point(Math.min(s, b), new Vector3()));
  if (!pts.length) return null;
  // (measured in the view plane the shot turns to, C-10)
  const v = viewBounds(pts), pad = (R / U) * 4.5;
  // (the least a frame holds, so a short stretch never shows a speck of the figure: the way in keeps its surroundings, the tip its balloon, a fill or the finished work the vein it runs in)
  const [fx, fy] = shot === 'way' ? [0.5, 0.45] : shot === 'tip' ? [0.26, 0.22] : [0.3, 0.25];
  const half: [number, number] = [Math.max(fx, v.half[0] + pad), Math.max(fy, v.half[1] + pad)];
  // (a "way" is followed by the rig: it frames the point it follows, so its target is the tip itself and the window is only its size)
  const target: [number, number, number] = shot === 'way' ? [at.x, at.y, at.z] : v.mid;
  return { yaw: YAW, pitch: PITCH, r: lensDistance(0.3), target, half };
}

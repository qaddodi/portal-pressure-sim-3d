// Where the loading cover's picture (boot/cover-art.generated.ts) lands on the figure: two scene axes of the art are projected by the camera as it stands.
import { Vector3 } from 'three';
import { COVER_ART } from '../../boot/cover-art.generated.ts';
import type { CoverPlace } from '../../boot/ready.ts';

/** How far the projected axes may lean or differ and still be drawn by a flat picture: a turned or rolled camera gets no glide, only the fade. */
const SKEW = 0.01;

export interface Projects { project(p: Vector3, out?: { x: number; y: number }): { x: number; y: number } }

export function coverPlace(rig: Projects, canvas: { left: number; top: number }): CoverPlace | null {
  const { x, y, z, w, unit } = COVER_ART;
  const at = rig.project(new Vector3(x, y, z), { x: 0, y: 0 }), right = rig.project(new Vector3(x + 1, y, z), { x: 0, y: 0 }), down = rig.project(new Vector3(x, y - 1, z), { x: 0, y: 0 });
  const k = right.x - at.x, lean = Math.max(Math.abs(right.y - at.y), Math.abs(down.x - at.x), Math.abs(down.y - at.y - k));
  return k > 0 && lean <= k * SKEW ? { x: canvas.left + at.x, y: canvas.top + at.y, w: k * unit * w } : null;
}

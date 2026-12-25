// The part of the figure's target the ascites pool's back sheet can reach, so a swaying pool draws only its own part of the organs again (organ-parts.ts).
// Its program moves every vertex (ascites-hull-glsl.ts), so three.js has no bounds for it: this is the same move, at the corners of the water's box.
import { Vector3, type Camera, type Matrix4, type Vector2 } from 'three';
import { UNITS_PER_SCENE } from '../figure-frame.ts';
import { Around } from '../organs/pool-region.ts';
import type { Region } from '../twin/region.ts';
import { CLIMB_PX, SAG_PX } from './ascites-pool.ts';
import { HULL } from './ascites-hull.ts';

/** The pool's lift grows by at most this where the figure is small (ascites-pool.ts rippleBoost). */
const BOOST = 5;
/** The wall climb, the curl and the sag are CSS pixels where the water lies: this much more at the sheet's nearest depth. */
const NEARER = 1.3;
const p = new Vector3();
/** What the sheet's program reads. `box`: the water as laid (scene units: left, bottom, right, top). */
export interface Sheet {
  box: ArrayLike<number>;
  uTf: { value: number }; uTb: { value: number }; uRestEye: { value: Vector3 }; uAmp: { value: number }; uSlosh: { value: number }; uRes: { value: Vector2 };
}
export function sheetRegion(s: Sheet, world: Matrix4, cam: Camera, tw: number, th: number): Region {
  const lift = BOOST * (s.uAmp.value + Math.abs(s.uSlosh.value)) / UNITS_PER_SCENE, eye = s.uRestEye.value, all = new Around();
  for (let i = 0; i < 8; i++) {
    const z = i & 4 ? HULL.MID + s.uTf.value : HULL.MID - s.uTb.value, k = (eye.z - z) / (eye.z - HULL.MID);
    const x = s.box[i & 1 ? 2 : 0]!, y = i & 2 ? s.box[3]! + lift : s.box[1]! - lift;
    all.add(p.set(eye.x + (x - eye.x) * k, eye.y + (y - eye.y) * k, z).applyMatrix4(world), cam);
  }
  return all.region(tw, th, 4, 4 + (2 * CLIMB_PX + SAG_PX) * NEARER * th / Math.max(1, s.uRes.value.y));
}

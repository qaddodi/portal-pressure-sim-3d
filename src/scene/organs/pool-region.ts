// The part of the figure's target a running bleed changes in every frame: the pool's ripples and the wall opened along the stream (organ-shader.ts poolLand, poolRun).
// The rest of the organs stand while it runs (organ-parts.ts), so a bleeding slide draws only this part of them again.
import { type Camera, Vector3, type Vector2, type Vector4 } from 'three';
import type { CelObject } from '../materials/cel.ts';
import type { Region } from '../twin/region.ts';
import { x3, y3 } from '../figure-frame.ts';
import { poolReach } from './pool-level.ts';

/** Device pixels round the region. */
const PAD = 4;
/** The stream's depths, which the stomach's own box need not hold: it starts on the vein, in front of the wall. */
const STREAM_BACK = -0.1, STREAM_FRONT = 0.36;
const v = new Vector3();
interface Organs { readonly byId: ReadonlyMap<string, CelObject>; readonly poolShown: number }

/** The region of a `tw` x `th` target, in its pixels from the bottom left. Null when there is no blood in the stomach; the whole target when a corner has no place on the screen. */
export function poolRegion(organs: Organs, site: 'VAR' | 'GV', cam: Camera, tw: number, th: number): Region | null {
  const u = organs.byId.get('stomach')?.toon.uniforms;
  if (!u || !((u.poolA!.value as Vector4).z > 0 || (u.poolLand!.value as Vector4).z > 0 || (u.poolWin!.value as Vector2).y > 0)) return null;
  const reach = poolReach(site, organs.poolShown), from = x3(reach.from), top = y3(reach.top);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const id of ['stomach', 'duodenum']) {   // (the two that wear the pool: organ-art.ts gutLook)
    const m = organs.byId.get(id)?.toonMesh;
    if (!m) continue;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const b = m.geometry.boundingBox!;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? b.max.x : Math.max(b.min.x, from), i & 2 ? Math.min(b.max.y, top) : b.min.y, i & 4 ? Math.max(b.max.z, STREAM_FRONT) : Math.min(b.min.z, STREAM_BACK));
      v.applyMatrix4(m.matrixWorld).project(cam);
      if (!(Math.abs(v.z) < 1)) return { x: 0, y: 0, w: tw, h: th };
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
  }
  const lo = (n: number, full: number): number => Math.min(full, Math.max(0, Math.floor((n * 0.5 + 0.5) * full) - PAD));
  const hi = (n: number, full: number): number => Math.min(full, Math.max(0, Math.ceil((n * 0.5 + 0.5) * full) + PAD));
  const x = lo(x0, tw), y = lo(y0, th);
  return { x, y, w: hi(x1, tw) - x, h: hi(y1, th) - y };
}

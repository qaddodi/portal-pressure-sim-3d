// Which part of the plate the screen shows (the one use of three in strand-detail.ts, kept apart so the plate worker's graph carries none).
import { Plane, Ray, Vector3 } from 'three';
import type { Camera, Object3D } from 'three';
import type { UvRect } from './strand-detail.ts';

/** The plate's uv (v from the top) of the screen's corners and edge middles, on the plate's plane: the rectangle that holds what the screen shows of it. Null when the plane is not in view. */
export function visibleUvRect(camera: Camera, plate: Object3D, side: number): UvRect | null {
  plate.updateWorldMatrix(true, false);
  camera.updateMatrixWorld();
  const origin = new Vector3().setFromMatrixPosition(plate.matrixWorld);
  const normal = new Vector3(0, 0, 1).transformDirection(plate.matrixWorld);
  const plane = new Plane().setFromNormalAndCoplanarPoint(normal, origin);
  const eye = new Vector3().setFromMatrixPosition(camera.matrixWorld), inv = plate.matrixWorld.clone().invert();
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, seen = 0;
  const pt = new Vector3(), hit = new Vector3();
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) {
    pt.set(x, y, 0.5).unproject(camera);
    const ray = new Ray(eye, pt.sub(eye).normalize());
    if (!ray.intersectPlane(plane, hit)) continue;
    hit.applyMatrix4(inv);
    const u = hit.x / side + 0.5, v = 0.5 - hit.y / side;
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); seen++;
  }
  if (seen < 5 || !(u1 > u0) || !(v1 > v0)) return null;
  return { u0: Math.max(0, u0), u1: Math.min(1, u1), v0: Math.max(0, v0), v1: Math.min(1, v1) };
}

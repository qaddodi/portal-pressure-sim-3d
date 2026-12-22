// Where an arm's sampled axis stands on the screen. Apart from fine-axis.ts, which the weld worker loads: three stays out of its bundle.
import { Matrix4, Vector4, type Camera } from 'three';
import { FINE } from './fine-axis.ts';

const MVP = new Matrix4(), AT = new Vector4();
/** Where the points of the first `arms` axes stand on the screen, in device px, two to a vector, and the row that gives a point's clip w. */
export function projectAxes(fine: readonly Vector4[], arms: number, world: Matrix4, camera: Camera, w: number, h: number, px: readonly Vector4[], row: Vector4): void {
  const e = MVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(world).elements;
  row.set(e[3]!, e[7]!, e[11]!, e[15]!);
  for (let k = 0; k < arms * FINE; k++) {
    const p = fine[k]!, q = AT.set(p.x, p.y, p.z, 1).applyMatrix4(MVP), x = (q.x / q.w * 0.5 + 0.5) * w, y = (q.y / q.w * 0.5 + 0.5) * h, o = px[k >> 1]!;
    if (k & 1) { o.z = x; o.w = y; } else { o.x = x; o.y = y; }
  }
}

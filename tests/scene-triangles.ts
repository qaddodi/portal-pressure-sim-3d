// The triangles a view sends and the triangles of them that face the camera, per pass (review 16 Dec, MESH-09: nothing capped the count, so an organ refined for the 6x zoom was drawn at every zoom and nobody saw). A node count over the real scene:
// each visible mesh of a layer, its draw range, and, from the vertices' screen places, how many triangles the material's side lets through. It draws nothing and needs no GPU.
import { Matrix4, Vector3, type Camera, type Mesh, type Object3D } from 'three';

export interface Count { draws: number; sent: number; facing: number }
/** The camera layers the figure is drawn in, by pass: the organs, the vessels, the organs' veil map and the back mask. */
export const PASSES = { organs: 0, vessels: 1, organMap: 3, backMask: 4 } as const;

/** What `layer` of `root` sends when seen through `cam`. `facing` counts what the material's side keeps (FrontSide the front faces, BackSide the back, DoubleSide both) among the triangles wholly in front of the eye. */
export function countLayer(root: Object3D, cam: Camera, layer: number): Count {
  const mask = cam.layers.mask; cam.layers.set(layer);
  const vp = new Matrix4().multiplyMatrices((cam as never as { projectionMatrix: Matrix4 }).projectionMatrix, cam.matrixWorldInverse);
  const mvp = new Matrix4(), v = new Vector3(), out: Count = { draws: 0, sent: 0, facing: 0 };
  const walk = (o: Object3D): void => {
    if (!o.visible) return;
    const m = o as Mesh;
    if (m.isMesh && o.layers.test(cam.layers) && m.geometry.getAttribute('position')) {
      const g = m.geometry, pos = g.getAttribute('position'), idx = g.index;
      const side = (m.material as { side: number }).side;   // 0 front, 1 back, 2 double
      const total = idx ? idx.count : pos.count;
      const first = g.drawRange.start, cnt = Math.max(0, Math.min(total - first, g.drawRange.count)) / 3 | 0;
      out.draws++; out.sent += cnt;
      mvp.multiplyMatrices(vp, o.matrixWorld);
      const e = mvp.elements, n = pos.count, sx = new Float32Array(n), sy = new Float32Array(n), ok = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), w = e[3]! * x + e[7]! * y + e[11]! * z + e[15]!;
        v.set(x, y, z).applyMatrix4(mvp); ok[i] = w > 0 ? 1 : 0; sx[i] = v.x; sy[i] = v.y;
      }
      for (let t = 0; t < cnt; t++) {
        const k = first + t * 3, a = idx ? idx.getX(k) : k, b = idx ? idx.getX(k + 1) : k + 1, c = idx ? idx.getX(k + 2) : k + 2;
        if (!ok[a] || !ok[b] || !ok[c]) continue;
        const area = (sx[b]! - sx[a]!) * (sy[c]! - sy[a]!) - (sy[b]! - sy[a]!) * (sx[c]! - sx[a]!);
        if (side === 0 ? area > 0 : side === 1 ? area < 0 : area !== 0) out.facing++;
      }
    }
    for (const c of o.children) walk(c);
  };
  walk(root); cam.layers.mask = mask;
  return out;
}

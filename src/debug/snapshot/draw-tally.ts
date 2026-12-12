// What one figure draw sent to the GPU, by object: each drawn object's triangles and draw calls, named by its place in the scene. A snapshot's commit draw is most of a slide's time on the
// software renderer (12 Dec: 1.55 M triangles, 125 calls, 700 to 900 ms), and the renderer's own count says only the total. Debug only: three calls `onBeforeRender` for each object it
// draws (after its culling and layer test), so a hook there sees exactly what was drawn; the hooks are put back when the tally is read.
import type { BufferGeometry, Group, InstancedMesh, Object3D } from 'three';

const nameOf = (o: Object3D): string => {
  const parts: string[] = [];
  for (let a: Object3D | null = o; a && parts.length < 3; a = a.parent) parts.unshift(a.name || a.type);
  return parts.join(' > ');
};
const trianglesOf = (o: Object3D, g: BufferGeometry | undefined, grp: Group | null): number => {
  // (an object drawn by a path of its own calls the hook with no geometry: counted as a call)
  if (!g?.attributes) return 0;
  let n = g.index ? g.index.count : (g.attributes.position?.count ?? 0);
  n = Math.min(n, g.drawRange.count);
  const span = (grp as { count?: number } | null)?.count;
  if (typeof span === 'number' && Number.isFinite(span)) n = Math.min(n, span);
  // (an instanced geometry's own count: InstancedBufferGeometry.instanceCount, Infinity when unset)
  const own = (g as { instanceCount?: number }).instanceCount;
  const inst = (o as InstancedMesh).isInstancedMesh ? (o as InstancedMesh).count : typeof own === 'number' && Number.isFinite(own) ? own : 1;
  return Math.floor(n / 3) * inst;
};

/** Starts counting what is drawn under `root`; the returned function puts the hooks back and says the `top` objects by triangles. */
export function tallyDraws(root: Object3D, top = 12): () => string {
  const by = new Map<string, { tris: number; calls: number }>();
  const kept: [Object3D, Object3D['onBeforeRender']][] = [];
  root.traverse((o) => {
    const was = o.onBeforeRender;
    kept.push([o, was]);
    o.onBeforeRender = function (this: Object3D, ...a: Parameters<Object3D['onBeforeRender']>): void {
      was.apply(this, a);
      // (the tally never breaks a draw: a count that cannot be made is left out)
      let tris = 0;
      try { tris = trianglesOf(this, a[3], a[5]); } catch { /* not counted */ }
      const k = nameOf(this), e = by.get(k) ?? { tris: 0, calls: 0 };
      e.tris += tris; e.calls++;
      by.set(k, e);
    };
  });
  return () => {
    for (const [o, was] of kept) o.onBeforeRender = was;
    const rows = [...by].sort((x, y) => y[1].tris - x[1].tris);
    const all = rows.reduce((s, [, e]) => s + e.tris, 0);
    return `${rows.length} objects drawn, ${all} triangles; most: ` + rows.slice(0, top).map(([k, e]) => `${k} ${e.tris} (${e.calls} call${e.calls > 1 ? 's' : ''})`).join('; ');
  };
}

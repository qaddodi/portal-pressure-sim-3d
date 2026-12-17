// The page's side of src/scene/math: a plain mesh laid in a real three.js geometry, with the very same arrays (nothing is copied or rounded again).
import { BufferAttribute, BufferGeometry } from 'three';
import type { MeshData } from './mesh-data.ts';

export function toBufferGeometry(m: MeshData): BufferGeometry {
  const g = new BufferGeometry();
  if (m.index) g.setIndex(new BufferAttribute(m.index.array, 1));
  for (const name of Object.keys(m.attributes)) { const a = m.attributes[name]!; g.setAttribute(name, new BufferAttribute(a.array, a.itemSize)); }
  return g;
}

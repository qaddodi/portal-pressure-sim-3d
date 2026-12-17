// The plate's three objects (blank texture, fan geometry, clip uniforms): the one use of three in plate.ts, kept apart so the workers' graph carries none.
import { BufferGeometry, DataTexture, Float32BufferAttribute, Vector2, Vector4 } from 'three';
import type { LobClipUniforms } from './plate.ts';

/** A clear 1 × 1 texture, so a sampler always has a value (no canvas: node, or a browser that gave none). */
export const blankTexture = (): DataTexture => { const t = new DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; };

/** A square plate `side` across, centred, cut along the twelve rays of the lobule's half-sixths (the hexagon's corners and the middles of its sides), so the Voronoi lobule's warp,
 *  affine inside each half-sixth (geometry.ts lobWarp), moves it exactly in the vertex shader; its uv is a plane's (0..1, v up), so a picture laid on it reads as on a plane. */
export function fanPlate(side: number): BufferGeometry {
  const h = side / 2, pos: number[] = [], uv: number[] = [];
  // (where the ray at angle a leaves the square)
  const hit = (a: number): [number, number] => { const c = Math.cos(a), s = Math.sin(a), t = h / Math.max(Math.abs(c), Math.abs(s)); return [c * t, s * t]; };
  const put = (x: number, y: number) => { pos.push(x, y, 0); uv.push(x / side + 0.5, y / side + 0.5); };
  for (let j = 0; j < 12; j++) {
    const a0 = (j * Math.PI) / 6, a1 = ((j + 1) * Math.PI) / 6, rim: [number, number][] = [hit(a0)];
    // (a square's corner between the two rays)
    for (const ca of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) if (ca > a0 + 1e-9 && ca < a1 - 1e-9) rim.push(hit(ca));
    rim.push(hit(a1));
    for (let k = 0; k + 1 < rim.length; k++) { put(0, 0); put(rim[k]![0], rim[k]![1]); put(rim[k + 1]![0], rim[k + 1]![1]); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  return g;
}

/** A clip that leaves everything (no unit shown). */
export const lobClipUniforms = (): LobClipUniforms => ({
  uClipA: { value: Array.from({ length: 6 }, () => new Vector2()) }, uClipB: { value: Array.from({ length: 6 }, () => new Vector2()) }, uClipN: { value: new Vector4() },
});

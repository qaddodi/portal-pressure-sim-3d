// What a scene let go of is let go on the GPU too (audit 10 Dec, P1 "10+ dispose leaks"). Each part's dispose() named its own geometries,
// materials and textures by hand, and every list missed some: a split orbit's twin left about 170 of them (139 geometries, the gut's depth
// passes, the glow masks, the dew, the circuit's plate) on every slide it was left. The root cause is a hand list that has to keep up with every
// part; so after the parts have let go, the scene's own graph is walked and whatever it holds that no other live scene holds is disposed.
// Shared things (the page's textures, a geometry two figures draw) are kept by asking every live scene what it holds; a render target's texture, colour
// or depth, is never touched (its target owns it), and three uploads a disposed geometry, material or data texture again if one is ever drawn later.
import type { Object3D, Texture } from 'three';
import { targetTexture } from '../materials/target-texture.ts';

/** What a scene shows of itself to the sweep: the roots of its graph. */
export interface Swept { readonly uploadRoots: Object3D[] }
// (held weakly: a scene dropped without a dispose, as the tests do, is not kept alive by this list)
const live = new WeakMap<Swept, WeakRef<Swept>>();
const refs = new Set<WeakRef<Swept>>();
/** A scene is counted from its construction until its dispose. */
export const liveScene = (s: Swept): void => { const r = new WeakRef(s); refs.add(r); live.set(s, r); };

interface Disposable { dispose(): void }
export type Held = Disposable & { readonly isTexture?: boolean; readonly isRenderTargetTexture?: boolean };

function texturesIn(v: unknown, into: Set<Held>): void {
  if (!v || typeof v !== 'object') return;
  if (Array.isArray(v)) { for (const x of v) texturesIn(x, into); return; }
  const t = v as Partial<Texture>;
  if (t.isTexture && !targetTexture(t)) into.add(t as Texture);
}
interface Drawn { geometry?: Disposable; material?: Disposable | Disposable[] }
interface WithUniforms { uniforms?: Record<string, { value?: unknown } | undefined>; map?: unknown; alphaMap?: unknown }

/** Every geometry, material and texture the graph under `roots` holds. */
export function heldBy(roots: readonly Object3D[]): Set<Held> {
  const out = new Set<Held>();
  for (const r of roots) r.traverse((o) => {
    const d = o as Object3D & Drawn;
    if (d.geometry) out.add(d.geometry);
    const ms = d.material === undefined ? [] : Array.isArray(d.material) ? d.material : [d.material];
    for (const m of ms) {
      out.add(m);
      const w = m as Disposable & WithUniforms;
      for (const u of Object.values(w.uniforms ?? {})) texturesIn(u?.value, out);
      texturesIn(w.map, out); texturesIn(w.alphaMap, out);
    }
  });
  return out;
}

/** `s` is let go: what its graph held (`mine`, read BEFORE its parts let go, since a part's dispose may take its meshes off the graph and leave their
 *  geometry: the sutures did) and no other live scene holds is disposed. Returns how many were. */
export function sweepScene(s: Swept, mine: Set<Held> = heldBy(s.uploadRoots)): number {
  const me = live.get(s);
  if (me) refs.delete(me);
  live.delete(s);
  if (!mine.size) return 0;
  for (const r of [...refs]) {
    const o = r.deref();
    if (!o) { refs.delete(r); continue; }
    for (const x of heldBy(o.uploadRoots)) mine.delete(x);
  }
  for (const x of mine) x.dispose();
  return mine.size;
}

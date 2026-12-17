// The layer pass, the one value use of three in compositor.ts, kept out so the workers' graph (anatomy/source.ts reads the occlusion table) has none.
import { Scene, type Camera, type Material, type Object3D, type WebGLRenderer } from 'three';
import { LayerIndex, visibleChain } from './compositor.ts';

/** Draws a layer's list from a holder scene (see the file's head): the holder's `background` and `overrideMaterial` are the pass's own. */
export class LayerPass {
  private readonly holder = new Scene();
  private readonly index: LayerIndex;
  constructor(index: LayerIndex) {
    this.index = index;
    this.holder.matrixWorldAutoUpdate = false;   // (the objects' matrices are the scene's: the caller updated it)
    this.holder.matrixAutoUpdate = false;
  }

  /** The objects `render` would draw for a camera on `mask`'s layers (tests). */
  listFor(mask: number): Object3D[] { return this.index.forMask(mask).filter(visibleChain); }

  render(gl: Pick<WebGLRenderer, 'render'>, cam: Camera, mask: number, override: Material | null = null): void {
    const kids = this.holder.children as Object3D[];
    kids.length = 0;
    for (const o of this.index.forMask(mask)) if (visibleChain(o)) kids.push(o);
    this.holder.overrideMaterial = override;
    try { gl.render(this.holder, cam); } finally { kids.length = 0; this.holder.overrideMaterial = null; }
  }
}

/** The index and pass of a scene, made the first time they are asked for. */
const lists = new WeakMap<Object3D, { index: LayerIndex; pass: LayerPass }>();
export function layerListsOf(scene: Object3D): { index: LayerIndex; pass: LayerPass } {
  let l = lists.get(scene);
  if (!l) { const index = new LayerIndex(scene); l = { index, pass: new LayerPass(index) }; lists.set(scene, l); }
  return l;
}

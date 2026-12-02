// The camera layers of the two passes the scene draws (scene.ts render): layer 0 the organs and the body, then, over the cleared depth, VESSEL_LAYER: the vessels and everything in them (the catheters, the
// stents, the Tests devices, the varices). A device left on layer 0 is drawn BEFORE the vessels and the vessels, drawing after it, cover it (a catheter "behind" its vein, a stent with no mesh in it).
import { Scene, type Camera, type Material, type Object3D, type WebGLRenderer } from 'three';

// ONE REGISTRY, ONE NUMBER PER LAYER (owner, 26 Nov: "when I click on the tips, the whole figure is glowing").
// ROOT CAUSE: the vessels' glow mask pass and the organ veil's map each took layer 3 (and the organs' glow mask and the veil's
// "behind" mask each took 4), so every organ's fill, which sits on the veil's layers, was drawn into the glow's mask
// the moment any vessel was lit: every organ got a halo. Every camera layer is made here and nowhere else,
// and tests/camera-layers.test.ts holds them all different.
export const VESSEL_LAYER = 1;
/** The camera layer nothing is drawn from: the cava's solid mesh, kept only to be picked. */
export const FAINT_ONLY_LAYER = 2;
/** Puts an object and everything under it on the vessels' pass. Call it for whatever is added after the scene was built (a catheter made when its procedure first plays). */
export function inVesselPass<T extends Object3D>(o: T): T { o.traverse((c) => c.layers.set(VESSEL_LAYER)); return o; }

/** The organ veil's camera layers (organ-veil/): the organs' fills (and the gut's depth pass) are ALSO drawn into a map half the figure's size, which the vessels read to know what lies in front of them; the organs that let others show through
 *  them (kidney, spleen, caudate: the ones behind) are drawn flat into a mask. Nothing else is on these layers, and no pass of the figure draws them. */
export const ORGAN_MAP_LAYER = 3;
export const ORGAN_BACK_LAYER = 4;

/** The camera layer the vessels' glow mask pass draws (the vessels' glow meshes live on it and nowhere else; the figure's own passes never draw it). */
export const GLOW_LAYER = 5;
/** The camera layer of a tapped or pinned ORGAN's glow mask (organs/glow-mask.ts): its own pass and textures, so the vessels' glow and the organs' never paint each other's. */
export const ORGAN_GLOW_LAYER = 6;

/** Every named camera layer (the figure's own, layer 0, is the default and is not listed): all different, so a pass that draws one can never draw another's objects. */
export const CAMERA_LAYERS = { VESSEL_LAYER, FAINT_ONLY_LAYER, ORGAN_MAP_LAYER, ORGAN_BACK_LAYER, GLOW_LAYER, ORGAN_GLOW_LAYER } as const;

// Per-layer render lists (GFX-12, review of 2 Dec 2026). The figure's mask passes (the organ veil's map and back mask, the organ glow's mask, the vessels' glow mask) each
// draw a handful of meshes on a camera layer
// of their own, but `gl.render(scene, camera)` walks the whole graph (about 1,100 objects) to find them, and so did the veil's cache key: six walks a frame for a few dozen meshes.
//
// `LayerIndex` lists, once, the renderable objects on the mask layers (the figure's own passes, layers 0 and 1, draw nearly everything and keep walking the scene), and is
// rebuilt only when the graph's shape
// changes: every object it has seen tells its parent's `childadded` / `childremoved` events here. `LayerPass` draws such a list: a holder scene whose `children` array is
// filled with the list's objects (not
// `add`ed: they keep their parents, so their world matrices stay what the scene's own update made them) and handed to `gl.render`. An object whose ancestor is hidden is
// left out, as the walk would leave it.
// A camera layer enabled or disabled on an object AFTER the index has seen it is noticed too: the index keeps the layer mask each renderable had when it was listed and compares them
// (an integer each, about 1,100 of them) at every ask, so a change rebuilds the lists on that ask; three's `Layers` has no event to hook, so a compare is the way
// (tests/layer-index.test.ts holds the index equal to a full walk across the scene's states, layer changes included).
/** The camera layers the index lists: the ones only a mask pass draws. */
export const MASK_LAYERS: readonly number[] = [ORGAN_MAP_LAYER, ORGAN_BACK_LAYER, GLOW_LAYER, ORGAN_GLOW_LAYER];
const MASK_BITS = MASK_LAYERS.reduce((m, l) => m | (1 << l), 0);

interface Renderable extends Object3D { isMesh?: boolean; isLine?: boolean; isPoints?: boolean; isSprite?: boolean }
const renderable = (o: Object3D): boolean => { const r = o as Renderable; return !!(r.isMesh || r.isLine || r.isPoints || r.isSprite); };

/** True when `o` and every ancestor are visible: what `traverseVisible` and the renderer's walk require of an object. */
export function visibleChain(o: Object3D): boolean {
  for (let p: Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

export class LayerIndex {
  private all: Renderable[] = [];
  /** Every renderable of the graph and the layer mask it had when the lists were built: a mask that differs now means a layer was changed since. */
  private seen: Renderable[] = [];
  private seenMasks: number[] = [];
  private byMask = new Map<number, Renderable[]>();
  private stale = true;
  private readonly watched = new WeakSet<Object3D>();
  /** How many times the graph was walked to build the lists (tests, ?perf): a still scene is walked once. */
  builds = 0;
  private readonly dirty = (): void => { this.stale = true; };

  private readonly root: Object3D;
  constructor(root: Object3D) { this.root = root; }

  private rebuild(): void {
    this.builds++;
    this.all = []; this.byMask.clear(); this.seen = []; this.seenMasks = [];
    this.root.traverse((o) => {
      if (renderable(o)) { this.seen.push(o as Renderable); this.seenMasks.push(o.layers.mask); }
      if (!this.watched.has(o)) { this.watched.add(o); o.addEventListener('childadded', this.dirty); o.addEventListener('childremoved', this.dirty); }
      if ((o.layers.mask & MASK_BITS) !== 0 && renderable(o)) this.all.push(o as Renderable);
    });
    this.stale = false;
  }

  /** True when some renderable's layer mask is not what it was when the lists were built (a layer enabled or disabled since). */
  private layersMoved(): boolean {
    const seen = this.seen, masks = this.seenMasks;
    for (let i = 0; i < seen.length; i++) if (seen[i]!.layers.mask !== masks[i]) return true;
    return false;
  }

  /** The renderable objects on any layer of `mask` (a mask of the mask layers), in the walk's order, visible or not: the caller keeps what `visibleChain` allows. */
  forMask(mask: number): readonly Object3D[] {
    if (!this.stale) this.stale = this.layersMoved();
    if (this.stale) this.rebuild();
    let l = this.byMask.get(mask);
    if (!l) { l = this.all.filter((o) => (o.layers.mask & mask) !== 0); this.byMask.set(mask, l); }
    return l;
  }
}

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

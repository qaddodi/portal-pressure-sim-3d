// The textures the Lobule's worker pictures are laid in: a retired plate or strands texture keeps its GPU room for the next picture, and a picture held as bytes lets them go once sent.
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, Texture } from 'three';
import { bytesTexture, hasBytes, layIn, roomOf, type Pic } from '../materials/warm.ts';

/** A picture held as bytes lets them go once the graphics chip has them (three's onUpdate, after the last band): the page held a second copy of 84 MB while the Lobule was up.
 *  A lost context therefore paints it again (lobule3d.ts contextRestored), as the zoom window does (strand-detail-layer.ts). */
function freeOnceSent(t: Texture, pic: Pic): void {
  t.onUpdate = () => { pic.close(); t.mipmaps = []; };
}

export class PlateTextures {
  /** Retired plate and strand textures, one each, their GPU storage kept (GFX-04 let them go: the next plate's room, texStorage2D 4096 x 2048 with its levels, made again each time). */
  private readonly pool = new Map<string, Texture>();
  private readonly own: () => Texture | null;
  /** `own`: the page's own canvas texture, whose canvas is never closed (it stays for a page with no worker). */
  constructor(own: () => Texture | null) { this.own = own; }
  /** The texture a plate or strands picture is laid in, and the picture laid in it: a kept one of the same size and kind when there is one (its GPU room is there), else a new one. */
  plate(name: string, pic?: Pic): Texture {
    const kept = this.pool.get(name);
    let t: Texture;
    if (kept && pic && kept.userData.room === roomOf(pic)) { this.pool.delete(name); t = kept; }
    else if (pic && hasBytes(pic)) t = bytesTexture(pic);
    else { t = new Texture(); t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; }
    t.name = name; t.flipY = false; t.premultiplyAlpha = false; t.magFilter = LinearFilter; t.anisotropy = 4;
    // (the room is noted while the bytes are there: once sent they are gone)
    if (pic) { t.userData.room = roomOf(pic); layIn(t, pic); if (hasBytes(pic)) freeOnceSent(t, pic); }
    return t;
  }
  /** The strands' arrival times (strands.ts): no mips, a linear filter (as the collagen's own times). */
  times(img: Pic | HTMLCanvasElement): Texture {
    const isCanvas = typeof HTMLCanvasElement !== 'undefined' && img instanceof HTMLCanvasElement;
    // (the worker's times are bytes, already in the GPU's row order: a DataTexture, sent in bands like the plate, materials/warm.ts)
    const bytes = !isCanvas && hasBytes(img as Pic), t = isCanvas ? new CanvasTexture(img) : bytes ? bytesTexture(img as Pic) : new Texture(img);
    if (bytes) { layIn(t, img as Pic); freeOnceSent(t, img as Pic); }
    t.name = 'lobule strand times'; t.flipY = isCanvas; t.generateMipmaps = false; t.minFilter = LinearFilter; t.magFilter = LinearFilter; t.needsUpdate = true;
    return t;
  }
  /** A texture no longer shown keeps its GPU room for the next picture: about 65 MB while the Lobule is up (his 4 Dec "do all 3"), let go with the rasters.
   *  Three allocates only for a source it has not sent before (WebGLTextures allocateMemory), so the next picture goes by bands into the room that is there. */
  retire(t: Texture | null): void {
    if (!t) return;
    const img = t.image as Pic | null;
    if (t === this.own() || !img || typeof img.close !== 'function' || (t.name !== 'lobule plate' && t.name !== 'lobule strands')) { this.letGo(t); return; }
    const was = this.pool.get(t.name);
    if (was && was !== t) this.letGo(was);
    img.close(); t.image = null; t.mipmaps = [];
    this.pool.set(t.name, t);
  }
  /** A plate texture no longer shown: its GPU memory goes, and the picture it was made from is closed (the page's own canvas texture is only unloaded). */
  letGo(t: Texture | null): void {
    if (!t) return;
    t.dispose();
    const img = t.image as { close?: () => void } | null;
    if (t !== this.own() && img && typeof img.close === 'function') { img.close(); t.image = null; t.mipmaps = []; }
  }
  empty(): void { for (const t of this.pool.values()) t.dispose(); this.pool.clear(); }
}

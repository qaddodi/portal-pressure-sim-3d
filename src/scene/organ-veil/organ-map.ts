// The organ map (organ-veil/config.ts says what for). Before the figure's first pass the scene draws the organs' fills once more into a texture HALF the figure's size (their colour over the page, their coverage in alpha, and their depth in a
// depth texture): the vessels' shaders read it to find how deep behind an organ's front surface they lie, and what the organ looks like there. The organs behind (kidney, spleen, caudate) are drawn flat into a second, smaller mask which the
// organs in front read to let them show. Nothing here is drawn when the switch is off or both strengths are zero (a still, zoomed-in figure costs nothing).
import { Color, DepthStencilFormat, DepthTexture, LinearFilter, MeshBasicMaterial, DoubleSide, NearestFilter, UnsignedByteType, UnsignedInt248Type, WebGLRenderTarget, type Camera, type Scene, type WebGLRenderer } from 'three';
import { ORGAN_VEIL_U, resetOrganVeil } from './uniforms.ts';
import { sceneKey } from './scene-key.ts';
import { ORGAN_BACK_LAYER, ORGAN_MAP_LAYER } from '../compositor.ts';
import type { POOL_UNIFORMS } from '../organs/organ-art.ts';
import { layerListsOf } from '../layer-pass.ts';

/** The plain white every organ is drawn with into the back mask. Exported so the warm-up compiles its program under the splash
 *  (materials/warm.ts passMaterials): it linked at the first organ-map draw, 11 to 14 ms on a phone. */
export const organMapMaterial = new MeshBasicMaterial({ color: 0xffffff, side: DoubleSide, fog: false });
const tmp = new Color(), c0 = new Color();

/** The two targets the map is drawn into, `w` x `h`. The warm-up makes them 1 x 1 so the GPU's pipelines for the organs' draws into targets of this kind are built before the first map. */
export function organMapTargets(w: number, h: number): { map: WebGLRenderTarget; back: WebGLRenderTarget } {
  const dep = new DepthTexture(w, h, UnsignedInt248Type, undefined, undefined, undefined, NearestFilter, NearestFilter, undefined, DepthStencilFormat);
  const map = new WebGLRenderTarget(w, h, {
    depthBuffer: true, stencilBuffer: true, depthTexture: dep, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false, type: UnsignedByteType });
  const back = new WebGLRenderTarget(w, h, { depthBuffer: true, stencilBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false, type: UnsignedByteType });
  return { map, back };
}

/** Whether the camera moves (Stage sets it): the map is a quarter of the figure then and half at rest (his yes to the mock, 19 Dec, docs/decisions.md). */
export const MAP_MOTION = { moving: false };
/** The map's side for a figure side of `full` device px. */
export const mapSide = (full: number): number => Math.max(2, Math.ceil(full / (MAP_MOTION.moving ? 4 : 2)));

const disposeTargets = (t: { map: WebGLRenderTarget; back: WebGLRenderTarget }): void => { t.map.depthTexture?.dispose(); t.map.dispose(); t.back.dispose(); };

// (the stomach pool's level, ripple and stream opening move on every frame of a bleed and do not show in what veils the vessels: they alone draw no map, KEEP_MAX does)
const POOL_MOVING: ReadonlySet<string> = new Set(['poolA', 'poolLand', 'poolRun'] satisfies readonly (typeof POOL_UNIFORMS)[number][]);

export class OrganMap {
  private map: WebGLRenderTarget | null = null;
  private back: WebGLRenderTarget | null = null;
  private w = 0; private h = 0;
  // (the other size's targets, kept: a move takes the quarter map and rest the half one, and a fresh target each gesture would allocate on its first frame)
  private spare: { map: WebGLRenderTarget; back: WebGLRenderTarget; w: number; h: number } | null = null;
  // What the maps were last drawn from (scene-key.ts). The maps depend only on the organs, the camera and the size, so while the key
  // stands still they are kept, not drawn again: a figure at rest draws the four big organ meshes twice fewer times a frame.
  // One draw per key settles it: render sets ovlP.x and seeP.x to 0 while it draws, so neither map pass reads the other's texture
  // (glsl.ts early-outs at 0), whatever the order. The back mask is still drawn first.
  private key = NaN; private drawn = 0; private kept = 0;
  /** Draws made, frames that kept the maps, and frames the key could not be made for (?perf). */
  readonly stats = { drawn: 0, kept: 0, unkeyed: 0 };
  /** The most frames in a row the maps are kept: the key is generic, but a picture that never refreshes is a bug nobody could see, so one frame in KEEP_MAX draws anyway. */
  static readonly KEEP_MAX = 60;

  private ensure(w: number, h: number): void {
    if (this.map && this.w === w && this.h === h) return;
    const sp = this.spare, t = sp && sp.w === w && sp.h === h ? sp : organMapTargets(w, h);
    if (sp && t !== sp) disposeTargets(sp);
    this.spare = this.map && this.back ? { map: this.map, back: this.back, w: this.w, h: this.h } : null;
    this.key = NaN; this.drawn = 0;
    this.w = w; this.h = h;
    this.map = t.map; this.back = t.back;
  }

  /** Whether the shared uniforms read this map's targets now. */
  private owns(): boolean { return !!this.map && ORGAN_VEIL_U.tOrgCol.value === this.map.texture; }
  // The uniforms are one set for every scene (uniforms.ts): the scene that draws a map puts its own targets in them on every draw, kept or not,
  // so another scene's dispose or map can never leave the figure reading a texture it did not draw (a split twin's reset printed the veil off).
  private bind(): void {
    if (!this.map || !this.back) return;
    ORGAN_VEIL_U.tOrgCol.value = this.map.texture; ORGAN_VEIL_U.tOrgDep.value = this.map.depthTexture!; ORGAN_VEIL_U.tSeeMask.value = this.back.texture;
  }

  /** Draws what `want` asks for from `cam`, for a figure target of `fullW` x `fullH` device px: `veil` the colour and depth map, `see` the mask of the organs behind. The caller's render target, layers and clear state are put back;
   *  the caller has updated the scene's matrices this frame. */
  render(gl: WebGLRenderer, cam: Camera, scene: Scene, fullW: number, fullH: number, want: { veil: boolean; see: boolean }): void {
    if (!want.veil && !want.see) { this.key = NaN; return; }
    this.ensure(mapSide(fullW), mapSide(fullH));
    this.bind();
    // (the clear colour is part of the picture: the page's background under the organs' colour)
    const cc = gl.getClearColor(tmp);
    // (the scene's matrices are the frame's: the figure's render updated them once before this, 12-prong review P10-04)
    // (the maps draw a few meshes on layers of their own: the layer lists find them without walking the whole scene, compositor.ts)
    const lists = layerListsOf(scene), mapMask = (1 << ORGAN_MAP_LAYER) | (1 << ORGAN_BACK_LAYER);
    const key = sceneKey(scene, cam, mapMask, fullW, fullH, [+want.veil, +want.see, cc.r, cc.g, cc.b, gl.getClearAlpha()], lists.index.forMask(mapMask), POOL_MOVING);
    if (Number.isNaN(key)) { this.stats.unkeyed++; this.key = NaN; this.drawn = 0; }
    else if (key !== this.key) { this.key = key; this.drawn = 0; this.kept = 0; }
    if (this.drawn >= 1 && this.kept < OrganMap.KEEP_MAX) { this.kept++; this.stats.kept++; return; }
    this.drawn++; this.kept = 0; this.stats.drawn++;
    const rt0 = gl.getRenderTarget(), mask = cam.layers.mask, ac = gl.autoClear, a0 = gl.getClearAlpha();
    c0.copy(cc);
    // (the maps are drawn with the veil and the show-through OFF, so neither pass reads the other's texture and one draw per key is the settled picture:
    // held here, whatever the caller left in the uniforms; render.ts gives them their strength after)
    ORGAN_VEIL_U.ovlP.value.x = 0; ORGAN_VEIL_U.seeP.value.x = 0;
    gl.autoClear = true;
    if (want.see && this.back) {
      gl.setRenderTarget(this.back); gl.setClearColor(0x000000, 0);
      cam.layers.set(ORGAN_BACK_LAYER);
      lists.pass.render(gl, cam, 1 << ORGAN_BACK_LAYER, organMapMaterial);
    }
    if (want.veil && this.map) {
      gl.setRenderTarget(this.map); gl.setClearColor(c0, 0);
      cam.layers.set(ORGAN_MAP_LAYER);
      lists.pass.render(gl, cam, 1 << ORGAN_MAP_LAYER);
    }
    cam.layers.mask = mask; gl.autoClear = ac; gl.setClearColor(c0, a0); gl.setRenderTarget(rt0);
  }

  /** Its targets let go; the shared uniforms go back to the placeholders only when they read this map (a scene that never drew one leaves the page's alone). */
  dispose(): void {
    const mine = this.owns();
    if (this.map && this.back) disposeTargets({ map: this.map, back: this.back });
    if (this.spare) disposeTargets(this.spare);
    this.map = null; this.back = null; this.spare = null;
    if (mine) resetOrganVeil();
  }
}

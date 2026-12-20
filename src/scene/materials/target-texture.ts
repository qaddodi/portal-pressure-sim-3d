// A render target's texture, colour or depth, is its target's: drawn into, never sent as a picture or swept by a scene that only reads it.
// three flags only the colour ones isRenderTargetTexture; a depth texture carries `renderTarget` (a split twin's sweep deleted the page's organ-map depth).
import type { Texture } from 'three';

/** Whether `t` belongs to a render target (its colour or its depth). */
export const targetTexture = (t: Partial<Texture> & { isDepthTexture?: boolean }): boolean => !!(t.isRenderTargetTexture || t.renderTarget || t.isDepthTexture);

// The static renderer's capture framebuffer (docs/snapshot.md, "Static method"): one buffer at one FIXED size, made once and reused for every slide of a batch, so a bulk capture never
// allocates (and never loses to the browser's canvas limits, or to a slow garbage collection) per slide. Pure of the page: the caller says how to make a buffer (`make`), a Node test counts.
import { captureScale } from '../../../ui/capture/capture-model.ts';

/** The one size of a batch: CSS box, pixel ratio and the pixel size they give. `key` names it, so two equal sizes are one buffer. */
export interface ShotSize { cssW: number; cssH: number; dpr: number; w: number; h: number; key: string }

/** The size every picture of a batch takes, deterministic: the CSS box is rounded to whole px, the ratio is clamped to [1, `dpr`] and to the device's limits (captureScale), then to a
 *  quarter step, so the same screen and the same device always give the same size (a fractional zoom or a 1.99 vs 2 report does not make a second buffer). Zero for a box with no area. */
export function fixedShotSize(cssW: number, cssH: number, dpr: number, limits?: { maxSide?: number; maxPixels?: number }): ShotSize {
  const cw = Math.max(0, Math.round(Number.isFinite(cssW) ? cssW : 0)), ch = Math.max(0, Math.round(Number.isFinite(cssH) ? cssH : 0));
  if (cw === 0 || ch === 0) return { cssW: cw, cssH: ch, dpr: 1, w: 0, h: 0, key: `${cw}x${ch}@1` };
  const s = captureScale({ w: cw, h: ch }, Number.isFinite(dpr) ? dpr : 1, limits?.maxSide, limits?.maxPixels);
  let r = Math.floor(s * 4 + 1e-6) / 4;
  r = Math.max(1, r);
  const w = Math.max(1, Math.round(cw * r)), h = Math.max(1, Math.round(ch * r));
  return { cssW: cw, cssH: ch, dpr: r, w, h, key: `${cw}x${ch}@${r}` };
}

export interface FramebufferPool<T> {
  /** The buffer for this size: the same object for every call with the same size key; a new one (the old one let go) only when the key changes. */
  get(size: ShotSize): T;
  /** How many buffers were made so far (1 for a whole batch at one size). */
  readonly allocations: number;
  /** The size now held, or null before the first `get` or after `release`. */
  readonly size: ShotSize | null;
  /** Let the buffer go (a batch ended): the next `get` makes one. */
  release(): void;
}

/** `make(w, h)` builds a buffer of that pixel size; `drop` (optional) frees one that is replaced or released (a canvas is set to 0 x 0). */
export function createFramebufferPool<T>(make: (w: number, h: number) => T, drop?: (buf: T) => void): FramebufferPool<T> {
  let buf: T | null = null, held: ShotSize | null = null, made = 0;
  return {
    get(size) {
      if (buf !== null && held && held.key === size.key) return buf;
      if (buf !== null) drop?.(buf);
      buf = make(size.w, size.h); held = size; made++;
      return buf;
    },
    get allocations() { return made; },
    get size() { return held; },
    release() { if (buf !== null) drop?.(buf); buf = null; held = null; },
  };
}

/** The page canvas a static batch reuses (the figure and the cards/labels layer composited on it). Each shot's small contact-sheet copy is NOT pooled: the sheet keeps those until it is laid out. */
export interface ShotPools {
  size: ShotSize; page: FramebufferPool<HTMLCanvasElement>;
  /** the second page canvas: the shots take the two in turn, so a shot draws at once while the encoder is still copying the one before it (capture-shot.ts) */
  alt: FramebufferPool<HTMLCanvasElement>;
}

/** The pools of one batch on real canvases. Needs a page (`document`); a Node test passes its own `canvas` factory. */
export function createShotPools(size: ShotSize, canvas: () => HTMLCanvasElement = () => document.createElement('canvas')): ShotPools {
  const mk = (w: number, h: number): HTMLCanvasElement => { const c = canvas(); c.width = w; c.height = h; return c; };
  const drop = (c: HTMLCanvasElement): void => { c.width = 0; c.height = 0; };
  return { size, page: createFramebufferPool(mk, drop), alt: createFramebufferPool(mk, drop) };
}

/** The key a page canvas of this pixel size is pooled under (the size the draw came out at, which equals the batch's fixed size while the viewport holds still). */
export const pageSizeOf = (w: number, h: number, base: ShotSize): ShotSize => (w === base.w && h === base.h ? base : { ...base, w, h, key: `${w}x${h}` });

import type { WebGLRenderer } from 'three';
// One still picture of the figure at a scale of its own, for Copy / Save figure (ui/shell/figure-image-dom.ts). Stage binds the function that draws it (it owns the renderer); nothing here draws.
export interface Shot {
  canvas: HTMLCanvasElement;
  /** where the stage stands on the page, CSS px */
  css: { x: number; y: number; w: number; h: number };
  /** real ms the shot's own draw (to the GPU's finish) and the read back into the copy took, when it was asked `timed` */
  ms?: { draw: number; readback: number };
}
/** `restore: false`: the figure is not drawn again at the pixel ratio it rests at (the audit's capture, which holds the live view's drawing back: the page's own picture is not shown, and
 *  the next request draws its own). `timed`: wait for the GPU's finish after the draw so `ms.draw` is the draw, and `ms.readback` the copy. */
export interface ShotOpts {
  restore?: boolean; timed?: boolean;
  /** the renderer stays at the picture's pixel ratio after the shot (a batch of shots of one size takes none of the two resizes a shot: the buffers and the passes' targets are made once);
   *  `figureShot.release()` puts the resting ratio back once the batch ends */
  keepSize?: boolean;
  /** with `timed`: wait for the GPU's finish after the draw (a profile's own question; the read back otherwise waits for it) */
  finish?: boolean;
  /** drawn at the ratio it rests at, so nothing is resized (the iPhone remote's picture, made while the talk runs) */
  asIs?: boolean;
}
export type FigureShot = (want: number, o?: ShotOpts) => Shot | null;
/** The stage's renderer lent for one task to draw another scene at a size of its own (the paper figure); it is put back and the figure redrawn before the task ends. */
export type Borrow = <T>(draw: (gl: WebGLRenderer) => T) => T;
let lend: Borrow | null = null;
let shot: FigureShot | null = null;
let off: (() => void) | null = null;
export const figureShot = {
  bind(f: FigureShot | null): void { shot = f; },
  bindBorrow(f: Borrow | null): void { lend = f; },
  /** `draw` with the stage's renderer; null when the stage is not there. */
  borrow<T>(draw: (gl: WebGLRenderer) => T): T | null { return lend ? lend(draw) : null; },
  /** The figure drawn at up to `want` times its CSS size (less where the device cannot) and copied onto a canvas of its own; null when the stage is not there. */
  take(want: number, o?: ShotOpts): Shot | null { return shot ? shot(want, o) : null; },
  /** The end of a batch of `keepSize` shots: the renderer goes back to the pixel ratio it rested at, once. */
  release(): void { off?.(); },
  bindRelease(f: (() => void) | null): void { off = f; },
};

/** A copy of what a canvas shows now (read in the task that drew it), on a flat canvas that is not in the page. */
export function copyOfCanvas(el: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas'); out.width = el.width; out.height = el.height;
  out.getContext('2d')!.drawImage(el, 0, 0);
  return out;
}

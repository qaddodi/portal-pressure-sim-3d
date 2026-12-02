// A layer the browser keeps on its own (a card's carrier, a chart word: anything with a 3D transform) is drawn once into its own picture and that picture is placed on the screen. Placed at a
// fraction of a device pixel (a card at x = 412.37 px, a word at y = 88.3 px), Safari resamples the picture across two pixels and every edge and letter in it goes soft (Mohammad, 2 Dec 2026:
// the teaching slide's cards are not sharp on Mac). So a place written for such a layer is whole device pixels: one device pixel is 1 / devicePixelRatio of a CSS pixel. Pure.

/** `v` (CSS px) moved to the nearest whole device pixel at `dpr` (the device's ratio; 1 where it is unknown). */
export function snapPx(v: number, dpr: number = globalThis.devicePixelRatio || 1): number {
  const r = dpr > 0 && Number.isFinite(dpr) ? dpr : 1;
  return Math.round(v * r) / r;
}

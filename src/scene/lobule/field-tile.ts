// The field tile's painter and its state, with no GPU object: the neighbours' tile is painted in the field worker and on the page (field.ts re-exports all of it).
import { makeDrawTile } from './kit/field-tile.generated.js';
import { useTokens } from './kit/lobule-paint.generated.js';
import { blurWrapped, neighbourBlur } from './kit/lobule-look.generated.js';
import { hexOf, lookColours } from './lz-colours.ts';
import { triPalette, retPalette, stainSuffix, stainVessels, hnePalette, type StainKind } from './trichrome.ts';
import { nrhPaintOf, paintNrhField } from './field-nrh.ts';
import type { LookId } from '../../looks/looks.ts';

/** The tile's lobule radius in pixels (the original's FIELD_RS step that a lobule on an iPad's screen uses). */
export const FIELD_TILE_R = 160;
/** The sharp tile's lobule radius in pixels ('lobule:field', docs/approved/nrh-field.md): twice the blurred tile's, kept unblurred. */
export const FIELD_SHARP_R = 320;
/** The field's state as the original quantizes it (lobule-zoom-field.js fsQ: eighths, with a little hysteresis so a value on a step does not flip tiles). */
export interface FieldState { su: number; pre: number; post: number; sin: number; cong: number; nrh?: number }
export function fieldQuantizer(): (s: { septU: number; fibPre: number; fibPost: number; fibSin: number; congU: number; nrhU?: number }) => FieldState {
  const last: Partial<Record<keyof FieldState, number>> = {};
  const q = (k: keyof FieldState, x: number) => { const v = x || 0, o = last[k]; return o !== undefined && Math.abs(v - o) < 0.09 ? o : (last[k] = Math.round(v * 8) / 8); };
  return (m) => {
    const f: FieldState = { su: q('su', m.septU), pre: q('pre', m.fibPre), post: q('post', m.fibPost), sin: q('sin', m.fibSin), cong: q('cong', m.congU) };
    const n = q('nrh', m.nrhU ?? 0);
    return n > 0 ? { ...f, nrh: n } : f;
  };
}
export const fieldKey = (s: FieldState, look: LookId, stain: StainKind | boolean | null = null): string =>
  `${look}|${s.su},${s.pre},${s.post},${s.sin},${s.cong}${s.nrh ? `,n${s.nrh}` : ''}${stainOf(stain) ? `|${stainSuffix(stainOf(stain))}` : ''}`;
/** Whether a state is drawn as the wide field's nodules (field-nrh.ts): NRH, or any scar. */
export const isNodular = (s: FieldState): boolean => !!s.nrh || s.su > 0;
/** The scar the nodular field's second tile is painted at, and the patient's scar (`su`) at which it shows whole:
 *  the page blends the two tiles by the patient's own scar, so a state change repaints nothing. */
export const NOD_SCAR = 0.6, NOD_FULL = 0.45;
export const nodKey = (look: LookId, stain: StainKind | boolean | null, scar: 0 | 1): string =>
  `${look}|nod${scar}${stainOf(stain) ? `|${stainSuffix(stainOf(stain))}` : ''}`;
export const stainOf = (s: StainKind | boolean | null): StainKind | null => (s === true ? 'trichrome' : s === false ? null : s);

/** The tile is painted and then read back (getImageData, for the blur): a canvas that is read back is kept in main memory.
 *  On a GPU canvas every read stalls the GPU (the console's "GPU stall due to ReadPixels"). */
export const READ_BACK: CanvasRenderingContext2DSettings = { willReadFrequently: true };

/** A canvas the tile is painted on: the page's, or an OffscreenCanvas in the field worker. */
export interface TileCanvas { width: number; height: number; getContext(id: '2d', o?: CanvasRenderingContext2DSettings): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null }
/** Paints the original's tile for a look and state into a canvas made by mk(w, h) (null in node: the tile's size is still worked out). Returns the canvas. */
export function paintFieldTile<C extends TileCanvas>(
  look: LookId, fs: FieldState, mk: (w: number, h: number) => C | null, R = FIELD_TILE_R, stain: StainKind | boolean | null = null, sharp = false, nod?: 0 | 1,
): { cv: C | null; tw: number; th: number; pixels: ImageData | null } {
  const kind = stainOf(stain), L = lookColours(look), T = kind === 'trichrome' ? triPalette(L.dark) : null, Rt = kind === 'reticulin' ? retPalette() : null;
  const Hn = kind === 'hne' ? hnePalette() : null;
  useTokens((n: string, a?: number | string) => L.tk(n, a));   // (the bands' fibroblast nuclei read --lz-shade through the painter's own reader)
  let cv: C | null = null;
  const drawTile = makeDrawTile({
    tk: (n: string, a?: number | string) => L.tk(n, a),
    // (the Trichrome stain: the tile's collagen tract in the stain's blue; its plates and bands below in the stain's pink and pale blue)
    // (the Reticulin: the collagen pale mauve-grey, the cords pale pink, the strokes between them the blurred black lattice, reticulin.ts)
    cssRGB01: (n: string) => (n !== '--lz-septum' ? L.rgb01(n) : T ? T.collagen : Rt ? Rt.collM : Hn ? Hn.collD : L.rgb01(n)),
    recordPaint: (w: number, h: number, paint: (c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D) => void) => {
      cv = mk(w, h);
      const ctx = cv?.getContext('2d', READ_BACK);
      if (ctx) paint(ctx);
      return cv;
    },
  });
  const t: { R: number; tw?: number; th?: number } = { R };
  if (nod !== undefined || fs.nrh || (sharp && fs.su > 0)) {
    // (the wide field's nodules, NRH or scarred, painted whole by field-nrh.ts: the same nodules at every septa, so one turns into the other without a seam; not the original's tile)
    t.tw = Math.round(6 * R); t.th = Math.round(2 * Math.sqrt(3) * R);
    cv = mk(t.tw, t.th);
    const g = cv?.getContext('2d', READ_BACK);
    if (g) paintNrhField(g, t.tw, t.th, R, nrhPaintOf(look, kind), nod === undefined ? fs.nrh ?? 0 : 0.5, nod === undefined ? fs.su : nod * NOD_SCAR);
    return finish(cv, t, sharp, R);
  }
  const cell = T ? hexOf(T.cyto1) : Rt ? hexOf(Rt.cyto1) : Hn ? hexOf(Hn.cyto1) : L.text('--og-field-1') || L.text('--og-liver-1');
  // (the gap is the tile's ground, never collagen: the Trichrome's loose-collagen blue belongs to the bands, tracts and cuffs (COLa), drawn only with scar;
  // as the gap it lit every central vein and border of a healthy liver blue. Disse's pale pink, as the plate's own gap, triPlateRgb)
  const gap = T ? hexOf(T.disse) : Rt ? hexOf(Rt.fieldGap) : Hn ? hexOf(Hn.fieldGap) : L.text('--og-field-2') || L.text('--og-liver-2');
  // (the vessels wear what the lobule in focus wears under the stain: their live colours, or under silver the pale empty lumen, stainVessels; Mohammad, 1 Dec: the blue central vein)
  const V = stainVessels(kind, { cv: L.text('--vein-systemic'), pv: L.text('--vein-portal'), art: L.text('--artery'), duct: L.text('--bile-duct') });
  drawTile(t, { cell, gap, cvc: V.cv, pvc: V.pv, art: V.art, duct: V.duct, dark: L.dark, fs });
  return finish(cv as C | null, t, sharp, R);
}
/** The painted tile read back: blurred as the original's quiet copy is (blurWrapped, no seam at the repeat), or whole when `sharp`. */
function finish<C extends TileCanvas>(cv: C | null, t: { tw?: number; th?: number }, sharp: boolean, R: number): { cv: C | null; tw: number; th: number; pixels: ImageData | null } {
  const c = cv, ctx = c?.getContext('2d', READ_BACK);   // (the same context: the attributes of the first getContext call stand)
  let pixels: ImageData | null = null;
  if (c && ctx) {
    const img = ctx.getImageData(0, 0, c.width, c.height);
    if (!sharp) { img.data.set(blurWrapped(img.data, c.width, c.height, neighbourBlur(R))); ctx.putImageData(img, 0, 0); }
    pixels = img;
  }
  return { cv: c, tw: t.tw ?? 0, th: t.th ?? 0, pixels };
}

/** One tile ask: what the worker paints. */
export interface FieldAsk { id: number; look: LookId; fs: FieldState; stain: StainKind | null; sharp?: boolean; nod?: 0 | 1; slot?: number }

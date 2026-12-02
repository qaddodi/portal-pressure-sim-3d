// The strand detail window's painter in a worker (strand-detail.ts): the same painter as the plate's strands (strands.ts paintStrands), drawn under a canvas scaled to the window, so every
// septum and fibre is the same shape at the zoom's own resolution, not the plate's. Pure: it reads no page.
import { useTokens } from './from2d/lobule-paint.generated.js';
import { buildLobule } from './geometry.ts';
import { PLATE_BOX, PLATE_PX, PLATE_S, paintPlateWorld, plateInput, plateShape, type PlateState } from './plate.ts';
import { lookColours } from './lz-colours.ts';
import { paintStrands } from './strands.ts';
import { DETAIL_PX } from './strand-detail.ts';
import { DISC_R, sinRadius } from './widths.ts';
import type { LookId } from '../../looks/looks.ts';
import type { StainKind } from './trichrome.ts';

/** The tissue plate's painting to repeat in the window: the state it was painted for (quantised, as the plate's own ask), its zones and its stain (plate-worker.ts PlateAsk). */
export interface DetailTissue { s: PlateState; zones: boolean; stain: StainKind | null }
/** One window to paint: the look (its colours), the stain, the half of the strands, the tissue plate's state when it is to be painted again too, and the window (strand-detail.ts DetailWindow,
 *  in the plate's uv with v from the top). */
export interface DetailAsk { id: number; look: LookId; stain: StainKind; half: 'look' | 'stain'; u: number; v: number; s: number; tissue?: DetailTissue }

/** A context that ignores its first `n` fill() calls (the plate painter's ground and gap, which the 3D tiles stand for: lobule3d.ts skipFirstFills). */
function skipFills<T extends object>(ctx: T, n: number): T {
  let left = n;
  return new Proxy(ctx, {
    get(t, p) {
      if (p === 'fill') return (...a: unknown[]) => { if (left > 0) { left--; return; } (Reflect.get(t, p, t) as (...x: unknown[]) => void).apply(t, a); };
      const f = Reflect.get(t, p, t);
      return typeof f === 'function' ? f.bind(t) : f;
    },
    set(t, p, val) { return Reflect.set(t, p, val, t); },
  });
}

const net = buildLobule();
const shape = { ...plateShape(net), cells: [] };
const sins = net.courses.filter((c) => c.kind === 's0' || c.kind === 's1' || c.kind === 's2' || c.kind === 'an').map((c) => ({ c, r: sinRadius(c.kind as 's0', 0.5) * 1.15 }));
let canvas: OffscreenCanvas | null = null;
let tissueCanvas: OffscreenCanvas | null = null;

self.onmessage = async (e: MessageEvent<DetailAsk>) => {
  const { id, look, stain, half, u, v, s, tissue } = e.data;
  const post = (m: unknown, t: Transferable[] = []) => (self as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage(m, t);
  try {
    canvas ??= new OffscreenCanvas(DETAIL_PX, DETAIL_PX);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no 2d context');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, DETAIL_PX, DETAIL_PX);
    // (the painter works in the plate's own px: the window is the plate's px from (u, v) x PLATE_PX, scaled so its side fills the canvas)
    const B = PLATE_BOX * PLATE_S, sc = PLATE_PX / (2 * B), k = DETAIL_PX / (s * PLATE_PX);
    ctx.setTransform(k, 0, 0, k, -u * PLATE_PX * k, -v * PLATE_PX * k);
    paintStrands(ctx, PLATE_PX, sc, B, shape, DISC_R.cv * PLATE_S, lookColours(look).dark, stain, half);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const bmp = await createImageBitmap(canvas, { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' });
    const out: { id: number; bmp: ImageBitmap; tbmp?: ImageBitmap } = { id, bmp }, tr: Transferable[] = [bmp];
    if (tissue) {
      // (the tissue plate again: the painter takes the window as its own scale and corner, so every stroke is the plate's, drawn at the zoom's resolution;
      //  the plate's first two fills, the ground and the gap, stand for the 3D tiles and are skipped as there)
      tissueCanvas ??= new OffscreenCanvas(DETAIL_PX, DETAIL_PX);
      const tctx = tissueCanvas.getContext('2d');
      if (!tctx) throw new Error('no 2d context');
      const L = lookColours(look);
      useTokens((name: string, a?: number | string) => L.tk(name, a));
      const skip = skipFills(tctx, 2);
      paintPlateWorld(skip, DETAIL_PX, sc * k, -B + (u * PLATE_PX) / sc, -B + (v * PLATE_PX) / sc,
        { ...plateInput(shape, sins, DISC_R.cv, tissue.s, look, tissue.stain), zonesOn: tissue.zones });
      out.tbmp = await createImageBitmap(tissueCanvas, { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' });
      tr.push(out.tbmp);
    }
    post(out, tr);
  } catch (err) { post({ id, error: String(err) }); }
};

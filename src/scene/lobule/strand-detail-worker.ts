// The strand detail window's painter in a worker (strand-detail.ts): the same painter as the plate's strands (strands.ts paintStrands), drawn under a canvas scaled to the window, so every
// septum and fibre is the same shape at the zoom's own resolution, not the plate's. Pure: it reads no page.
import { buildLobule } from './geometry.ts';
import { PLATE_BOX, PLATE_PX, PLATE_S, plateShape } from './plate.ts';
import { lookColours } from './lz-colours.ts';
import { paintStrands } from './strands.ts';
import { DETAIL_PX } from './strand-detail.ts';
import { DISC_R } from './widths.ts';
import type { LookId } from '../../looks/looks.ts';
import type { StainKind } from './trichrome.ts';

/** One window to paint: the look (its colours), the stain, the half of the strands, and the window (strand-detail.ts DetailWindow, in the plate's uv with v from the top). */
export interface DetailAsk { id: number; look: LookId; stain: StainKind; half: 'look' | 'stain'; u: number; v: number; s: number }

const net = buildLobule();
const shape = { ...plateShape(net), cells: [] };
let canvas: OffscreenCanvas | null = null;

self.onmessage = async (e: MessageEvent<DetailAsk>) => {
  const { id, look, stain, half, u, v, s } = e.data;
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
    post({ id, bmp }, [bmp]);
  } catch (err) { post({ id, error: String(err) }); }
};

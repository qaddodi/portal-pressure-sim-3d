// The marks plate's painter in a worker (plate-client.ts): 2D's own painter (lobule-paint.js) draws one state of the tissue into an OffscreenCanvas and hands the page the finished bitmap, so the 2048 px repaint
// (100 to 300 ms on a phone) never runs on the page's own thread. Pure: the painter reads no page, and the look's colours are a table (lz-colours.ts).
import { useTokens } from './from2d/lobule-paint.generated.js';
import { ATLAS_W, collagenInput, paintCollagenWorld } from './collagen-paint.ts';
import { collagenTau, flipRows } from './collagen-tau.ts';
import { buildLobule } from './geometry.ts';
import { PLATE_BOX, PLATE_PX, PLATE_S, paintPlateWorld, plateInput, plateShape, type PlateState } from './plate.ts';
import { lookColours } from './lz-colours.ts';
import { paintStrands, paintStrandTimes } from './strands.ts';
import { sinRadius } from './widths.ts';
import { decodeTau, readBakedTau } from './tau-baked.ts';
import type { LookId } from '../../looks/looks.ts';
import type { StainKind } from './trichrome.ts';

export interface PlateAsk { id: number; look: LookId; s: PlateState; zones: boolean; skip: number; cvR: number;
  /** the stain shown (stain.ts): the tissue is painted in it (trichrome.ts, reticulin.ts) */ stain?: StainKind | null;
  /** also paint the strands (the stain their right half wears changed, strandStain) */ strands?: boolean;
  /** the stain the strands' right half is painted in (the Trichrome's unless the Reticulin is shown) */ strandStain?: StainKind;
  /** also paint the collagen layer (the look changed: collagen-paint.ts) */ collagen?: boolean;
  /** also give the arrival times (the first painting: collagen-tau.ts) */ tau?: boolean;
  /** where the build's baked arrival times are (tau-baked.ts): read instead of worked out, when there */ tauUrl?: string }

const net = buildLobule();
const shape = { ...plateShape(net), cells: [] };
const sins = net.courses.filter((c) => c.kind === 's0' || c.kind === 's1' || c.kind === 's2' || c.kind === 'an').map((c) => ({ c, r: sinRadius(c.kind as 's0', 0.5) * 1.15 }));
let canvas: OffscreenCanvas | null = null;
const ctxOf = (c: OffscreenCanvas) => c.getContext('2d') as unknown as CanvasRenderingContext2D;

self.onmessage = async (e: MessageEvent<PlateAsk>) => {
  const { id, look, s, zones, skip, cvR, collagen, tau, stain, strands, strandStain, tauUrl } = e.data;
  // (the baked times are read while the plate is painted)
  const baked = tau ? readBakedTau(tauUrl) : null;
  const post = (m: unknown, t?: Transferable[]) => (self as unknown as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage(m, t);
  try {
    canvas ??= new OffscreenCanvas(PLATE_PX, PLATE_PX);
    const ctx = ctxOf(canvas);
    const L = lookColours(look);
    useTokens((name: string, a?: number | string) => L.tk(name, a));
    let left = skip;
    const wrapped = new Proxy(ctx, {
      get(t, p) {
        if (p === 'fill') return (...a: unknown[]) => { if (left > 0) { left--; return; } (t.fill as (...x: unknown[]) => void).apply(t, a); };
        const v = Reflect.get(t, p, t);
        return typeof v === 'function' ? v.bind(t) : v;
      },
      set(t, p, v) { return Reflect.set(t, p, v, t); },
    });
    const B = PLATE_BOX * PLATE_S, sc = PLATE_PX / (2 * B);
    paintPlateWorld(wrapped, PLATE_PX, sc, -B, -B, { ...plateInput(shape, sins, cvR, s, look, stain ?? null), zonesOn: zones });
    const bmp = await createImageBitmap(canvas, { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' });
    const out: { id: number; bmp: ImageBitmap; cbmp?: ImageBitmap; sbmp?: ImageBitmap; stbmp?: ImageBitmap; tau?: Uint8Array } = { id, bmp }, tr: Transferable[] = [bmp];
    if (collagen) {
      // (the atlas's canvas is 32 MB and is used once per look: made here, let go once its bitmap is taken, never kept for the session: Plan 31c)
      let cCanvas: OffscreenCanvas | null = new OffscreenCanvas(PLATE_PX * ATLAS_W, PLATE_PX);
      paintCollagenWorld(ctxOf(cCanvas), PLATE_PX, sc, -B, -B, collagenInput(shape, cvR, look));
      try { out.cbmp = await createImageBitmap(cCanvas, { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' }); tr.push(out.cbmp); } finally { cCanvas.width = 1; cCanvas.height = 1; cCanvas = null; }
    }
    if (collagen || strands) {
      // the strands (strands.ts): the look's colours and the stain's, two plates wide, once per look
      let sCanvas: OffscreenCanvas | null = new OffscreenCanvas(PLATE_PX * 2, PLATE_PX);
      paintStrands(ctxOf(sCanvas), PLATE_PX, sc, B, shape, cvR * PLATE_S, L.dark, strandStain ?? 'trichrome');
      try { out.sbmp = await createImageBitmap(sCanvas, { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' }); tr.push(out.sbmp); }
      finally { sCanvas.width = 1; sCanvas.height = 1; sCanvas = null; }
    }
    if (tau) {
      // the strands' arrival times, once (opaque: no premultiplying can touch them)
      let tCanvas: OffscreenCanvas | null = new OffscreenCanvas(PLATE_PX, PLATE_PX);
      paintStrandTimes(ctxOf(tCanvas), PLATE_PX, sc, B, shape, cvR * PLATE_S);
      try { out.stbmp = await createImageBitmap(tCanvas, { imageOrientation: 'flipY', premultiplyAlpha: 'none' }); tr.push(out.stbmp); }
      finally { tCanvas.width = 1; tCanvas.height = 1; tCanvas = null; }
    }
    if (tau) {
      const b = await baked, read = b ? decodeTau(b, PLATE_PX, cvR) : null;
      out.tau = read ?? flipRows(collagenTau(shape, cvR * PLATE_S, PLATE_PX, B), PLATE_PX); tr.push(out.tau.buffer);
    }
    post(out, tr);
  } catch (err) { post({ id, error: String(err) }); }
};

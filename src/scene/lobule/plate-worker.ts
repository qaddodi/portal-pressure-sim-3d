// The marks plate's painter in a worker (plate-client.ts): 2D's own painter (lobule-paint.js) draws one state of the tissue into an OffscreenCanvas and hands the page the finished bitmap, so the 2048 px repaint
// (100 to 300 ms on a phone) never runs on the page's own thread. Pure: the painter reads no page, and the look's colours are a table (lz-colours.ts).
import { useTokens } from './from2d/lobule-paint.generated.js';
import { buildLobule } from './geometry.ts';
import { PLATE_BOX, PLATE_PX, PLATE_S, paintPlateWorld, plateInput, plateShape, type PlateState } from './plate.ts';
import { lookColours } from './lz-colours.ts';
import { paintStrands, paintStrandTimes, strandLines } from './strands.ts';
import { packStrandLines, type LineBuffers } from './strand-lines.ts';
import { levelsOfCanvas, type MipLevel } from './mip-chain.ts';
import { sinRadius } from './widths.ts';
import type { LookId } from '../../looks/looks.ts';
import type { StainKind } from './trichrome.ts';

export interface PlateAsk { id: number; look: LookId; s: PlateState; zones: boolean; skip: number; cvR: number;
  /** the stain shown (stain.ts): the tissue is painted in it (trichrome.ts, reticulin.ts) */ stain?: StainKind | null;
  /** also paint the strands (the look, or the stain their right half wears, changed: strandStain) */ strands?: boolean;
  /** the stain the strands' right half is painted in (the Trichrome's unless the Reticulin is shown) */ strandStain?: StainKind;
  /** also give the strands' arrival times (the first painting, or after the lobule's rasters were let go) */ times?: boolean;
  /** also give the thin lines' centre lines (strand-lines.ts), once */ lines?: boolean;
  /** also give the pictures' lower levels (mip-chain.ts), so the page never makes them */ levels?: boolean }

const net = buildLobule();
const shape = { ...plateShape(net), cells: [] };
const sins = net.courses.filter((c) => c.kind === 's0' || c.kind === 's1' || c.kind === 's2' || c.kind === 'an').map((c) => ({ c, r: sinRadius(c.kind as 's0', 0.5) * 1.15 }));
let canvas: OffscreenCanvas | null = null;
const ctxOf = (c: OffscreenCanvas) => c.getContext('2d') as unknown as CanvasRenderingContext2D;

self.onmessage = async (e: MessageEvent<PlateAsk>) => {
  const { id, look, s, zones, skip, cvR, times, lines, stain, strands, strandStain, levels } = e.data;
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
    const out: { id: number; bmp: ImageBitmap; sbmp?: ImageBitmap; stbmp?: ImageBitmap; lines?: LineBuffers; lv?: MipLevel[]; slv?: MipLevel[] } = { id, bmp }, tr: Transferable[] = [bmp];
    // (the lower levels of the tissue picture, from the pixels just painted)
    const hand = (ls: MipLevel[]): MipLevel[] => { for (const l of ls) tr.push(l.data.buffer as ArrayBuffer); return ls; };
    if (levels) out.lv = hand(levelsOfCanvas(ctx.getImageData(0, 0, PLATE_PX, PLATE_PX).data, PLATE_PX, PLATE_PX));
    if (strands) {
      // the strands (strands.ts): the look's colours and the stain's, two plates wide
      let sCanvas: OffscreenCanvas | null = new OffscreenCanvas(PLATE_PX * 2, PLATE_PX);
      paintStrands(ctxOf(sCanvas), PLATE_PX, sc, B, shape, cvR * PLATE_S, L.dark, strandStain ?? 'trichrome');
      try {
        out.sbmp = await createImageBitmap(sCanvas, { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' }); tr.push(out.sbmp);
        if (levels) out.slv = hand(levelsOfCanvas(ctxOf(sCanvas).getImageData(0, 0, PLATE_PX * 2, PLATE_PX).data, PLATE_PX * 2, PLATE_PX));
      }
      finally { sCanvas.width = 1; sCanvas.height = 1; sCanvas = null; }
    }
    if (times) {
      // the strands' arrival times, once (opaque: no premultiplying can touch them)
      let tCanvas: OffscreenCanvas | null = new OffscreenCanvas(PLATE_PX, PLATE_PX);
      paintStrandTimes(ctxOf(tCanvas), PLATE_PX, sc, B, shape, cvR * PLATE_S);
      try { out.stbmp = await createImageBitmap(tCanvas, { imageOrientation: 'flipY', premultiplyAlpha: 'none' }); tr.push(out.stbmp); }
      finally { tCanvas.width = 1; tCanvas.height = 1; tCanvas = null; }
    }
    if (lines) {
      // (the thin lines' centre lines, once: the shader draws them at the screen's resolution, strand-lines.ts)
      out.lines = packStrandLines(strandLines(shape, PLATE_PX, sc, B, cvR * PLATE_S)); tr.push(out.lines.data.buffer, out.lines.index.buffer);
    }
    post(out, tr);
  } catch (err) { post({ id, error: String(err) }); }
};

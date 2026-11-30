// The collagen's area on screen by channel and growth, on the painters' node twin (the layer painted per channel, the arrival times of collagen-tau.ts): what the area tables of growth.ts are measured from and what tests/fibrosis-staging.test.ts re-measures.
import { rasterCtx } from './raster-ctx.ts';
import { buildLobule } from '../../src/scene/lobule/geometry.ts';
import { PLATE_BOX, PLATE_S, plateShape } from '../../src/scene/lobule/plate.ts';
import { collagenInput, paintSepta, paintTract, paintVein, tractCorners } from '../../src/scene/lobule/collagen-paint.ts';
import { collagenTau } from '../../src/scene/lobule/collagen-tau.ts';
import { front, septaStrength } from '../../src/scene/lobule/growth.ts';
import { cvGeom } from '../../src/scene/lobule/cv-band.ts';
import { lookColours } from '../../src/scene/lobule/lz-colours.ts';
import { useTokens } from '../../src/scene/lobule/from2d/lobule-paint.generated.js';
import { DISC_R } from '../../src/scene/lobule/widths.ts';

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The plate's shape and its three layers at N x N (one alpha raster per channel), and each channel's reveal at a growth. */
export function strandTwin(N: number, look: 'dark' | 'light' = 'dark') {
  const net = buildLobule(), shape = { ...plateShape(net), cells: [] }, L = lookColours(look as never);
  useTokens((n: string, a?: number | string) => L.tk(n, a));
  const B = PLATE_BOX * PLATE_S, sc = N / (2 * B), cv = DISC_R.cv, inp = collagenInput(shape, cv, look as never);
  const tau = collagenTau(shape, cv * PLATE_S, N, B);
  const paint = (f: (c: CanvasRenderingContext2D) => void): Float32Array => { const r = rasterCtx(N); r.ctx.setTransform(sc, 0, 0, sc, -(-B) * sc, -(-B) * sc); f(r.ctx); return r.alpha; };
  const alpha = [
    paint((c) => paintSepta(c, inp)),
    paint((c) => { const rt = shape.rt * 1.7; for (const [x, y, ci] of tractCorners(shape)) paintTract(c, x, y, rt, Math.atan2(y - shape.cy, x - shape.cx), look === 'dark' ? [0.86, 0.78, 0.6] : [0.78, 0.64, 0.44], 900 + ci * 71); }),
    paint((c) => paintVein(c, inp)),
  ];
  /** Reveal of channel ch at pixel i at growth p (the shader's: the septa also by their strength; the vein inside the live lumen's edge only). */
  const reveal = (ch: 0 | 1 | 2, i: number, p: number): number => {
    const f = front(tau[4 * i + ch]!, p);
    if (ch === 0) return f * septaStrength(p);
    if (ch === 1) return f;
    const gm = cvGeom(cv, net.rcv0, p), rv = Math.hypot(((i % N) + 0.5) - N / 2, (Math.floor(i / N) + 0.5) - N / 2) / (N / (2 * PLATE_BOX));
    return f * smooth(gm.rL - 0.012, gm.rL + 0.012, rv);
  };
  const area = (ch: 0 | 1 | 2, p: number): number => { let t = 0; const a = alpha[ch]!; for (let i = 0; i < N * N; i++) t += a[i]! * reveal(ch, i, p); return t; };
  return { net, shape, N, B, sc, cv, tau, alpha, reveal, area };
}

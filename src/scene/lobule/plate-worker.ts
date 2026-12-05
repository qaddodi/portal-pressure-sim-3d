// The marks plate's painter in a worker (plate-client.ts): 2D's own painter (lobule-paint.js) draws one state of the tissue into an OffscreenCanvas and hands the page the finished bitmap, so the 2048 px repaint
// (100 to 300 ms on a phone) never runs on the page's own thread. Pure: the painter reads no page, and the look's colours are a table (lz-colours.ts).
import { useTokens } from './from2d/lobule-paint.generated.js';
import { buildLobule } from './geometry.ts';
import { PLATE_BOX, PLATE_PX, PLATE_S, paintPlateWorld, plateInput, plateShape } from './plate.ts';
import { lookColours } from './lz-colours.ts';
import { paintStrands, paintStrandTimes, strandLines } from './strands.ts';
import { packStrandLines } from './strand-lines.ts';
import { createPlateRunner, type PlateAsk, type PlatePainter } from './plate-runner.ts';
import { sinRadius } from './widths.ts';

export type { PlateAsk } from './plate-runner.ts';

const net = buildLobule();
const shape = { ...plateShape(net), cells: [] };
const sins = net.courses.filter((c) => c.kind === 's0' || c.kind === 's1' || c.kind === 's2' || c.kind === 'an').map((c) => ({ c, r: sinRadius(c.kind as 's0', 0.5) * 1.15 }));
let canvas: OffscreenCanvas | null = null;
const ctxOf = (c: OffscreenCanvas) => c.getContext('2d') as unknown as CanvasRenderingContext2D;
const B = PLATE_BOX * PLATE_S, sc = PLATE_PX / (2 * B);

// The painting's steps (plate-runner.ts runs them one ask at a time): the tissue goes into the one shared canvas, the strands and the times into a canvas of their own that is let go after.
const painter: PlatePainter<OffscreenCanvas> = {
  tissue(a: PlateAsk) {
    canvas ??= new OffscreenCanvas(PLATE_PX, PLATE_PX);
    const ctx = ctxOf(canvas);
    const L = lookColours(a.look);
    useTokens((name: string, n?: number | string) => L.tk(name, n));
    let left = a.skip;
    const wrapped = new Proxy(ctx, {
      get(t, p) {
        if (p === 'fill') return (...x: unknown[]) => { if (left > 0) { left--; return; } (t.fill as (...y: unknown[]) => void).apply(t, x); };
        const v = Reflect.get(t, p, t);
        return typeof v === 'function' ? v.bind(t) : v;
      },
      set(t, p, v) { return Reflect.set(t, p, v, t); },
    });
    paintPlateWorld(wrapped, PLATE_PX, sc, -B, -B, { ...plateInput(shape, sins, a.cvR, a.s, a.look, a.stain ?? null), zonesOn: a.zones });
    return canvas;
  },
  strands(a: PlateAsk) {
    // the strands (strands.ts): the look's colours and the stain's, two plates wide
    const c = new OffscreenCanvas(PLATE_PX * 2, PLATE_PX);
    paintStrands(ctxOf(c), PLATE_PX, sc, B, shape, a.cvR * PLATE_S, lookColours(a.look).dark, a.strandStain ?? 'trichrome');
    return c;
  },
  times(a: PlateAsk) {
    const c = new OffscreenCanvas(PLATE_PX, PLATE_PX);
    paintStrandTimes(ctxOf(c), PLATE_PX, sc, B, shape, a.cvR * PLATE_S);
    return c;
  },
  // (the thin lines' centre lines, once: the shader draws them at the screen's resolution, strand-lines.ts)
  lines: (a: PlateAsk) => packStrandLines(strandLines(shape, PLATE_PX, sc, B, a.cvR * PLATE_S)),
  bitmap: (c, _w, _h, premultiply) => createImageBitmap(c, { imageOrientation: 'flipY', premultiplyAlpha: premultiply ? 'premultiply' : 'none' }),
  pixels: (c, w, h) => ctxOf(c).getImageData(0, 0, w, h).data,
  release(c) { if (c !== canvas) { c.width = 1; c.height = 1; } },
};

const post = (m: unknown, t?: Transferable[]) => (self as unknown as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage(m, t);
const run = createPlateRunner(painter, post, PLATE_PX);
self.onmessage = (e: MessageEvent<PlateAsk>) => run(e.data);

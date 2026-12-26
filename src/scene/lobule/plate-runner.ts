// The plate worker's queue (plate-worker.ts): one painting at a time, each one's pixels read before it first waits.
//
// Root cause it closes (5 Dec review): the worker's one message handler was async and painted into ONE shared canvas. While it waited for the picture's bitmap, the next message started and
// repainted that same canvas, so the first painting then read the lower levels from the SECOND's pixels (a plate whose mip levels belong to another stain: a blur of the wrong colours on
// the first zoom out). So (1) a message is only taken up when the one before it has answered (a queue, as the engine host's drain does), and (2) a painting's pixels are read the moment it is
// painted, before any wait, so even a painter that shares its canvas could not be read late. Pure: it knows no canvas, only a painter's steps, so a test drives it with a stand-in.
// (5 Dec, iPhone ?perf at 00e43f8b: a painting is handed over as bytes, no bitmap: mip-chain.ts PicturePixels says why. Nothing in a painting waits now.)
import { dropTop, pictureOfCanvas, type PicturePixels } from './mip-chain.ts';
import { packPicture } from './pack-pixels.ts';
import type { LineBuffers } from './strand-lines.ts';
import type { LookId } from '../../looks/looks.ts';
import type { PlateState } from './plate.ts';
import type { StainKind } from './trichrome.ts';

export interface PlateAsk { id: number; look: LookId; s: PlateState; zones: boolean; skip: number; cvR: number;
  /** the stain shown (stain.ts): the tissue is painted in it (trichrome.ts, reticulin.ts) */ stain?: StainKind | null;
  /** also paint the strands (the look, or the stain their right half wears, changed: strandStain) */ strands?: boolean;
  /** the stain the strands' right half is painted in (the Trichrome's unless the Reticulin is shown) */ strandStain?: StainKind;
  /** also give the strands' arrival times (the first painting, or after the lobule's rasters were let go) */ times?: boolean;
  /** also give the thin lines' centre lines (strand-lines.ts), once */ lines?: boolean;
  /** also give the tissue's and the strands' lower levels (mip-chain.ts), so the page never makes them */ levels?: boolean;
  /** a phone takes the strands from their first lower level, half the size (his card, 26 Dec 2026) */ halfStrands?: boolean;
  /** the pictures come back packed: a picture painted ahead waits, maybe never taken (stain-ahead.ts) */ pack?: boolean }

/** What the worker posts back for one ask: the pictures it was asked for, in bytes (mip-chain.ts PicturePixels: the GPU's row order, premultiplied but the times,
 *  the levels when asked), or an error. */
export interface PlateReply { id: number; pic?: PicturePixels; spic?: PicturePixels; stpic?: PicturePixels; lines?: LineBuffers; error?: string }

/** The painting's steps, in the worker's canvas (plate-worker.ts) or a test's stand-in. A `C` is whatever holds one picture. */
export interface PlatePainter<C> {
  /** paints the tissue picture and gives its canvas (the one shared canvas: the next ask paints over it) */ tissue(a: PlateAsk): C;
  /** paints the strands (two plates wide) into a canvas of their own */ strands(a: PlateAsk): C;
  /** paints the strands' arrival times into a canvas of their own */ times(a: PlateAsk): C;
  /** the thin lines' centre lines */ lines(a: PlateAsk): LineBuffers;
  /** the canvas's pixels, straight (not premultiplied), copied out now */ pixels(c: C, w: number, h: number): Uint8ClampedArray | Uint8Array;
  /** lets a canvas of one use go */ release(c: C): void;
}

/** Makes the worker's handler: give it each message; it paints them one after the other and posts each answer. */
export function createPlateRunner<C>(p: PlatePainter<C>, post: (m: PlateReply, t: Transferable[]) => void, px: number): (a: PlateAsk) => void {
  const queue: PlateAsk[] = [];
  let running = false;
  const paint = (a: PlateAsk): { out: PlateReply; tr: Transferable[] } => {
    const out: PlateReply = { id: a.id }, tr: Transferable[] = [];
    // (a picture is its bytes, read the moment it is painted (the tissue's canvas is shared), with its lower levels; every buffer is handed over, never copied, and no bitmap is made:
    //  the page sends bytes to the GPU in bands as they are, where a bitmap had to be cut on the page's thread, mip-chain.ts PicturePixels)
    const hand = (p: PicturePixels): PicturePixels => {
      const x = a.pack ? packPicture(p) : p;
      tr.push(x.data.buffer as ArrayBuffer); for (const l of x.levels ?? []) tr.push(l.data.buffer as ArrayBuffer);
      return x;
    };
    const c = p.tissue(a);
    out.pic = hand(pictureOfCanvas(p.pixels(c, px, px), px, px, true, !!a.levels));
    if (a.strands) {
      const sc = p.strands(a);
      try {
        const sp = pictureOfCanvas(p.pixels(sc, px * 2, px), px * 2, px, true, !!a.levels);
        out.spic = hand(a.halfStrands ? dropTop(sp) : sp);
      } finally { p.release(sc); }
    }
    if (a.times) {
      // (opaque, read with a linear filter and no levels: nothing premultiplies them)
      const tc = p.times(a);
      try { out.stpic = hand(pictureOfCanvas(p.pixels(tc, px, px), px, px, false, false)); } finally { p.release(tc); }
    }
    if (a.lines) { out.lines = p.lines(a); tr.push(out.lines.data.buffer, out.lines.index.buffer); }
    return { out, tr };
  };
  const drain = async (): Promise<void> => {
    if (running) return;
    running = true;
    try {
      for (let a = queue.shift(); a; a = queue.shift()) {
        try { const { out, tr } = paint(a); post(out, tr); } catch (err) { post({ id: a.id, error: String(err) }, []); }
      }
    } finally { running = false; }
  };
  return (a) => { queue.push(a); void drain(); };
}

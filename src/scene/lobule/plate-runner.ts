// The plate worker's queue (plate-worker.ts): one painting at a time, each one's pixels read before it first waits.
//
// Root cause it closes (5 Dec review): the worker's one message handler was async and painted into ONE shared canvas. While it waited for the picture's bitmap, the next message started and
// repainted that same canvas, so the first painting then read the lower levels from the SECOND's pixels (a plate whose mip levels belong to another stain: a blur of the wrong colours on
// the first zoom out). So (1) a message is only taken up when the one before it has answered (a queue, as the engine host's drain does), and (2) a painting's pixels are read the moment it is
// painted, before any wait, so even a painter that shares its canvas could not be read late. Pure: it knows no canvas, only a painter's five steps, so a test drives it with a stand-in.
import { levelsOfCanvas, type MipLevel } from './mip-chain.ts';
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
  /** also give the pictures' lower levels (mip-chain.ts), so the page never makes them */ levels?: boolean }

/** What the worker posts back for one ask: the bitmaps and levels it was asked for, or an error. */
export interface PlateReply { id: number; bmp?: ImageBitmap; sbmp?: ImageBitmap; stbmp?: ImageBitmap; lines?: LineBuffers; lv?: MipLevel[]; slv?: MipLevel[]; error?: string }

/** The painting's steps, in the worker's canvas (plate-worker.ts) or a test's stand-in. A `C` is whatever holds one picture. */
export interface PlatePainter<C> {
  /** paints the tissue picture and gives its canvas (the one shared canvas: the next ask paints over it) */ tissue(a: PlateAsk): C;
  /** paints the strands (two plates wide) into a canvas of their own */ strands(a: PlateAsk): C;
  /** paints the strands' arrival times into a canvas of their own */ times(a: PlateAsk): C;
  /** the thin lines' centre lines */ lines(a: PlateAsk): LineBuffers;
  /** the canvas as a bitmap (flipped; premultiplied or not) */ bitmap(c: C, w: number, h: number, premultiply: boolean): Promise<ImageBitmap>;
  /** the canvas's pixels, straight (not premultiplied), copied out now */ pixels(c: C, w: number, h: number): Uint8ClampedArray | Uint8Array;
  /** lets a canvas of one use go */ release(c: C): void;
}

/** Makes the worker's handler: give it each message; it paints them one after the other and posts each answer. */
export function createPlateRunner<C>(p: PlatePainter<C>, post: (m: PlateReply, t: Transferable[]) => void, px: number): (a: PlateAsk) => void {
  const queue: PlateAsk[] = [];
  let running = false;
  const paint = async (a: PlateAsk): Promise<{ out: PlateReply; tr: Transferable[] }> => {
    const out: PlateReply = { id: a.id }, tr: Transferable[] = [];
    // (the lower levels of a picture, made from pixels read before the wait for its bitmap; the buffers are handed over, never copied)
    const hand = (ls: MipLevel[]): MipLevel[] => { for (const l of ls) tr.push(l.data.buffer as ArrayBuffer); return ls; };
    try {
      const c = p.tissue(a);
      const pix = a.levels ? p.pixels(c, px, px) : null;
      out.bmp = await p.bitmap(c, px, px, true); tr.push(out.bmp);
      if (pix) out.lv = hand(levelsOfCanvas(pix, px, px));
      if (a.strands) {
        const sc = p.strands(a);
        try {
          const spix = a.levels ? p.pixels(sc, px * 2, px) : null;
          out.sbmp = await p.bitmap(sc, px * 2, px, true); tr.push(out.sbmp);
          if (spix) out.slv = hand(levelsOfCanvas(spix, px * 2, px));
        } finally { p.release(sc); }
      }
      if (a.times) {
        // (opaque: no premultiplying can touch them)
        const tc = p.times(a);
        try { out.stbmp = await p.bitmap(tc, px, px, false); tr.push(out.stbmp); } finally { p.release(tc); }
      }
      if (a.lines) { out.lines = p.lines(a); tr.push(out.lines.data.buffer, out.lines.index.buffer); }
      return { out, tr };
    } catch (err) {
      // (a failed painting lets go of what it made: a bitmap nobody receives would stay in memory)
      out.bmp?.close(); out.sbmp?.close(); out.stbmp?.close();
      throw err;
    }
  };
  const drain = async (): Promise<void> => {
    if (running) return;
    running = true;
    try {
      for (let a = queue.shift(); a; a = queue.shift()) {
        try { const { out, tr } = await paint(a); post(out, tr); } catch (err) { post({ id: a.id, error: String(err) }, []); }
      }
    } finally { running = false; }
  };
  return (a) => { queue.push(a); void drain(); };
}

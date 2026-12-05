// The page's side of the plate worker (plate-worker.ts). `ask` sends one state to paint and calls back with the finished bitmap (flipped and premultiplied, ready to be a texture's image), or null when there is no
// worker to paint in (node, an old browser, a failed worker): the caller then paints on the page, as before. Only the newest ask is answered; an older one still in flight is dropped when it lands.
import type { PlateAsk } from './plate-worker.ts';
import type { LineBuffers } from './strand-lines.ts';
import type { MipLevel } from './mip-chain.ts';

export type PlateAskIn = Omit<PlateAsk, 'id'>;
/** What a painting brings besides the tissue bitmap: the strands (when asked for) and their arrival times (when asked for). */
export interface PlateExtra {
  strands?: ImageBitmap; strandTimes?: ImageBitmap; lines?: LineBuffers;
  /** the tissue picture's lower levels, made in the worker (mip-chain.ts), and the strands' */
  plateLevels?: MipLevel[]; strandLevels?: MipLevel[];
}
type Done = (b: ImageBitmap | null, extra?: PlateExtra) => void;

export class PlateClient {
  private w: Worker | null = null;
  private dead = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined';
  private id = 0;
  private pending: { id: number; done: Done } | null = null;
  /** The one painting ahead (prefetch): its own place, so a stain asked for meanwhile is not taken for it, and its answer is kept, never dropped. */
  private ahead: { id: number; done: Done } | null = null;
  get available(): boolean { return !this.dead; }
  ask(a: PlateAskIn, done: Done): void {
    if (this.dead) { done(null); return; }
    try {
      if (!this.w) {
        this.w = new Worker(new URL('./plate-worker.ts', import.meta.url), { type: 'module' });
        this.w.onmessage = (e: MessageEvent<{ id: number; bmp?: ImageBitmap; sbmp?: ImageBitmap; stbmp?: ImageBitmap; lines?: LineBuffers; lv?: MipLevel[]; slv?: MipLevel[]; error?: string }>) => {
          const a = this.ahead, p = a && e.data.id === a.id ? a : this.pending;
          if (!p || e.data.id !== p.id) { e.data.bmp?.close(); e.data.sbmp?.close(); e.data.stbmp?.close(); return; }
          if (p === a) this.ahead = null; else this.pending = null;
          const d = e.data;
          const extra: PlateExtra = { ...(d.sbmp ? { strands: d.sbmp } : {}), ...(d.stbmp ? { strandTimes: d.stbmp } : {}), ...(d.lines ? { lines: d.lines } : {}) };
          if (d.lv) extra.plateLevels = d.lv;
          if (d.slv) extra.strandLevels = d.slv;
          if (d.bmp) p.done(d.bmp, extra); else { this.dead = true; p.done(null); }
        };
        this.w.onerror = () => { this.dead = true; const p = this.pending, b = this.ahead; this.pending = this.ahead = null; p?.done(null); b?.done(null); };
      }
      this.pending = { id: ++this.id, done };
      this.w.postMessage({ ...a, id: this.id });
    } catch { this.dead = true; this.pending = null; done(null); }
  }
  /** Paints a state ahead, in the background (stain-ahead.ts): one at a time (false when one is still on its way), answered like `ask` but never dropped for a newer ask. */
  prefetch(a: PlateAskIn, done: Done): boolean {
    if (this.dead || this.ahead) return false;
    try {
      // (the worker is made by the first ask: nothing is painted ahead before the first plate)
      if (!this.w) return false;
      this.ahead = { id: ++this.id, done };
      this.w.postMessage({ ...a, id: this.id });
      return true;
    } catch { this.ahead = null; return false; }
  }
  get aheadBusy(): boolean { return this.ahead !== null; }
  dispose(): void { this.w?.terminate(); this.w = null; this.pending = null; this.ahead = null; }
}

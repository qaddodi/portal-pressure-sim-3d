// The page's side of the plate worker (plate-worker.ts). `ask` sends one state to paint and calls back with the finished picture (its bytes, flipped and premultiplied, with its levels: PlatePic), or null when there is no
// worker to paint in (node, an old browser, a failed worker): the caller then paints on the page, as before. Only the newest ask is answered; an older one still in flight is dropped when it lands.
import type { PlateAsk } from './plate-worker.ts';
import type { LineBuffers } from './strand-lines.ts';
import type { PicturePixels } from './mip-chain.ts';
import type { PlateReply } from './plate-runner.ts';
import { unpackPicture } from './pack-pixels.ts';
import type { UnpackReply } from './unpack-worker.ts';
import { deviceClass, isPhone } from '../../shared/layout/device.ts';

export type PlateAskIn = Omit<PlateAsk, 'id'>;
/** A finished picture on the page: its bytes and levels as the worker made them (mip-chain.ts PicturePixels), and `close`, which lets them go (whoever holds it closes it, as a bitmap was). */
export interface PlatePic extends PicturePixels { close(): void }
const NONE = new Uint8Array(0);
/** The worker's picture as the page holds it. */
export function platePic(p: PicturePixels): PlatePic {
  const q = p as PlatePic;
  q.close = () => { q.data = NONE; q.levels = null; q.packed = false; };
  return q;
}
/** What a painting brings besides the tissue picture: the strands (when asked for) and their arrival times (when asked for). */
export interface PlateExtra { strands?: PlatePic; strandTimes?: PlatePic; lines?: LineBuffers }
type Done = (b: PlatePic | null, extra?: PlateExtra) => void;
/** A phone takes the strands at half the size: at its width the top level adds nothing that shows (his card, 26 Dec 2026). */
const forScreen = (a: PlateAskIn): PlateAskIn => (typeof innerWidth === 'number' && isPhone(deviceClass(innerWidth, innerHeight)) ? { ...a, halfStrands: true } : a);
type Reply = PlateReply;
/** The worker as the client uses it (a test hands in a stand-in). */
export interface PlateWorkerLike { onmessage: ((e: MessageEvent<Reply>) => void) | null; onerror: ((e: ErrorEvent) => void) | null; postMessage(m: unknown): void; terminate(): void }
/** One ask on its way: kept whole, so a painting that failed can be sent once more. */
interface Flight { id: number; done: Done; ask: PlateAskIn; retried: boolean }
/** The unpacking worker as the client uses it. */
export interface UnpackWorkerLike {
  onmessage: ((e: MessageEvent<UnpackReply>) => void) | null; onerror: ((e: ErrorEvent) => void) | null;
  postMessage(m: unknown, t: Transferable[]): void; terminate(): void;
}

export class PlateClient {
  private w: PlateWorkerLike | null = null;
  private dead: boolean;
  private id = 0;
  private pending: Flight | null = null;
  /** The one painting ahead (prefetch): its own place, so a stain asked for meanwhile is not taken for it, and its answer is kept, never dropped. */
  private ahead: Flight | null = null;
  private readonly make: () => PlateWorkerLike;
  private u: UnpackWorkerLike | null = null;
  private uid = 0;
  private noUnpacker = false;
  private readonly unpacking = new Map<number, (got: PicturePixels[] | null) => void>();
  private readonly makeUnpack: (() => UnpackWorkerLike) | null;
  /** `make` makes the worker (a test's stand-in); left out, it is the real plate worker, where the browser has one. `makeUnpack` the same for the unpacking one. */
  constructor(make?: () => PlateWorkerLike, makeUnpack?: () => UnpackWorkerLike) {
    this.makeUnpack = makeUnpack ?? (make || typeof Worker === 'undefined' ? null : () => new Worker(new URL('./unpack-worker.ts', import.meta.url), { type: 'module' }));
    this.make = make ?? (() => new Worker(new URL('./plate-worker.ts', import.meta.url), { type: 'module' }));
    this.dead = make ? false : typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined';
  }
  get available(): boolean { return !this.dead; }
  private reply = (e: MessageEvent<Reply>): void => {
    const d = e.data, a = this.ahead, p = a && d.id === a.id ? a : this.pending;
    // (an answer nobody waits for: its buffers are simply dropped)
    if (!p || d.id !== p.id) return;
    if (!d.pic) {
      // A painting that failed is sent once more (a busy phone can fail one and not the next); only the second failure ends the worker's use, and the page paints for itself as before.
      if (!p.retried && this.w) {
        p.retried = true;
        try { this.w.postMessage({ ...p.ask, id: p.id }); return; } catch { /* (the worker is gone: the failure below stands) */ }
      }
      if (p === a) this.ahead = null; else this.pending = null;
      this.dead = true; p.done(null); return;
    }
    if (p === a) this.ahead = null; else this.pending = null;
    const extra: PlateExtra = { ...(d.spic ? { strands: platePic(d.spic) } : {}), ...(d.stpic ? { strandTimes: platePic(d.stpic) } : {}), ...(d.lines ? { lines: d.lines } : {}) };
    const pic = platePic(d.pic);
    // (painted ahead, it is kept as it came; asked for while it was being painted, `adopt`, it is wanted now)
    if (p === a) p.done(pic, extra);
    else this.unpack([pic, extra.strands], (ok) => p.done(ok ? pic : null, ok ? extra : undefined));
  };
  /** Makes the packed pictures among these pixels again, in place; `done(true)` at once when none is packed. False when they could not be: they are gone, and are painted again. */
  unpack(pics: readonly (PlatePic | null | undefined)[], done: (ok: boolean) => void): void {
    const packed = pics.filter((p): p is PlatePic => !!p?.packed);
    if (!packed.length) { done(true); return; }
    const lay = (got: PicturePixels[] | null): void => {
      if (got) packed.forEach((p, i) => { p.data = got[i]!.data; p.levels = got[i]!.levels; p.packed = false; });
      done(!!got);
    };
    const here = (): void => { let got: PicturePixels[] | null = null; try { got = packed.map(unpackPicture); } catch { /* a bad stream: painted again */ } lay(got); };
    const w = this.unpacker();
    if (!w) { here(); return; }
    const id = ++this.uid, sent = packed.map((p) => ({ width: p.width, height: p.height, data: p.data, levels: p.levels, packed: true }));
    this.unpacking.set(id, lay);
    try { w.postMessage({ id, pics: sent }, sent.flatMap((p) => [p.data.buffer as ArrayBuffer, ...(p.levels ?? []).map((l) => l.data.buffer as ArrayBuffer)])); }
    catch { this.unpacking.delete(id); here(); }
  }
  private unpacker(): UnpackWorkerLike | null {
    if (this.u || this.noUnpacker || !this.makeUnpack) return this.u;
    try {
      const u = this.makeUnpack();
      u.onmessage = (e) => { const f = this.unpacking.get(e.data.id); this.unpacking.delete(e.data.id); f?.(e.data.pics ?? null); };
      // (a worker that will not load: its asks are answered as lost, and the page unpacks for itself from then on)
      u.onerror = () => { this.u?.terminate(); this.u = null; this.noUnpacker = true; const all = [...this.unpacking.values()]; this.unpacking.clear(); for (const f of all) f(null); };
      this.u = u;
    } catch { this.noUnpacker = true; }
    return this.u;
  }
  private worker(): PlateWorkerLike {
    if (!this.w) {
      this.w = this.make();
      this.w.onmessage = this.reply;
      this.w.onerror = () => { this.dead = true; const p = this.pending, b = this.ahead; this.pending = this.ahead = null; p?.done(null); b?.done(null); };
    }
    return this.w;
  }
  ask(ask: PlateAskIn, done: Done): void {
    if (this.dead) { done(null); return; }
    const a = forScreen(ask);
    try {
      const w = this.worker();
      this.pending = { id: ++this.id, done, ask: a, retried: false };
      w.postMessage({ ...a, id: this.id });
    } catch { this.dead = true; this.pending = null; done(null); }
  }
  /** Paints a state ahead, in the background (stain-ahead.ts): one at a time (false when one is still on its way), answered like `ask` but never dropped for a newer ask. */
  prefetch(a: PlateAskIn, done: Done): boolean {
    if (this.dead || this.ahead) return false;
    try {
      // (the worker is made by the first ask: nothing is painted ahead before the first plate)
      if (!this.w) return false;
      const kept = { ...forScreen(a), pack: true };
      this.ahead = { id: ++this.id, done, ask: kept, retried: false };
      this.w.postMessage({ ...kept, id: this.id });
      return true;
    } catch { this.ahead = null; return false; }
  }
  /** A stain asked for that is the state the worker is painting ahead now (same look, tissue state, zones, stain and strands' stain) takes that painting as its answer, not a second behind it.
   *  False when none matches: the caller asks as usual. */
  adopt(a: PlateAskIn, done: Done): boolean {
    const f = this.ahead;
    if (!f || this.pending || !f.ask.strands) return false;
    const same = f.ask.look === a.look && f.ask.zones === a.zones && f.ask.stain === a.stain && f.ask.strandStain === a.strandStain
      && JSON.stringify(f.ask.s) === JSON.stringify(a.s);
    if (!same) return false;
    this.pending = { ...f, done, ask: a };
    this.ahead = null;
    return true;
  }
  get aheadBusy(): boolean { return this.ahead !== null; }
  dispose(): void { this.w?.terminate(); this.u?.terminate(); this.w = null; this.u = null; this.pending = null; this.ahead = null; this.unpacking.clear(); }
}

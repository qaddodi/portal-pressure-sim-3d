// The page's side of the strand detail window (strand-detail.ts): asks the worker for a window once the camera rests on a zoomed view, shows it over the plate's strands (plate.ts uDet), fades it
// out when what it holds stops being what the screen wears (a look, a stain or a crossfade), and lets it go when the view zooms back out.
import { Texture, LinearFilter, type Camera, type Object3D, type Vector4 } from 'three';
import { DETAIL_REST_MS, stepDetailFade, visibleUvRect, wantWindow, windowServes, type DetailWindow } from './strand-detail.ts';
import type { DetailAsk } from './strand-detail-worker.ts';
import type { LookId } from '../../looks/looks.ts';
import type { StainKind } from './trichrome.ts';

/** The plate shader's window uniforms (plate.ts). */
export interface DetailUniforms { uStrD: { value: Texture }; uDet: { value: Vector4 }; uDetHalf: { value: number } }
/** What one frame tells the window about the scene. `calm`: nothing of the plate is changing (no crossfade, the stain at rest, the lobule shown). */
export interface DetailFrame { camera: Camera; plate: Object3D; side: number; devW: number; moving: boolean; calm: boolean; now: number; look: LookId; half: 'look' | 'stain'; stain: StainKind }

export class StrandDetail {
  private w: Worker | null = null;
  private dead = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined';
  private id = 0;
  private asked: { id: number; key: string; win: DetailWindow } | null = null;
  /** What is on the GPU now: its window, the strands it holds, how much shows. */
  private cur: { tex: Texture; bmp: ImageBitmap; win: DetailWindow; key: string } | null = null;
  /** A window painted and waiting for the one on screen to fade out. */
  private next: { tex: Texture; bmp: ImageBitmap; win: DetailWindow; key: string } | null = null;
  private k = 0;
  private movedAt = 0;
  private lastNow = -1;
  private readonly u: DetailUniforms;
  private readonly blank: Texture;
  private readonly wake: () => void;
  constructor(u: DetailUniforms, blank: Texture, wake: () => void) { this.u = u; this.blank = blank; this.wake = wake; }

  /** The window's own key: the strands it holds (a window of another look, stain or half is no use). */
  static keyOf(look: LookId, half: 'look' | 'stain', stain: StainKind): string { return `${look}|${half}|${stain}`; }

  /** One frame. True while the window fades or a new one is being painted (another frame is wanted). */
  step(f: DetailFrame): boolean {
    const dt = this.lastNow < 0 ? 0 : Math.min(100, f.now - this.lastNow); this.lastNow = f.now;
    if (f.moving || this.movedAt === 0) this.movedAt = f.now;
    const key = StrandDetail.keyOf(f.look, f.half, f.stain);
    const rect = f.calm ? visibleUvRect(f.camera, f.plate, f.side) : null;
    const want = rect ? wantWindow(rect, f.devW) : null;
    // what is shown: the window on screen while it holds what the screen wears; gone for a stain or look in the middle of changing
    const shows = !!this.cur && this.cur.key === key && f.calm && (this.next === null) && !(rect && !want);
    this.k = stepDetailFade(this.k, shows ? 1 : 0, dt);
    // a faded-out window is let go (a stale one, or the view zoomed out), a waiting one takes its place
    if (this.k === 0) {
      if (this.next && (this.next.key === key)) { this.drop(this.cur); this.cur = this.next; this.next = null; this.u.uStrD.value = this.cur.tex; }
      else if (this.next) { this.drop(this.next); this.next = null; }
      if (this.cur && (this.cur.key !== key || (rect && !want))) { this.drop(this.cur); this.cur = null; this.u.uStrD.value = this.blank; }
    }
    if (this.cur) {
      const w = this.cur.win;
      this.u.uDetHalf.value = this.cur.key.split('|')[1] === 'stain' ? 1 : 0;
      this.u.uDet.value.set(w.u, w.v, w.s, this.k);
    } else this.u.uDet.value.set(0, 0, 1, 0);
    // ask for a window once the camera has rested, if none serves what the screen shows
    const rested = f.now - this.movedAt >= DETAIL_REST_MS;
    const serving = (w: DetailWindow | null, k: string): boolean => !!w && k === key && !!rect && windowServes(w, rect, f.devW);
    const need = !!want && rested && !this.dead && !serving(this.cur?.win ?? null, this.cur?.key ?? '') && !serving(this.next?.win ?? null, this.next?.key ?? '');
    if (need && want && !(this.asked && this.asked.key === key && serving(this.asked.win, key))) this.ask(want, key, f);
    // (frames are wanted while it fades and while the camera has not yet rested for the first ask; the worker's answer wakes the clock itself)
    return this.k !== (shows ? 1 : 0) || (f.calm && !!want && !rested);
  }

  private ask(win: DetailWindow, key: string, f: DetailFrame): void {
    try {
      if (!this.w) {
        this.w = new Worker(new URL('./strand-detail-worker.ts', import.meta.url), { type: 'module' });
        this.w.onmessage = (e: MessageEvent<{ id: number; bmp?: ImageBitmap; error?: string }>) => this.land(e.data);
        this.w.onerror = () => { this.dead = true; this.asked = null; };
      }
      const ask: DetailAsk = { id: ++this.id, look: f.look, stain: f.stain, half: f.half, u: win.u, v: win.v, s: win.s };
      this.asked = { id: this.id, key, win };
      this.w.postMessage(ask);
    } catch { this.dead = true; this.asked = null; }
  }
  private land(d: { id: number; bmp?: ImageBitmap; error?: string }): void {
    const a = this.asked;
    if (!a || a.id !== d.id) { d.bmp?.close(); return; }
    this.asked = null;
    if (!d.bmp) { this.dead = true; return; }
    // (the bitmap is premultiplied and flipped already; one level, linear: the window is shown at about one texel a pixel, never smaller)
    const tex = new Texture();
    tex.image = d.bmp; tex.flipY = false; tex.premultiplyAlpha = false; tex.generateMipmaps = false;
    tex.minFilter = LinearFilter; tex.magFilter = LinearFilter; tex.needsUpdate = true;
    this.drop(this.next); this.next = { tex, bmp: d.bmp, win: a.win, key: a.key };
    this.wake();
  }
  private drop(w: { tex: Texture; bmp: ImageBitmap } | null): void { if (!w) return; w.tex.dispose(); w.bmp.close(); }
  /** The scene's pictures are gone (a lost context): the window is painted again when the camera next rests. */
  reset(): void { this.drop(this.cur); this.drop(this.next); this.cur = null; this.next = null; this.k = 0; this.asked = null; this.u.uStrD.value = this.blank; this.u.uDet.value.set(0, 0, 1, 0); }
  dispose(): void { this.reset(); this.w?.terminate(); this.w = null; }
}

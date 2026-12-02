// The page's side of the strand detail window (strand-detail.ts): asks the worker for a window once the camera rests on a zoomed view, shows it over the plate's strands (plate.ts uDet), fades it
// out when what it holds stops being what the screen wears (a look, a stain or a crossfade), and lets it go when the view zooms back out.
import { Texture, LinearFilter, LinearMipmapLinearFilter, type Camera, type Object3D, type Vector4 } from 'three';
import { DETAIL_REST_MS, stepDetailFade, visibleUvRect, wantWindow, windowServes, type DetailWindow } from './strand-detail.ts';
import type { DetailAsk, DetailTissue } from './strand-detail-worker.ts';
import type { LookId } from '../../looks/looks.ts';
import { triEase, type StainKind } from './trichrome.ts';

/** The plate shader's window uniforms (plate.ts). */
export interface DetailUniforms { uStrD: { value: Texture }; uDet: { value: Vector4 }; uDetHalf: { value: number }; mapD: { value: Texture }; uDetT: { value: number } }
/** What one frame tells the window about the scene. `calm`: nothing of the plate is changing (no crossfade, the stain at rest, the lobule shown). */
export interface DetailFrame {
  camera: Camera; plate: Object3D; side: number; devW: number; moving: boolean; calm: boolean; now: number; look: LookId; half: 'look' | 'stain'; stain: StainKind;
  /** The tissue plate on screen (its key and the state it was painted for), repeated in the window when given. */
  plateKey: string; tissue: DetailTissue | null;
  /** What the screen is about to wear while a plate crosses in (its key, half, stain and the state it was painted for): its window is painted DURING the crossing, so the fine fibres return with the new
   *  stain instead of a paint after it. Null when nothing is crossing. */
  ahead?: { plateKey: string; half: 'look' | 'stain'; stain: StainKind; tissue: DetailTissue | null } | null;
}

/** A window's pictures: the strands', and the tissue plate's when it was painted too. */
interface Held { tex: Texture; tissue: Texture | null; win: DetailWindow; key: string }

export class StrandDetail {
  private w: Worker | null = null;
  private dead = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined';
  private id = 0;
  private asked: { id: number; key: string; win: DetailWindow } | null = null;
  /** What is on the GPU now: its window, the strands it holds, how much shows. */
  private cur: Held | null = null;
  /** A window painted and waiting for the one on screen to fade out. */
  private next: Held | null = null;
  private k = 0;
  private movedAt = 0;
  private lastNow = -1;
  private readonly u: DetailUniforms;
  private readonly blank: Texture;
  private readonly wake: () => void;
  constructor(u: DetailUniforms, blank: Texture, wake: () => void) { this.u = u; this.blank = blank; this.wake = wake; }

  /** The window's own key: the strands it holds (a window of another look, stain or half is no use). */
  static keyOf(plateKey: string, half: 'look' | 'stain', stain: StainKind): string { return `${plateKey}|${half}|${stain}`; }

  /** One frame. True while the window fades or a new one is being painted (another frame is wanted). */
  step(f: DetailFrame): boolean {
    const dt = this.lastNow < 0 ? 0 : Math.min(100, f.now - this.lastNow); this.lastNow = f.now;
    if (f.moving || this.movedAt === 0) this.movedAt = f.now;
    const key = StrandDetail.keyOf(f.plateKey, f.half, f.stain);
    const rect = f.calm ? visibleUvRect(f.camera, f.plate, f.side) : null;
    const want = rect ? wantWindow(rect, f.devW) : null;
    // what is shown: the window on screen while it holds what the screen wears; gone for a stain or look in the middle of changing
    const shows = !!this.cur && this.cur.key === key && f.calm && (this.next === null) && !(rect && !want);
    this.k = stepDetailFade(this.k, shows ? 1 : 0, dt);
    // a faded-out window is let go (a stale one, or the view zoomed out), a waiting one takes its place
    if (this.k === 0) {
      if (this.next && this.next.key === key) {
        this.drop(this.cur); this.cur = this.next; this.next = null;
        this.u.uStrD.value = this.cur.tex; this.u.mapD.value = this.cur.tissue ?? this.blank; this.u.uDetT.value = this.cur.tissue ? 1 : 0;
      }
      else if (this.next) { this.drop(this.next); this.next = null; }
      if (this.cur && (this.cur.key !== key || (rect && !want))) { this.drop(this.cur); this.cur = null; this.u.uStrD.value = this.blank; this.u.mapD.value = this.blank; this.u.uDetT.value = 0; }
    }
    if (this.cur) {
      const w = this.cur.win;
      this.u.uDetHalf.value = this.cur.key.split('|').slice(-2)[0] === 'stain' ? 1 : 0;
      // (the window's share runs on the stain's own curve, trichrome.ts triEase, with its time)
      this.u.uDet.value.set(w.u, w.v, w.s, triEase(this.k));
    } else this.u.uDet.value.set(0, 0, 1, 0);
    // ask for a window once the camera has rested, if none serves what the screen shows
    const rested = f.now - this.movedAt >= DETAIL_REST_MS;
    const serving = (w: DetailWindow | null, k: string): boolean => !!w && k === key && !!rect && windowServes(w, rect, f.devW);
    const need = !!want && rested && !this.dead && !serving(this.cur?.win ?? null, this.cur?.key ?? '') && !serving(this.next?.win ?? null, this.next?.key ?? '');
    if (need && want && !(this.asked && this.asked.key === key && serving(this.asked.win, key))) this.ask(want, key, f);
    // while a plate crosses in, the window for what it brings is painted now (the camera has rested), so it is waiting when the crossing ends
    const ah = f.ahead ?? null, aKey = ah ? StrandDetail.keyOf(ah.plateKey, ah.half, ah.stain) : '';
    const aRect = ah && !f.moving ? visibleUvRect(f.camera, f.plate, f.side) : null, aWant = aRect ? wantWindow(aRect, f.devW) : null;
    const aServed = (w: DetailWindow | null, k: string): boolean => !!w && k === aKey && !!aRect && windowServes(w, aRect, f.devW);
    const aNeed = !!ah && !!aWant && rested && !this.dead && !aServed(this.cur?.win ?? null, this.cur?.key ?? '') && !aServed(this.next?.win ?? null, this.next?.key ?? '');
    if (ah && aWant && aNeed && !(this.asked && aServed(this.asked.win, this.asked.key))) {
      this.ask(aWant, aKey, { ...f, half: ah.half, stain: ah.stain, tissue: ah.tissue });
    }
    // (frames are wanted while it fades and while the camera has not yet rested for the first ask; the worker's answer wakes the clock itself)
    return this.k !== (shows ? 1 : 0) || (f.calm && !!want && !rested);
  }

  private ask(win: DetailWindow, key: string, f: DetailFrame): void {
    try {
      if (!this.w) {
        this.w = new Worker(new URL('./strand-detail-worker.ts', import.meta.url), { type: 'module' });
        this.w.onmessage = (e: MessageEvent<{ id: number; bmp?: ImageBitmap; tbmp?: ImageBitmap; error?: string }>) => this.land(e.data);
        this.w.onerror = () => { this.dead = true; this.asked = null; };
      }
      const ask: DetailAsk = { id: ++this.id, look: f.look, stain: f.stain, half: f.half, u: win.u, v: win.v, s: win.s, ...(f.tissue ? { tissue: f.tissue } : {}) };
      this.asked = { id: this.id, key, win };
      this.w.postMessage(ask);
    } catch { this.dead = true; this.asked = null; }
  }
  private land(d: { id: number; bmp?: ImageBitmap; tbmp?: ImageBitmap; error?: string }): void {
    const a = this.asked;
    if (!a || a.id !== d.id) { d.bmp?.close(); d.tbmp?.close(); return; }
    this.asked = null;
    if (!d.bmp) { this.dead = true; return; }
    this.drop(this.next); this.next = { tex: picture(d.bmp, false), tissue: d.tbmp ? picture(d.tbmp, true) : null, win: a.win, key: a.key };
    this.wake();
  }
  private drop(w: Held | null): void { if (!w) return; w.tex.dispose(); w.tissue?.dispose(); }
  /** The scene's pictures are gone (a lost context): the window is painted again when the camera next rests. */
  reset(): void {
    this.drop(this.cur); this.drop(this.next); this.cur = null; this.next = null; this.k = 0; this.asked = null;
    this.u.uStrD.value = this.blank; this.u.mapD.value = this.blank; this.u.uDetT.value = 0; this.u.uDet.value.set(0, 0, 1, 0);
  }
  dispose(): void { this.reset(); this.w?.terminate(); this.w = null; }
}

/** A window's bitmap as a texture (it is premultiplied and flipped already). The strands' picture is one level, linear: it is shown at about one texel a pixel,
 *  never smaller. The tissue's has its levels (the plate shader's blurs read them). The bitmap is let go once the GPU has it: a window is two 26 MB pictures,
 *  and a lost context drops the window (reset) and paints it again. */
function picture(bmp: ImageBitmap, levels: boolean): Texture {
  const tex = new Texture();
  tex.image = bmp; tex.flipY = false; tex.premultiplyAlpha = false; tex.generateMipmaps = levels;
  tex.minFilter = levels ? LinearMipmapLinearFilter : LinearFilter; tex.magFilter = LinearFilter; tex.anisotropy = levels ? 4 : 1;
  tex.onUpdate = () => { bmp.close(); };
  tex.needsUpdate = true;
  return tex;
}

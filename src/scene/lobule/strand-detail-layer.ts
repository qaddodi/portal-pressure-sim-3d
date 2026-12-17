// The page's side of the strand detail window (strand-detail.ts): asks the worker for a window once the camera rests on a zoomed view, shows it over the plate's strands (plate.ts uDet), fades it
// out when what it holds stops being what the screen wears (a look, a stain or a crossfade), and lets it go when the view zooms back out.
import type { Camera, Object3D, Texture, Vector4 } from 'three';
import { DETAIL_REST_MS, stepDetailFade, wantWindow, windowServes, type DetailWindow } from './strand-detail.ts';
import { visibleUvRect } from './strand-window.ts';
import type { DetailAsk, DetailReply, DetailTissue } from './strand-detail-worker.ts';
import type { PicturePixels } from './mip-chain.ts';
import { bytesTexture, layIn, sendAhead, stepUpload, type TextureUploader } from '../materials/warm.ts';
import type { LookId } from '../../looks/looks.ts';
import { triEase, type StainKind } from './trichrome.ts';
import { clock } from '../../clock/frame.ts';

/** The plate shader's window uniforms (plate.ts): the window on top (uStrD, mapD, uDet, uDetT) and the one under it (uStrD0, mapD0, uDet0, uDetT0) that a new window of the same strands
 *  crosses over, so a pan never takes the fine fibres away and back (Mohammad, 4 Dec 2026: "it happens when i pan to a new location while zoomed in in the lobule; only the perisinusoidal
 *  fibrosis bands kinda fade out and in again"). uDetHalf is both windows' half (the one under is only ever the same strands as the one on top). */
export interface DetailUniforms {
  uStrD: { value: Texture }; uDet: { value: Vector4 }; uDetHalf: { value: number }; mapD: { value: Texture }; uDetT: { value: number };
  uStrD0: { value: Texture }; uDet0: { value: Vector4 }; mapD0: { value: Texture }; uDetT0: { value: number };
}
/** What one frame tells the window about the scene. `calm`: nothing of the plate is changing (no crossfade, the stain at rest, the lobule shown). */
export interface DetailFrame {
  camera: Camera; plate: Object3D; side: number; devW: number; moving: boolean; calm: boolean; now: number; look: LookId; half: 'look' | 'stain'; stain: StainKind;
  /** The lobule is drawn (its view up, its group visible). Off it nothing is asked of the worker, the coming plate's window neither: on the body after a sinusoid slide's patient
   *  change, that window was painted for the body's camera, dropped as not the plate on screen and asked again, for ever (his 12 Dec fd652199 run, Ascites 7: 40 s on "fine fibres"). */
  shown: boolean;
  /** The tissue plate on screen (its key and the state it was painted for), repeated in the window when given. */
  plateKey: string; tissue: DetailTissue | null;
  /** What the screen is about to wear while a plate crosses in (its key, half, stain and the state it was painted for): its window is painted DURING the crossing,
   *  so the fine fibres return with the new stain instead of a paint after it. Null when nothing is crossing. */
  ahead?: { plateKey: string; half: 'look' | 'stain'; stain: StainKind; tissue: DetailTissue | null } | null;
  /** The snapshot's direct landing (micro3d/lobule3d.ts setLobuleAtOnce): a window lands whole in the next frame, sent with the one draw, and the frames go on while it is painted. */
  atOnce?: boolean;
}

/** A window's pictures: the strands', and the tissue plate's when it was painted too; `up` sends them to the GPU a frame's share at a time, null once sent (or where nothing sends ahead). */
interface Held { tex: Texture; tissue: Texture | null; win: DetailWindow; key: string; up: TextureUploader | null }

export class StrandDetail {
  private w: Worker | null = null;
  private dead = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined';
  private id = 0;
  private asked: { id: number; key: string; win: DetailWindow } | null = null;
  /** The window on top: its window, the strands it holds, how much shows (k). */
  private cur: Held | null = null;
  /** The window under it: the one a new window of the same strands crosses over (the pan's old view), and how much of it shows (k0). It leaves once the new one is whole. */
  private under: Held | null = null;
  /** A window painted and waiting to go on top. */
  private next: Held | null = null;
  /** A window painted and still being sent to the GPU, a frame's share at a time: it becomes `next` once all of it is there, so no frame draws it before (a draw would send it whole). */
  private sending: Held | null = null;
  private k = 0;
  private k0 = 0;
  private movedAt = 0;
  private lastNow = -1;
  /** Landed at once (DetailFrame atOnce), as the last frame asked. */
  private once = false;
  private readonly u: DetailUniforms;
  private readonly blank: Texture;
  private readonly wake: () => void;
  constructor(u: DetailUniforms, blank: Texture, wake: () => void) { this.u = u; this.blank = blank; this.wake = wake; }

  /** The window's own key: the strands it holds (a window of another look, stain or half is no use). */
  static keyOf(plateKey: string, half: 'look' | 'stain', stain: StainKind): string { return `${plateKey}|${half}|${stain}`; }

  /** One frame. True while a window fades or a new one is being painted (another frame is wanted). */
  step(f: DetailFrame): boolean {
    const dt = this.lastNow < 0 ? 0 : Math.min(clock.hitchCap(100), f.now - this.lastNow); this.lastNow = f.now;
    this.once = !!f.atOnce;
    // (a window being sent: this frame's share of it, and it waits on top only once the GPU has all of it)
    // (the frame it is all there asks for the next too, as the worker's answer did: the window goes on top and fades in from there)
    const sendingMore = !!this.sending?.up && stepUpload(this.sending.up), sentNow = !!this.sending && !sendingMore;
    if (sentNow) { this.drop(this.next); this.next = this.sending; this.next!.up = null; this.sending = null; }
    if (f.moving || this.movedAt === 0) this.movedAt = f.now;
    const key = StrandDetail.keyOf(f.plateKey, f.half, f.stain);
    const rect = f.calm ? visibleUvRect(f.camera, f.plate, f.side) : null;
    const want = rect ? wantWindow(rect, f.devW) : null;
    // what is shown: the window on screen while it holds what the screen wears; gone for a stain or look in the middle of changing, or a view zoomed back out
    const fits = f.calm && !(rect && !want);
    // a new window of the SAME strands (a pan or a zoom has moved the view): it crosses over the one on screen, which stays whole under it until it is whole, so what both windows
    // cover never drops to the plate's own softer picture in between (it used to fade the old one out to nothing first, then the new one in: the perisinusoidal strokes and the fine
    // fibres went soft and came back after every pan)
    // (one crossing at a time: a window that lands while one is still crossing waits on top's whole, a few frames)
    const top = this.cur, same = !!this.next && this.next.key === key && fits && !!top && top.key === key;
    if (top && same && this.k > 0 && (this.under === null || this.k >= 1)) {
      this.drop(this.under); this.under = top; this.k0 = this.k;
      this.u.uStrD0.value = top.tex; this.u.mapD0.value = top.tissue ?? this.blank; this.u.uDetT0.value = this.u.uDetT.value;
      this.cur = null; this.k = 0;
    }
    const shows = !!this.cur && this.cur.key === key && fits && (this.next === null || (this.next.key === key && this.k > 0));
    this.k = this.once ? (shows ? 1 : 0) : stepDetailFade(this.k, shows ? 1 : 0, dt);
    // a faded-out window is let go (a stale one, or the view zoomed out), a waiting one takes its place
    if (this.k === 0) {
      if (this.next && this.next.key === key) {
        this.drop(this.cur); this.cur = this.next; this.next = null;
        this.u.uStrD.value = this.cur.tex; this.u.mapD.value = this.cur.tissue ?? this.blank; this.u.uDetT.value = this.cur.tissue ? 1 : 0;
      }
      else if (this.next) { this.drop(this.next); this.next = null; }
      if (this.cur && (this.cur.key !== key || (rect && !want))) { this.drop(this.cur); this.cur = null; this.u.uStrD.value = this.blank; this.u.mapD.value = this.blank; this.u.uDetT.value = 0; }
    }
    // the window under leaves once the one on top is whole (it is held whole until then), or with it when the strands change or the view zooms out
    const underStays = !!this.under && this.under.key === key && fits && !!this.cur && this.k < 1;
    if (this.under) {
      this.k0 = underStays ? this.k0 : this.once ? 0 : stepDetailFade(this.k0, 0, dt);
      if (this.k0 === 0) { this.drop(this.under); this.under = null; this.u.uStrD0.value = this.blank; this.u.mapD0.value = this.blank; this.u.uDetT0.value = 0; }
    }
    if (this.cur) {
      const w = this.cur.win;
      this.u.uDetHalf.value = this.cur.key.split('|').slice(-2)[0] === 'stain' ? 1 : 0;
      // (the window's share runs on the stain's own curve, trichrome.ts triEase, with its time)
      this.u.uDet.value.set(w.u, w.v, w.s, triEase(this.k));
    } else this.u.uDet.value.set(0, 0, 1, 0);
    if (this.under) { const w = this.under.win; this.u.uDet0.value.set(w.u, w.v, w.s, triEase(this.k0)); } else this.u.uDet0.value.set(0, 0, 1, 0);
    // ask for a window once the camera has rested, if none serves what the screen shows
    const rested = f.now - this.movedAt >= DETAIL_REST_MS;
    const serving = (w: DetailWindow | null, k: string): boolean => !!w && k === key && !!rect && windowServes(w, rect, f.devW);
    const need = !!want && rested && !this.dead && !serving(this.cur?.win ?? null, this.cur?.key ?? '') && !serving(this.next?.win ?? null, this.next?.key ?? '')
      && !serving(this.sending?.win ?? null, this.sending?.key ?? '');
    if (need && want && !(this.asked && this.asked.key === key && serving(this.asked.win, key))) this.ask(want, key, f);
    // while a plate crosses in, the window for what it brings is painted now (the camera has rested), so it is waiting when the crossing ends
    const ah = f.ahead ?? null, aKey = ah ? StrandDetail.keyOf(ah.plateKey, ah.half, ah.stain) : '';
    const aRect = ah && f.shown && !f.moving ? visibleUvRect(f.camera, f.plate, f.side) : null, aWant = aRect ? wantWindow(aRect, f.devW) : null;
    const aServed = (w: DetailWindow | null, k: string): boolean => !!w && k === aKey && !!aRect && windowServes(w, aRect, f.devW);
    const aNeed = !!ah && !!aWant && rested && !this.dead && !aServed(this.cur?.win ?? null, this.cur?.key ?? '') && !aServed(this.next?.win ?? null, this.next?.key ?? '')
      && !aServed(this.sending?.win ?? null, this.sending?.key ?? '');
    if (ah && aWant && aNeed && !(this.asked && aServed(this.asked.win, this.asked.key))) {
      this.ask(aWant, aKey, { ...f, half: ah.half, stain: ah.stain, tissue: ah.tissue });
    }
    // (frames are wanted while a window fades and while the camera has not yet rested for the first ask; the worker's answer wakes the clock itself)
    // (landed at once, a window being painted is the picture's data: the frames go on until it is in, and the snapshot's settle waits on the micro's 'detail', debug/snapshot/host.ts)
    return this.k !== (shows ? 1 : 0) || !!this.under || (f.calm && !!want && !rested) || sendingMore || sentNow || (this.once && !!this.asked);
  }

  private ask(win: DetailWindow, key: string, f: DetailFrame): void {
    try {
      if (!this.w) {
        this.w = new Worker(new URL('./strand-detail-worker.ts', import.meta.url), { type: 'module' });
        this.w.onmessage = (e: MessageEvent<DetailReply>) => this.land(e.data);
        this.w.onerror = () => { this.dead = true; this.asked = null; };
      }
      const ask: DetailAsk = { id: ++this.id, look: f.look, stain: f.stain, half: f.half, u: win.u, v: win.v, s: win.s, ...(f.tissue ? { tissue: f.tissue } : {}) };
      this.asked = { id: this.id, key, win };
      this.w.postMessage(ask);
    } catch { this.dead = true; this.asked = null; }
  }
  private land(d: DetailReply): void {
    const a = this.asked;
    if (!a || a.id !== d.id) return;
    this.asked = null;
    if (!d.pic) { this.dead = true; return; }
    const tex = picture(d.pic, 'lobule strand window'), tissue = d.tpic ? picture(d.tpic, 'lobule tissue window') : null;
    // (sent ahead, a band at a time under the frame's share, before any frame draws it; where nothing sends ahead (node), it waits on top at once, as before)
    // (landed at once: the one draw sends it whole)
    this.drop(this.sending); this.sending = { tex, tissue, win: a.win, key: a.key, up: this.once ? null : sendAhead(tissue ? [tex, tissue] : [tex]) };
    this.wake();
  }
  private drop(w: Held | null): void { if (!w) return; w.up?.dispose(); w.tex.dispose(); w.tissue?.dispose(); }
  /** The scene's pictures are gone (a lost context): the window is painted again when the camera next rests. */
  reset(): void {
    this.drop(this.cur); this.drop(this.under); this.drop(this.next); this.drop(this.sending);
    this.cur = null; this.under = null; this.next = null; this.sending = null; this.k = 0; this.k0 = 0; this.asked = null;
    this.u.uStrD.value = this.blank; this.u.mapD.value = this.blank; this.u.uDetT.value = 0; this.u.uDet.value.set(0, 0, 1, 0);
    this.u.uStrD0.value = this.blank; this.u.mapD0.value = this.blank; this.u.uDetT0.value = 0; this.u.uDet0.value.set(0, 0, 1, 0);
  }
  dispose(): void { this.reset(); this.w?.terminate(); this.w = null; }
}

/** A window's picture as a texture: its bytes as the worker made them (flipped and premultiplied already; the tissue's with its levels, which the plate shader's blurs read; the strands'
 *  one level, linear, shown at about one texel a pixel). The bytes are let go once the GPU has them: a window is two 26 MB pictures, and a lost context drops the window (reset) and paints it
 *  again. */
function picture(p: PicturePixels, name: string): Texture {
  const pic = { ...p, close: () => undefined }, tex = bytesTexture(pic);
  layIn(tex, pic);
  tex.name = name; tex.anisotropy = p.levels?.length ? 4 : 1;
  tex.onUpdate = () => { pic.data = NONE; pic.levels = null; tex.mipmaps = []; };
  return tex;
}
const NONE = new Uint8Array(0);

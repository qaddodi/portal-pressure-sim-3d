// The phone's card sheet (docs/approved/widget-cards.md, Q2) under the finger, and where it stands on a phone held sideways (Fable card review 1 Dec, recs 9 and 5).
// Rec 9: a sideways swipe moved nothing until the finger lifted (40 px), then the card left. Now the card on screen follows the finger from its first 8 px, fading as it goes; on the let-go
// it either carries on out at the finger's own speed while the next card comes in, or eases home. The pull down to close is the one every sheet shares (shell/sheet-swipe.ts), wired by
// WidgetsUi.tsx; a vertical move is that pull (or the card's scroll), a sideways one is this. What is written while the finger moves is the card's `translate` and `opacity`, by the clock
// (menu/motion.ts follow and glide), never through React state.
// The glass's height (stageHeight): the tallest card still on screen, the one leaving included, so a taller card on its way out stays inside the glass; once it has gone the glass eases
// to the new card's height (widgets.css `.wg-stage` transition). Never a snap.
// Rec 5: a phone on its side keeps the laptop's bars and side cards (surface/mode.ts), so the card is the left column's one card (docs/approved/landscape-phone.md: one column at the
// left, a slide card's width), from under the top bar to over the foot, centred top to bottom; it scrolls up and down under the finger when it is taller than that room.
// @ts-ignore plain JS copied from the 2D app
import { releaseSpeed, carryCurve, cssCurve, D_SMALL } from '../tests/copied/ease.copied.js';
import { follow, glide, type Glide } from '../menu/motion.ts';
import { clock } from '../../clock/frame.ts';
import { readMetric } from '../layout-snap.ts';
import type { DeviceClass, Rect, Viewport } from '../layout/device.ts';
import { panelBand } from '../surface/panel-place.ts';
import { slideCardW } from '../layout/slide-scale.ts';

/** A phone held sideways: the card stands in the left column (rec 5). */
export const sidewaysHere = (device: DeviceClass): boolean => device === 'phone-landscape';

/** The left column's room on a phone held sideways: the band every left-column panel stands in (under the top bar, over the foot and its pill), a slide card's width there
 *  (sideColW: 38 % of the screen, 290 to 360 px), as the talk's one column is. */
export function sidePlace(vp: Viewport): Rect {
  const b = panelBand(vp, 'phone-landscape');
  return { x: b.left, y: b.top, w: slideCardW(vp), h: Math.max(0, b.bottom - b.top) };
}

/** How far the finger must take the card for the let-go to step (px, or that share of the card's width if less), and how fast a shorter flick must be going (px per ms) and how far. */
export const STEP_PX = 80, STEP_SHARE = 0.25, FLICK_SPEED = 0.35, FLICK_PX = 20, MOVE = 8;
/** How much the card fades over a whole card's width of drag (it never goes below half while the finger holds it). */
export const DRAG_FADE = 0.5;
/** How much further than where the finger let go a stepped card travels as it fades out (px). */
export const FLING_PX = 60;

/** The let-go: 1 (a swipe left: the next card), -1 (right: the card before) or 0 (home). `dx` px moved, `speed` px per ms along +x as the finger lifted, `width` the card's. */
export function stepOf(dx: number, speed: number, width: number): -1 | 0 | 1 {
  const far = Math.abs(dx) >= Math.min(STEP_PX, width * STEP_SHARE);
  const flick = Math.abs(dx) >= FLICK_PX && Math.abs(speed) >= FLICK_SPEED && Math.sign(speed) === Math.sign(dx);
  if (!far && !flick) return 0;
  return dx < 0 ? 1 : -1;
}
/** The card's opacity `dx` px from home. */
export const dragOpacity = (dx: number, width: number): number => 1 - DRAG_FADE * Math.min(1, Math.abs(dx) / Math.max(1, width));

/** The glass's height for the stage: the tallest card on screen (`heights` of the cards present, the leaving ones included), bounded by the room (`max`, Infinity: none). */
export function stageHeight(heights: readonly number[], max = Infinity): number {
  const h = heights.reduce((a, b) => Math.max(a, b), 0);
  return Math.round(Math.min(max, h));
}

/** Presses on these keep their own: a button, a tab, a field, a slider. The chart is not one of them: a swipe from the picture steps the card too. */
export const OWN = 'button, input, select, textarea, [role="slider"], [role="tab"], [contenteditable], .range-wrap';

export interface CardSwipe {
  /** read at the touch: the sheet is up and shows cards (not the readings) */
  enabled(): boolean;
  /** the card on screen (the one the finger takes) */
  card(): HTMLElement | null;
  /** step to the card after (1) or before (-1); the stepped card is already marked `data-flung`, so its leaving is this glide's and not the stylesheet's */
  step(dir: 1 | -1): void;
  tag?: string;
}

const put = (el: HTMLElement, x: number, o: number) => {
  el.style.translate = x ? `${x.toFixed(2)}px 0px` : '';
  el.style.opacity = o < 1 ? o.toFixed(3) : '';
};

/** Wires the sideways swipe to the sheet (`el`, where a finger starts it). Pointer events: a finger, a pen or a mouse. Returns the remover. */
export function attachCardSwipe(el: HTMLElement, api: CardSwipe): () => void {
  const tag = api.tag ?? 'wg-swipe';
  type St = { id: number; x: number; y: number; on: boolean; dx: number; w: number; card: HTMLElement | null; trail: [number, number][]; m: ReturnType<typeof follow> | null };
  let st: St | null = null, swallow = 0;
  const runs = new Set<Glide>();
  const run = (o: Parameters<typeof glide>[0]) => { const g = glide({ ...o, done: () => { runs.delete(g); o.done?.(); } }); runs.add(g); return g; };

  const onDown = (e: PointerEvent) => {
    st = null;
    if ((e.pointerType === 'mouse' && e.button !== 0) || !e.isPrimary || !api.enabled()) return;
    const t = e.target instanceof Element ? e.target : null;
    if (!t || t.closest(OWN)) return;
    st = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, dx: 0, w: 1, card: null, trail: [], m: null };
  };
  const onMove = (e: PointerEvent) => {
    const s = st;
    if (!s || e.pointerId !== s.id) return;
    if (e.pointerType === 'mouse' && !(e.buttons & 1)) { end(e); return; }
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.on) {
      if (Math.hypot(dx, dy) < MOVE) return;
      // (vertical: the sheet's pull down, or the card's scroll)
      if (Math.abs(dx) <= Math.abs(dy)) { st = null; return; }
      const card = api.card();
      if (!card) { st = null; return; }
      s.on = true; s.card = card; s.w = Math.max(1, readMetric(card, 'offsetWidth'));
      s.m = follow((v) => put(card, v, dragOpacity(v, s.w)), tag);
      try { el.setPointerCapture(e.pointerId); } catch { /* (the pointer is gone) */ }
    }
    // (the card follows from where the claim began, so it never jumps by the 8 px the claim took)
    s.dx = dx - Math.sign(dx) * MOVE;
    s.trail.push([clock.now(), e.clientX]); if (s.trail.length > 8) s.trail.shift();
    s.m!.set(s.dx);
  };
  const end = (e?: PointerEvent) => {
    const s = st;
    if (!s || (e && e.pointerId !== s.id)) return;
    st = null;
    if (!s.on || !s.card) return;
    swallow = clock.now() + 350;
    s.m?.flush(); s.m?.stop();
    const card = s.card, from = s.dx, o0 = dragOpacity(from, s.w);
    // (px per ms along +x as the finger lifted: the card carries it on)
    const speed: number = e && e.type === 'pointerup' ? releaseSpeed(s.trail, clock.now()) : 0;
    const dir = e && e.type === 'pointerup' ? stepOf(from, speed, s.w) : 0;
    if (dir) {
      // on out, at the finger's speed, fading to nothing, while the next card comes in from the other side (its own entrance, widgets.css)
      const to = from + Math.sign(from) * FLING_PX;
      const curve = cssCurve(carryCurve(speed, to - from, D_SMALL) as string) as (u: number) => number;
      card.dataset.flung = '';
      run({ ms: D_SMALL, curve, tag, apply: (k) => put(card, from + (to - from) * k, o0 * (1 - k)) });
      api.step(dir);
      return;
    }
    // home
    const curve = cssCurve(carryCurve(speed, -from, D_SMALL) as string) as (u: number) => number;
    run({ ms: D_SMALL, curve, tag, apply: (k) => put(card, from * (1 - k), o0 + (1 - o0) * k), done: () => put(card, 0, 1) });
  };
  const onLost = (e: PointerEvent) => { if (e.target === el) end(e); };
  // (the click a drag's release makes is not a tap)
  const onClick = (e: MouseEvent) => { if (clock.now() < swallow) { swallow = 0; e.stopPropagation(); e.preventDefault(); } };
  const onCancel = (e: PointerEvent) => end(e);
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', onCancel);
  el.addEventListener('lostpointercapture', onLost);
  el.addEventListener('click', onClick, true);
  return () => {
    el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerup', end);
    el.removeEventListener('pointercancel', onCancel); el.removeEventListener('lostpointercapture', onLost); el.removeEventListener('click', onClick, true);
    for (const g of runs) g.stop();
    runs.clear(); st?.m?.stop();
  };
}

// The phone's card sheet (docs/approved/widget-cards.md, Q2) under the finger, and where it stands on a phone held sideways (Fable card review 1 Dec, recs 9 and 5).
// Cards slide like cards (owner, 1 Dec 3:59 PM: "i want it to be like swiping cards, no fade please"): the card before and the card after already stand beside the one on screen, drawn
// and out of sight past the sheet's edges (WidgetsUi.tsx FootWidgets, slots prev and next). A sideways drag moves all three together with the finger, side by side, with nothing faded; on
// the let-go past a quarter of the card (or a flick) the slots move on by one, each card gliding from where the finger left it to its new place (`translate` from the finger eases to 0 while
// the slot's `transform` eases to its new place, on the same curve and time, so the sum runs straight); a shorter drag eases home. The arrow keys and a group that lands on a neighbour take
// the same slide; a jump to a card further away slides the old one out and the new one in, side by side (widgets.css wg-jump-*). Nothing on the phone's card fades in or out when it changes.
// What is written while the finger moves is the cards' `translate`, by the clock (menu/motion.ts follow and glide), never through React state.
// The glass's height (stageHeight): the tallest card on screen, so a taller card on its way out or coming in stays inside the glass; it eases (widgets.css `.wg-stage` transition).
// Rec 5: a phone on its side keeps the laptop's bars and side cards (surface/mode.ts), so the card is the left column's one card (docs/approved/landscape-phone.md: one column at the
// left, a slide card's width), from under the top bar to over the foot, centred top to bottom; it scrolls up and down under the finger when it is taller than that room.
// @ts-ignore plain JS copied from the 2D app
import { releaseSpeed, carryCurve, cssCurve, D_SMALL } from '../tests/copied/ease.copied.js';
import { EASE_ARRIVE, EASE_MOVE } from '../motion.ts';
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
/** The gap between a card and the card beside it while they slide, px (widgets.css `.wg-stage .wg-card.slot-prev/next`). */
export const SLIDE_GAP = 12;

/** The let-go: 1 (a swipe left: the next card), -1 (right: the card before) or 0 (home). `dx` px moved, `speed` px per ms along +x as the finger lifted, `width` the card's. */
export function stepOf(dx: number, speed: number, width: number): -1 | 0 | 1 {
  const far = Math.abs(dx) >= Math.min(STEP_PX, width * STEP_SHARE);
  const flick = Math.abs(dx) >= FLICK_PX && Math.abs(speed) >= FLICK_SPEED && Math.sign(speed) === Math.sign(dx);
  if (!far && !flick) return 0;
  return dx < 0 ? 1 : -1;
}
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
  /** the card on screen and the two beside it (the ones the finger moves together) */
  cards(): HTMLElement[];
  /** the card on screen (its width is the slide's) */
  card(): HTMLElement | null;
  /** the finger is taking the cards toward the card after (1) or before (-1), or let go (0): the glass makes room for the taller of the two */
  toward?(dir: -1 | 0 | 1): void;
  /** ms until the glass stands tall enough for the card a finger is bringing in from `dir` (0: it already does). Until then the cards hold within the gap, so the incoming card is never
   *  seen taller than the glass over the groups' row; then they catch the finger up (owner's rule: a card never stands over the groups, 1 Dec) */
  room?(dir: 1 | -1): number;
  /** step to the card after (1) or before (-1), the slots moved in this same task (flushSync), so each card's slide starts from where the finger left it */
  step(dir: 1 | -1): void;
  tag?: string;
}

/** Whether the focus is in a control or a menu that uses the arrow keys itself (a slider, a field, a list of choices, the Vessel menu), so the sheet's card-to-card arrows leave it alone (rec 54). */
export const ARROW_OWNERS = [
  'input', 'select', 'textarea', '[role="slider"]', '[role="listbox"]', '[role="option"]', '[role="tablist"]', '[role="tab"]',
  '[role="radiogroup"]', '[role="menu"]', '[contenteditable]', '[data-popup]',
].join(', ');
export function ownsArrows(t: { closest?(s: string): unknown } | null): boolean { return !!t?.closest?.(ARROW_OWNERS); }

const reducedNow = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const put = (el: HTMLElement, x: number) => { el.style.translate = x ? `${x.toFixed(2)}px 0px` : ''; };
const move = (STEP_CURVE_CSS: string) => cssCurve(STEP_CURVE_CSS) as (u: number) => number;

/** Wires the sideways swipe to the sheet (`el`, where a finger starts it). Pointer events: a finger, a pen or a mouse. Returns the remover. */
export function attachCardSwipe(el: HTMLElement, api: CardSwipe): () => void {
  const tag = api.tag ?? 'wg-swipe';
  type St = { id: number; x: number; y: number; on: boolean; dx: number; w: number; els: HTMLElement[]; way: -1 | 0 | 1; trail: [number, number][];
    m: ReturnType<typeof follow> | null; wait: number; eff: number };
  let st: St | null = null, swallow = 0;
  const runs = new Set<Glide>();
  const run = (o: Parameters<typeof glide>[0]) => { const g = glide({ ...o, done: () => { runs.delete(g); o.done?.(); } }); runs.add(g); return g; };
  const stopRuns = () => { for (const g of runs) g.stop(); runs.clear(); };

  const onDown = (e: PointerEvent) => {
    st = null;
    if ((e.pointerType === 'mouse' && e.button !== 0) || !e.isPrimary || !api.enabled()) return;
    const t = e.target instanceof Element ? e.target : null;
    if (!t || t.closest(OWN)) return;
    st = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, dx: 0, w: 1, els: [], way: 0, trail: [], m: null, wait: 0, eff: 0 };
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
      // (a slide still settling from the last swipe lands at once: its slots have moved already, the finger takes the cards from their places)
      stopRuns();
      s.els = api.cards(); for (const c of s.els) put(c, 0);
      s.on = true; s.w = Math.max(1, readMetric(card, 'offsetWidth'));
      const els = s.els;
      s.m = follow((v) => { for (const c of els) put(c, v); }, tag);
      try { el.setPointerCapture(e.pointerId); } catch { /* (the pointer is gone) */ }
    }
    // (the cards follow from where the claim began, so they never jump by the 8 px the claim took)
    s.dx = dx - Math.sign(dx) * MOVE;
    const way = s.dx < 0 ? 1 : s.dx > 0 ? -1 : 0;
    if (way && way !== s.way) {
      s.way = way; api.toward?.(way);
      const ms = api.room?.(way) ?? 0;
      s.wait = ms > 0 ? clock.now() + ms : 0;
      if (s.wait) tick();
    }
    s.trail.push([clock.now(), e.clientX]); if (s.trail.length > 8) s.trail.shift();
    apply(s);
  };
  // (the offset the cards stand at: the finger's, held within the gap while the glass grows for a taller card, then catching the finger up over D_SMALL)
  const apply = (s: St) => { s.eff = heldOffset(s.dx, s.wait, clock.now()); s.m!.set(s.eff); };
  let ticking: (() => void) | null = null, hold: { release(): void } | null = null;
  const untick = () => { ticking?.(); ticking = null; hold?.release(); hold = null; };
  const tick = () => {
    if (ticking) return;
    hold = clock.hold(`${tag}-room`);
    ticking = clock.on('tween', () => {
      const s = st;
      if (!s?.on) { untick(); return; }
      apply(s);
      if (!s.wait || clock.now() >= s.wait + D_SMALL) { s.wait = 0; untick(); }
    }, -6);
  };
  const end = (e?: PointerEvent) => {
    const s = st;
    if (!s || (e && e.pointerId !== s.id)) return;
    st = null;
    if (!s.on) return;
    swallow = clock.now() + 350;
    untick();
    s.m?.flush(); s.m?.stop();
    const els = s.els, from = s.eff;
    // (px per ms along +x as the finger lifted)
    const speed: number = e && e.type === 'pointerup' ? releaseSpeed(s.trail, clock.now()) : 0;
    const dir = e && e.type === 'pointerup' ? stepOf(from, speed, s.w) : 0;
    api.toward?.(0);
    if (dir) {
      // the slots move on now (each card's transform eases to its new place on --ease-move over --d-small, widgets.css) while the finger's offset eases out on the same curve and time
      api.step(dir);
      const curve = move(EASE_MOVE);
      // (Reduce Motion: the cards crossfade where they stand, so the finger's offset does not ease out across the sheet; widgets.css)
      if (reducedNow()) { for (const c of els) put(c, 0); return; }
      run({ ms: D_SMALL, curve, tag, apply: (k) => { for (const c of els) put(c, from * (1 - k)); }, done: () => { for (const c of els) put(c, 0); } });
      return;
    }
    // home, carrying the finger's speed
    const curve = cssCurve(carryCurve(speed, -from, D_SMALL) as string) as (u: number) => number;
    run({ ms: D_SMALL, curve, tag, apply: (k) => { for (const c of els) put(c, from * (1 - k)); }, done: () => { for (const c of els) put(c, 0); } });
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
    stopRuns(); untick(); st?.m?.stop();
  };
}

const arrive = cssCurve(EASE_ARRIVE) as (u: number) => number;
/** Where the cards stand for a finger `dx` px out, while the glass grows until `wait` (clock ms; 0: it stands tall enough): within the gap until then, so the incoming card stays out of
 *  sight, then catching the finger up over D_SMALL on the arrive curve. */
export function heldOffset(dx: number, wait: number, now: number): number {
  if (!wait) return dx;
  const c = Math.max(-SLIDE_GAP, Math.min(SLIDE_GAP, dx));
  if (now < wait) return c;
  const k = Math.min(1, (now - wait) / D_SMALL);
  return c + (dx - c) * arrive(k);
}

/** The glass's own settle after it is given a new height (widgets.css `.wg-stage` transition: D_SMALL on --ease-move) and a frame's slack. */
export const GLASS_MS = D_SMALL + 30;
/** ms until a glass given `given.h` px at `given.at` (clock ms) stands `need` px tall (bounded by `cap`, the room: a stage that scrolls holds any card), 0 when it does. The one rule
 *  every change of card waits on (FootWidgets: a step, an arrow, a group, a jump; the finger's drag through `room`). */
export function roomMs(given: { h: number; at: number }, need: number, cap: number, now: number): number {
  const n = Math.min(need, cap);
  if (n <= 0) return 0;
  if (given.h + 0.5 < n) return GLASS_MS;
  return Math.max(0, given.at + GLASS_MS - now);
}

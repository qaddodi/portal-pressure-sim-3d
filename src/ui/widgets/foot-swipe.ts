// The phone's card sheet (docs/approved/widget-cards.md, Q2) under the finger, and where it stands on a phone held sideways (Fable card review 1 Dec, recs 9 and 5).
// Cards slide like cards (owner, 1 Dec 3:59 PM: "i want it to be like swiping cards, no fade please"): the card before and the card after already stand beside the one on screen, drawn
// and out of sight past the sheet's edges (WidgetsUi.tsx FootWidgets, slots prev and next). A sideways drag moves all three together with the finger, side by side, with nothing faded; on
// the let-go past a quarter of the card (or a flick) the slots move on by one, each card gliding from where the finger left it to its new place (`translate` from the finger eases to 0 while
// the slot's `transform` eases to its new place, on the same curve and time, so the sum runs straight); a shorter drag eases home. The arrow keys and a group that lands on a neighbour take
// the same slide; a jump to a card further away slides the old one out and the new one in, side by side. Nothing on the phone's card fades in or out when it changes.
// The finger is followed 1:1 and nothing waits (owner, 1 Dec 5:51 PM: "I feel resistance, and then the card doesn't swipe"; 7cfc946b held the cards in a 12 px gap while the glass grew
// and judged the let-go on that held offset, so a quick flick never stepped, and it showed a change only once the next card had drawn).
// What is written while the finger moves is the cards' `translate`, by the clock (menu/motion.ts follow and glide), never through React state.
// The glass's height (stageHeight): the tallest card in sight, eased (widgets.css `.wg-stage` transition); while cards move the stage clips to it (.sliding), so a taller card coming in
// stands under the groups' row's edge until the glass has grown, never over it.
// Rec 5: a phone on its side keeps the laptop's bars and side cards (surface/mode.ts), so the card is the left column's one card (docs/approved/landscape-phone.md: one column at the
// left, a slide card's width), from under the top bar to over the foot, centred top to bottom; it scrolls up and down under the finger when it is taller than that room.
// @ts-ignore plain JS copied from the 2D app
import { releaseSpeed, carryCurve, cssCurve, D_SMALL } from '../tests/copied/ease.copied.js';
import { EASE_MOVE } from '../motion.ts';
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
export const STEP_PX = 80, STEP_SHARE = 0.25, FLICK_SPEED = 0.35, FLICK_PX = 20, MOVE = 6;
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
    m: ReturnType<typeof follow> | null };
  let st: St | null = null, swallow = 0;
  const runs = new Set<Glide>();
  const run = (o: Parameters<typeof glide>[0]) => { const g = glide({ ...o, done: () => { runs.delete(g); o.done?.(); } }); runs.add(g); return g; };
  const stopRuns = () => { for (const g of runs) g.stop(); runs.clear(); };

  const onDown = (e: PointerEvent) => {
    st = null;
    if ((e.pointerType === 'mouse' && e.button !== 0) || !e.isPrimary || !api.enabled()) return;
    const t = e.target instanceof Element ? e.target : null;
    if (!t || t.closest(OWN)) return;
    st = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, dx: 0, w: 1, els: [], way: 0, trail: [], m: null };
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
    // (1:1 with the finger from where it went down, nothing held back or eased: owner, 1 Dec 5:51 PM, "I feel resistance, and then the card doesn't swipe")
    s.dx = dx;
    const way = s.dx < 0 ? 1 : s.dx > 0 ? -1 : 0;
    if (way && way !== s.way) { s.way = way; api.toward?.(way); }
    s.trail.push([clock.now(), e.clientX]); if (s.trail.length > 8) s.trail.shift();
    s.m!.set(s.dx);
  };
  const end = (e?: PointerEvent) => {
    const s = st;
    if (!s || (e && e.pointerId !== s.id)) return;
    st = null;
    if (!s.on) return;
    swallow = clock.now() + 350;
    s.m?.flush(); s.m?.stop();
    const els = s.els, from = s.dx;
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
    stopRuns(); st?.m?.stop();
  };
}

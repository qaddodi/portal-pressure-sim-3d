// A card zoomed to the middle of the screen: the card-zoom.js, ported (Mac and iPad on its side; Mohammad, 28 Oct: "the camera should like zoom on the
// card to display it centered large in middle of the screen", the text "shouldn't like make the text smaller"). The tapped card and the cards beside it
// glide and grow as one piece by a transform about the tapped card's middle, so its words and pictures only get larger; a veil dims the rest of the page and
// takes the tap back; the figure behind stays where it is. Nothing pauses. At most 2.2 times, at least 1.2 (under that the card is large
// enough already), the room round it a tenth of the shorter side between 72 and 110 px, 520 ms in on the arrive curve and 440 ms back, a zoom shut part of the
// way in goes back in the part of the time it got. Written on the one clock (tween phase) as inline `translate` and `scale` (they compose with the rail's
// transform and the height glide, which stay untouched). The tap, Esc, a slide change and a resize put it back.

import { useSyncExternalStore } from 'react';
import { clock as theClock, type Clock, type FrameInfo, type Hold, clock, DOM } from '../../clock/frame.ts';
import { easeArrive } from '../../clock/tween.ts';
import { fadeMs } from '../a11y/motion.ts';
import { CARD_IN_MS, CARD_OUT_MS } from '../../shared/motion.ts';
import type { Layout } from '../layout/card-rules.ts';
import { zoomKHold, zoomKRelease, type ZoomHolder } from './zoom-k.ts';
import { CONTROLS, clickAfterTrackDrag } from '../surface/gesture.ts';
import { settleByZoom, settleWhy, unsettle, layoutSig, type Settled, type Sig } from './card-zoom-settle.ts';
export { zoomKOf, onZoomK } from './zoom-k.ts';

/** Whether a landed zoom swaps its scale for a real-size layout (card-zoom-settle.ts).
 *  OFF (3 Dec 2026, Mohammad: "once the zoom is done it glitches out it moves out of view"): the card stays the scale the glide ended on until the swap is proven seamless. */
export const LAID_ZOOM = false;
// (the card's own two times, the owner's pick on the 19 Dec motion mock: in 520, out 340)
export const ZOOM_MAX = 2.2, ZOOM_MIN = 1.2, ZOOM_MS = CARD_IN_MS, SHUT_MS = CARD_OUT_MS;
export { easeArrive };   // (the --ease-arrive: the one curve, clock/tween.ts)

export interface Box { left: number; top: number; width: number; height: number }
export interface Cur { dx: number; dy: number; s: number }

export const reverseMs = (full: number, curS: number, planS: number): number => Math.round(full * Math.max(0.35, Math.min(1, (curS - 1) / ((planS - 1) || 1))));
/** The room round a zoomed card: a tenth of the shorter side, 72 to 110 px if 'wide', 32 px if 'short' (iPad 746-834 px tall, Mac window under 860: the old margin left no room to grow, Plan 43). */
export const zoomMargin = (area: Box, layout?: Layout): number => (layout === 'short' ? 32 : Math.min(110, Math.max(72, 0.1 * Math.min(area.width, area.height))));
/** Where a card zoom is offered: a floating layout (wide or short) on a screen that is not a phone held sideways (its wallet card is already 340 px of 393). Plan 43: the gate was `layout === 'wide'`, which every iPad under 860 px tall missed. */
export const zoomsOn = (layout: Layout, sideways: boolean): boolean => (layout === 'wide' || layout === 'short') && !sideways;
export const fitScale = (box: Box, area: Box, margin = zoomMargin(area)): number => Math.min((area.width - 2 * margin) / box.width, (area.height - 2 * margin) / box.height);

/** Where the card goes and how much it grows ({ s, dx, dy }: dx, dy from the card's middle to the area's), or null when it would grow under ZOOM_MIN. */
export function zoomPlan(card: Box, area: Box, margin = zoomMargin(area)): Cur | null {
  if (!(card.width > 0) || !(card.height > 0) || !(area.width > 0) || !(area.height > 0)) return null;
  const s = Math.min(ZOOM_MAX, fitScale(card, area, margin));
  if (!(s >= ZOOM_MIN)) return null;
  return { s, dx: area.left + area.width / 2 - (card.left + card.width / 2), dy: area.top + area.height / 2 - (card.top + card.height / 2) };
}

/** Whether the corner button is offered on the card `key`. It takes room in the header, so it can make its own card too tall to grow: taken back once, it stays off for that card,
 *  or the two sizes take turns and the slide never shows (Ten years, Mac, 22 Dec). */
export interface Offer { key: string; on: boolean; spent: boolean }
export function offerZoom(was: Offer | null, key: string, grows: boolean): Offer {
  const o = was?.key === key ? was : { key, on: false, spent: false }, spent = o.spent || (o.on && !grows);
  return { key, on: grows && !spent, spent };
}

/** `?zoomflat=1`: a carrier's `translate3d(x, y, 0)` as the flat `translate(x, y)` (null for any other spelling), so no ancestor of the zoomed card holds a 3D transform. The same place. */
export function flatCarrier(transform: string): string | null {
  const m = /^translate3d\(\s*([^,()]+),\s*([^,()]+),\s*0(?:px)?\s*\)$/.exec(transform.trim());
  return m ? `translate(${m[1]!.trim()}, ${m[2]!.trim()})` : null;
}

/** What a tap leaves alone: controls, and anything drawn to be pressed. */
// (every control in the gesture table, surface/gesture.ts, the slider's whole row among them: a press just off its dot is the slider's, never a zoom)
export const LIVE = `${CONTROLS}, .pz-lip, [data-no-zoom]`;
/** Whether a tap that came down on `target` (inside `card`) is on an empty part of the card, so it zooms it. */
export function emptyTap(target: EventTarget | null, card: Element): boolean {
  // (a target the page has taken out since the press, a control that re-drew itself, cannot say what it was: it is not an empty part)
  if (card.contains && !card.contains(target as Node | null)) return false;
  for (let n = target as Element | null; n && n !== card; n = n.parentElement) {
    if (n.matches?.(LIVE)) return false;
    if (n.nodeType === 1 && globalThis.getComputedStyle?.(n).cursor === 'pointer') return false;
  }
  return true;
}

/** The one gate every tap on a card passes (07-interactions I-01, I-18): the card's own tap (move the talk, zoom it, close its zoom, open the dock, change the column) hears only a tap on the card's
 *  empty part. A tap on a control (a choice, a link, a slider) is that control's alone, so a control does one thing: a choice stays to show
 *  "Right / Not quite", and a zoomed card stays zoomed while its controls are used. */
export function emptyOnly<E extends { target: EventTarget | null; currentTarget: EventTarget & Element; timeStamp?: number }>(onTap: (e: E) => void): (e: E) => void {
  return (e) => {
    // (the click a drag of a slider, a strip or a divider lets go with is not a tap on the card behind it)
    if (typeof e.timeStamp === 'number' && clickAfterTrackDrag(e.timeStamp)) return;
    if (emptyTap(e.target, e.currentTarget)) onTap(e);
  };
}

interface Styled {
  style: { setProperty(n: string, v: string): void; removeProperty(n: string): unknown; getPropertyValue?(n: string): string };
  getBoundingClientRect(): Box;
  contains?(n: unknown): boolean;
  closest?(sel: string): Styled | null;
}
/** An element that takes an attribute (a ladder's panel and its card, while the panel is zoomed). */
interface Attr { setAttribute(n: string, v: string): void; removeAttribute(n: string): void }
interface Rider { els: Styled[]; rest: Box; focus: boolean; unit: number; sig: Sig | null }
/** A carrier written flat while the zoom is up (?zoomflat=1): what it held, and what the zoom wrote. */
interface Flat { el: Styled; was: string; now: string }
/** `fade`: Reduce Motion's form (4 Dec M-04): the cards fade out where they are and fade in where they go, never a leap of up to ZOOM_MAX in one frame. */
interface Run { from: Cur; to: Cur; elapsed: number; ms: number; done: () => void; into: boolean; fade: boolean }
type Mark = { dataset: Record<string, string | undefined> };

export function createCardZoom(clock: Clock = theClock) {
  let st: { riders: Rider[]; plan: Cur; cur: Cur; cx: number; cy: number; run: Run | null; closing: Promise<void> | null; veil: { classList: { add(c: string): void; remove(c: string): void } } | null; mark: Mark | null; cell: { cell: Attr; card: Attr | null } | null; held: ZoomHolder; flat: Flat[]; laid: Settled | null;
    laidAsked: boolean } | null = null;
  let hold: Hold | null = null, off: (() => void) | null = null;
  const lerp = (r: Run, e: number): Cur => ({ dx: r.from.dx + (r.to.dx - r.from.dx) * e, dy: r.from.dy + (r.to.dy - r.from.dy) * e, s: r.from.s + (r.to.s - r.from.s) * e });
  const paint = (alpha = 1) => {
    if (!st) return;
    const c = st.cur, rest = c.s === 1 && c.dx === 0 && c.dy === 0;
    for (const r of st.riders) for (const el of r.els) {
      if (alpha < 1) el.style.setProperty('opacity', alpha.toFixed(3)); else el.style.removeProperty('opacity');
      if (rest) { el.style.removeProperty('translate'); el.style.removeProperty('scale'); }
      // (lengths in a zoomed ancestor (a ladder grid's `--pz-fit`) are that many times larger on the screen: `unit` brings the screen pixels back to the element's own)
      else { el.style.setProperty('translate', `${(c.dx / r.unit).toFixed(2)}px ${(c.dy / r.unit).toFixed(2)}px`); el.style.setProperty('scale', c.s.toFixed(4)); }
    }
  };
  function step(f: FrameInfo) {
    const m = st?.run;
    if (!st || !m) return;
    m.elapsed += f.motionDt;   // (the clock's one stall rule: a stalled frame counts at most MOTION_HITCH_MS, so the glide goes on from where it was, never jumps)
    const p = Math.min(1, Math.max(0, m.elapsed / m.ms));
    // (Reduce Motion: out where it stood over the first half, in where it goes over the second; it travels nowhere)
    if (m.fade) { st.cur = { ...(p < 0.5 ? m.from : m.to) }; paint(p >= 1 ? 1 : easeArrive(Math.abs(1 - 2 * p))); }
    else { st.cur = lerp(m, easeArrive(p)); paint(); }
    if (p >= 1) { st.run = null; if (m.into) landed(); sleep(); m.done(); }
  }
  const wake = () => { if (!off) off = clock.on('tween', step, 30, { name: 'card-zoom' }); if (!hold) hold = clock.hold('card-zoom', DOM); };
  const sleep = () => { hold?.release(); hold = null; off?.(); off = null; };
  /** The glide in has landed: body[data-card-zoom] is "up" ("" gliding in, "back" gliding home, absent at rest: the Doppler's own layer goes only while it stands still, base-overrides.css). */
  const landed = () => {
    if (st?.mark && !st.closing) st.mark.dataset.cardZoom = 'up';
    if ((LAID_ZOOM || st?.laidAsked) && st && !st.closing) layOut(st);
  };
  // The glide in has landed: the cards are laid out at their zoomed size and carry no scale (card-zoom-settle.ts). A cell of a grid stays a scale.
  function layOut(z: NonNullable<typeof st>) {
    if (z.laid || z.cell || z.cur.s !== z.plan.s) return;
    const groups = z.riders.map((r) => ({ els: r.els, rest: r.rest, unit: r.unit, sig: r.sig }));
    z.laid = settleByZoom(groups, z.cur, z.cx, z.cy, globalThis.devicePixelRatio || 1);
    // (it took the scale off while it tried: a card it could not lay out stays a scale)
    if (z.mark) z.mark.dataset.zoomLaid = settleWhy;
    if (!z.laid) paint();
  }
  // Back to a scale, exactly where the laid-out cards stand, before they glide home or the zoom ends.
  function liftOff(z: NonNullable<typeof st>) {
    if (!z.laid) return;
    unsettle(z.laid); z.laid = null;
    st = z;
    paint();
  }
  function drive(to: Cur, ms: number, into = false, fade = false): Promise<void> {
    return new Promise((done) => {
      if (!st) { done(); return; }
      st.run?.done();
      if (!(ms > 0)) { st.cur = { ...to }; st.run = null; paint(); if (into) landed(); sleep(); done(); return; }
      st.run = { from: { ...st.cur }, to, ms, elapsed: 0, done, into, fade };
      wake();
    });
  }
  function end() {
    if (!st) return;
    const s = st;
    liftOff(s);
    st = null;
    s.run?.done(); sleep();
    for (const r of s.riders) for (const el of r.els) for (const p of ['translate', 'scale', 'transform-origin', 'opacity']) el.style.removeProperty(p);
    s.veil?.classList.remove('on');
    // (a carrier the zoom wrote flat goes back to the spelling it had, unless the layout has written it again since)
    for (const f of s.flat) if (f.el.style.getPropertyValue?.('transform') === f.now) f.el.style.setProperty('transform', f.was);
    if (s.mark) { delete s.mark.dataset.cardZoom; delete s.mark.dataset.zoomflat; delete s.mark.dataset.zoomLaid; }
    if (s.cell) { s.cell.cell.removeAttribute('data-zoomed'); s.cell.card?.removeAttribute('data-cell-zoom'); }
    zoomKRelease(s.held);   // (last: the charts draw sharp at the zoomed size until the cards are home)
  }
  return {
    get on() { return !!st; },
    get up() { return !!st && !st.closing; },
    get scale() { return st ? st.cur.s : 1; },
    /** Zooms `focus` (a card's elements, or one panel of a grid with `cell`) to the middle, `others` riding with it. `layout` picks the room round it (zoomMargin); `unit` is the zoom the focus lives under
     *  (a ladder grid's fit: 1 for a card). Returns false when it would not grow enough.
     *  `laid` asks for the real-size swap on this zoom while LAID_ZOOM is off (?laidzoom=1, the Mac measurement). */
    open(o: { focus: Styled[]; others: Styled[][]; area: Box; layout?: Layout; unit?: number; cell?: { cell: Attr; card: Attr | null }; reduce?: boolean; flat?: Styled[];
      laid?: boolean; veil?: { classList: { add(c: string): void; remove(c: string): void } } | null; mark?: Mark | null }): boolean {
      if (st) return false;
      const box = o.focus[0]!.getBoundingClientRect();
      const plan = zoomPlan(box, o.area, zoomMargin(o.area, o.layout));
      if (!plan) return false;
      const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
      const unit = o.unit && o.unit > 0 ? o.unit : 1;
      // (the resting layout, read before the first frame: the landed zoom must match it)
      const rider = (els: Styled[], rest: Box, focus: boolean, u: number): Rider => ({ els, rest, focus, unit: u, sig: layoutSig(els[0]!) });
      const riders: Rider[] = [rider(o.focus, box, true, unit), ...o.others.map((els) => rider(els, els[0]!.getBoundingClientRect(), false, 1))];
      const held: ZoomHolder = { k: plan.s, els: riders.flatMap((r) => r.els) };
      st = { riders, plan, cur: { dx: 0, dy: 0, s: 1 }, cx, cy, run: null, closing: null, veil: o.veil ?? null, mark: o.mark ?? null, cell: o.cell ?? null, held, flat: [], laid: null, laidAsked: !!o.laid };
      for (const r of riders) for (const el of r.els) el.style.setProperty('transform-origin', `${((cx - r.rest.left) / r.unit).toFixed(2)}px ${((cy - r.rest.top) / r.unit).toFixed(2)}px`);
      if (st.mark) st.mark.dataset.cardZoom = '';
      // (?zoomflat=1: the carriers hold a flat translate while the zoom is up, and body[data-zoomflat] lets the cards wear a solid fill with no blur behind: base-overrides.css)
      if (o.flat && st.mark) {
        st.mark.dataset.zoomflat = '';
        for (const el of o.flat) {
          const was = el.style.getPropertyValue?.('transform') ?? '', to = flatCarrier(was);
          if (!to) continue;
          el.style.setProperty('transform', to);
          st.flat.push({ el, was, now: el.style.getPropertyValue?.('transform') ?? to });
        }
      }
      if (st.cell) { st.cell.cell.setAttribute('data-zoomed', ''); st.cell.card?.setAttribute('data-cell-zoom', ''); }
      st.veil?.classList.add('on');
      // (the charts are told first, before the glide's first frame: they draw at the zoomed size, then show large)
      zoomKHold(held);
      void drive(plan, o.reduce ? fadeMs(ZOOM_MS, true) : ZOOM_MS, true, !!o.reduce);
      return true;
    },
    /** Glides back (at once with `instant`). Resolves when the cards are where they were. */
    close(o: { instant?: boolean; reduce?: boolean } = {}): Promise<void> {
      if (!st) return Promise.resolve();
      if (st.closing) return st.closing;
      const s = st;
      liftOff(s);
      s.veil?.classList.remove('on');
      if (s.mark) s.mark.dataset.cardZoom = 'back';   // (gliding home: the slide pill and the veil come back now, not after the glide: deck-ui.css)
      s.cell?.card?.setAttribute('data-cell-zoom', 'back');   // (the other panels come back up while it glides home: deck-ui.css)
      if (o.instant) { end(); return Promise.resolve(); }
      // (Reduce Motion: a fade out where it stands and in at home, over the fade time, 4 Dec M-04)
      const ms = o.reduce ? fadeMs(SHUT_MS, true) : reverseMs(SHUT_MS, s.cur.s, s.plan.s);
      // (page time: the glide it is raced against is the page's own tween)
      s.closing = Promise.race([drive({ dx: 0, dy: 0, s: 1 }, ms, false, !!o.reduce), new Promise<void>((r) => clock.after(r, ms + 200))]).then(() => { if (st === s) end(); });
      return s.closing;
    },
    /** Everything put back at once (a slide or a resize comes first). */
    reset() { if (st) { st.veil?.classList.remove('on'); end(); } },
  };
}

/** Whether a card zoom is up or on its way (body[data-card-zoom], which `open` writes and `end` takes off): the corner button's aria-expanded and its swapped icon follow it. */
export function useCardZoomOn(): boolean {
  return useSyncExternalStore(
    (notify) => { if (typeof MutationObserver !== 'function') return () => {}; const mo = new MutationObserver(notify); mo.observe(document.body, { attributes: true, attributeFilter: ['data-card-zoom'] }); return () => mo.disconnect(); },
    () => typeof document !== 'undefined' && document.body.dataset.cardZoom !== undefined,
    () => false,
  );
}

/** The talk's one card zoom. */
export const cardZoom = createCardZoom();

/** The card layer's tap at a place on the window, for a finger that is not on this screen (the iPhone remote). */
let farTap: ((x: number, y: number) => void) | null = null;
export function keepCardTap(tap: (x: number, y: number) => void): () => void {
  farTap = tap;
  return () => { if (farTap === tap) farTap = null; };
}
export const tapCardAt = (x: number, y: number): void => farTap?.(x, y);

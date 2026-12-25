// @ts-check

// The tab pager's pure helpers, unit-tested without a browser. (The presenter swipe, card swipe and case fling the file also held were never called here and went
// on 2 Dec with the gesture table, surface/gesture.ts, which also says what a touch must leave alone: `own`, passed in by the caller.)

/** True when a touch that starts on `el` belongs to something else: a slider, the slide list, the card while it docks
 *  sideways, or any sideways-scrolling box (a wide table, the control bar) that actually overflows. */
/** @param {Element | null} el @param {{ own?: string, stop?: Element | null, cardSideways?: boolean, scrollers?: boolean }} [opts] */
export function ownsSideways(el, { own, stop = null, cardSideways = false, scrollers = true } = {}) {
  for (let n = el; n && n !== stop && n.nodeType === 1; n = n.parentElement) {
    if (own && n.matches?.(own)) return true;
    if (cardSideways && n.matches?.('.pz-data')) return true;
    // (`scrollers: false`, the Tests card: nothing in it scrolls sideways (Mohammad, 6 Nov), so a sideways drag from a table, a row of chips or
    // a pane that runs a little wide is always the swipe to the next test, never the browser's scroll.)
    if (scrollers && n.scrollWidth > n.clientWidth + 1) {
      const ox = n.ownerDocument?.defaultView?.getComputedStyle(n).overflowX;
      if (ox === 'auto' || ox === 'scroll') return true;
    }
  }
  return false;
}

// Paging between tabs (the Tests card's tabs, the menu's Present and Patients): the open list follows the finger with the
// next one beside it, and on release it goes on when let go past this share of the width, or after a quick flick.
export const PAGE_FAR = 0.35;     // of the width
export const PAGE_V = 0.4;        // px/ms over the whole drag
export const PAGE_MIN = 40;       // px a flick must travel
export const PAGE_BACK = 0.6;     // px/ms back the way it came, as the finger lifted, that springs it back

/** True when a sideways page drag of `dx` px over `ms` ms across a box `w` px wide goes on to the next tab; false springs back.
 *  v: the finger's speed as it lifted, px per ms, positive to the right (0 if not given): a quick flick at the end of a slow drag goes on
 *  (the whole drag's average had let it fall short), and one flung back the way it came springs back, however far it was pulled. */
export function pageGo(/** @type {number} */ dx, /** @type {number} */ ms, /** @type {number} */ w, v = 0) {
  const a = Math.abs(dx);
  if (!Number.isFinite(a) || !(w > 0)) return false;
  const along = Number.isFinite(v) ? v * Math.sign(dx) : 0;
  if (along < -PAGE_BACK) return false;
  return a > w * PAGE_FAR || (a > PAGE_MIN && (a / Math.max(1, ms) > PAGE_V || along > PAGE_V));
}

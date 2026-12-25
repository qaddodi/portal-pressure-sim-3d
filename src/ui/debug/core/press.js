// @ts-check
// The pure half of packet/trigger.js (no page imports, so a Node test can drive it): the long press on the PREVIEW pill, the chord, and the preview-copy check.

export const HOLD_MS = 700, SLOP_PX = 12;

/** Alt+Shift+/ (code Slash, not typed into a field). Pure, for the tests. */

/** @typedef {{ tagName?: string, isContentEditable?: boolean } | null | undefined} Target */
/** @typedef {{ code?: string, shiftKey?: boolean, altKey?: boolean, ctrlKey?: boolean, metaKey?: boolean, target?: unknown }} ChordKey */
export function isChord(/** @type {ChordKey | null | undefined} */ e) {
  if (!e || e.code !== 'Slash' || !e.shiftKey || !(e.altKey || e.ctrlKey) || e.metaKey) return false;
  const tag = String(/** @type {Target} */ (e.target)?.tagName || '').toLowerCase();
  return !(tag === 'input' || tag === 'textarea' || tag === 'select' || /** @type {Target} */ (e.target)?.isContentEditable);
}

/** The pill must not start a text selection, a callout or a scroll when held: iOS cancels the touch (pointercancel) as soon as it does, which is what ended the first version of this press. */
export const BADGE_CSS = '#preview-badge { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; touch-action: none; }';

/**
 * A long press on `badge`: fires `onHold` after holdMs of the finger staying put, and swallows the click that follows so the pill does not also reload the page.
 * The hold ends on lift (pointerup, touchend) or when the finger moves past `slop`. A `pointercancel` does NOT end it: iOS Safari sends one when it begins a text
 * selection or callout on a held pill, about half a second in, and the first version cancelled on it, so the hold never reached 0.7 s on an iPhone.
 * Returns the function that takes the listeners off. timers: { set, clear } for the tests.
 */

/** @typedef {{ set(f: () => void, ms: number): unknown, clear(t: unknown): void }} PressTimers */
export function longPress(/** @type {Pick<EventTarget, 'addEventListener' | 'removeEventListener'>} */ badge, /** @type {() => void} */ onHold,
  /** @type {{ holdMs?: number, slop?: number, timers?: PressTimers }} */ { holdMs = HOLD_MS, slop = SLOP_PX, timers = { set: setTimeout, clear: clearTimeout } } = {}) {
  let t = /** @type {unknown} */ (null), x0 = 0, y0 = 0, fired = false;
  const stop = () => { if (t != null) { timers.clear(t); t = null; } };
  const point = (/** @type {Event} */ e) => /** @type {TouchEvent & PointerEvent} */ (e).touches?.[0] || /** @type {PointerEvent} */ (e);
  const arm = (/** @type {Event} */ e) => { if (t != null) return; fired = false; const p = point(e); x0 = p.clientX; y0 = p.clientY;
    t = timers.set(() => { t = null; fired = true; onHold(); }, holdMs); };
  const move = (/** @type {Event} */ e) => { if (t == null) return; const p = point(e); if (Math.hypot(p.clientX - x0, p.clientY - y0) > slop) stop(); };
  const click = (/** @type {Event} */ e) => { if (fired) { fired = false; e.stopImmediatePropagation(); e.preventDefault(); } };
  const menu = (/** @type {Event} */ e) => e.preventDefault();   // (iOS and Android offer a callout on a long press)
  const sel = (/** @type {Event} */ e) => e.preventDefault();
  const on = /** @type {[string, (e: Event) => void, boolean?][]} */ ([['pointerdown', arm], ['touchstart', arm], ['pointermove', move], ['touchmove', move], ['pointerup', stop],
    ['touchend', stop], ['click', click, true], ['contextmenu', menu], ['selectstart', sel]]);
  for (const [n, f, c] of on) badge.addEventListener(n, f, c);
  return () => { stop(); for (const [n, f, c] of on) badge.removeEventListener(n, f, c); };
}


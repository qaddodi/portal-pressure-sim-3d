// The one "a press outside closes it" rule of the menus (surface/kinds.ts closesOnOutsidePress): a press that lands outside the surface and outside the control that opened it
// closes it. A press on the opener is the opener's own business (it toggles). The listener is the window's, in the capture phase, so it runs before a scrim's own handler.
import { useEffect, useRef, type RefObject } from 'react';

// A menu drawn on the page's body (a portal, so a turning card or a clipped sheet never carries it) is still the menu of the control that opened it. A press on it is a press inside
// whatever surface holds that control, so the surface does not close under the hand that is choosing from it (Fable cards review 2, rec 53: the phone's Cards sheet shut on a Vessel pick).
// The popup says it is one (`data-popup`) and whom it belongs to (usePopupOf); a popup of a popup walks up the same way.
const owner = new WeakMap<Element, Element>();
/** Marks `pop` (which carries `data-popup`) as opened from `opener`, for every surface's outside press. */
export function usePopupOf(pop: RefObject<Element | null>, opener: RefObject<Element | null>): void {
  useEffect(() => {
    const p = pop.current, o = opener.current;
    if (!p || !o) return;
    owner.set(p, o);
    return () => { owner.delete(p); };
  });
}
/** Whether a press on `t` lands in a popup opened from inside one of `inside` (the popup's opener, or the opener's own popup, within a box). */
export function inPopupOf(t: Element | null, inside: readonly RefObject<Element | null>[]): boolean {
  for (let p = t?.closest?.('[data-popup]') ?? null, n = 0; p && n < 8; n++) {
    const o = owner.get(p);
    if (!o) return false;
    if (inside.some((r) => r.current?.contains(o))) return true;
    p = o.closest('[data-popup]');
  }
  return false;
}

/** While `open`, a press outside every box in `inside` and outside the `opener` selector calls `onPress` (read when it fires, so a new closure does not rewire it). */
export function useOutsidePress(open: boolean, inside: readonly RefObject<Element | null>[], onPress: () => void, opener?: string): void {
  const live = useRef({ inside, onPress, opener });
  live.current = { inside, onPress, opener };
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Element | null, l = live.current;
      if (l.inside.some((r) => r.current?.contains(t as Node))) return;
      if (inPopupOf(t, l.inside)) return;
      if (l.opener && t?.closest?.(l.opener)) return;
      l.onPress();
    };
    window.addEventListener('pointerdown', away, true);
    return () => window.removeEventListener('pointerdown', away, true);
  }, [open]);
}

// Esc closes the topmost thing first (external card review, 1 Dec 2026, #6: one Esc with a card's Vessel list open shut the whole gallery). Every Esc listener is the window's, in the
// capture phase, so which one hears the key first is only the order they were added in: the gallery's (added when the cards first loaded) ran before the Vessel list's (added when it
// opened) and shut Cards under it. A popup that stands over a surface (a card's Vessel list, a card's right-click menu) holds Esc while it is up; a surface under it (the gallery, the
// phone's card) leaves the key alone while any popup holds it, whatever order the listeners were added in. The popup's own listener closes it and gives the focus back to its opener.
const escHolds: object[] = [];
/** A popup holds Esc from now until the returned release (a release that already ran does nothing). */
export function holdEsc(): () => void {
  const me = {};
  escHolds.push(me);
  return () => { const i = escHolds.indexOf(me); if (i >= 0) escHolds.splice(i, 1); };
}
/** Whether a popup stands over the surfaces and holds Esc: a surface's Esc does nothing while one does. */
export const popupHoldsEsc = (): boolean => escHolds.length > 0;
/** Holds Esc while `open` (a popup's hook). */
export function useHoldEsc(open: boolean): void {
  useEffect(() => (open ? holdEsc() : undefined), [open]);
}

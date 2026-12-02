// The one answer to "what screen is this?" on the page (W2, UI production audit, 2 Dec): the root's `data-layout`, one of phone, phone-side, tablet-tall, wide (rules2d.ts layoutClassOf).
// It is set from the window's size once at boot and again on every resize (ui-store setViewport), and everything that used to ask its own media query reads it instead:
// the surface mode (sheet or float), the device class, the thumb dock, the top bar's fit, the stylesheets (`:where(:root[data-layout=...])`, never a raw width or height @media; lint `raw-media`).
import { useSyncExternalStore } from 'react';
import { layoutClassOf, LAYOUT_CLASSES, type LayoutClass } from './rules2d.ts';

export type { LayoutClass };
export { layoutClassOf, LAYOUT_CLASSES };

const ATTR = 'data-layout';
const listeners = new Set<() => void>();

const isLayout = (v: string | null | undefined): v is LayoutClass => !!v && (LAYOUT_CLASSES as readonly string[]).includes(v);

/** Where the sheet and the thumb dock stand: a phone held upright and an iPad held upright.
 *  A phone held sideways has the laptop's bar and side cards (owner, 27 Nov), and so does a laptop or an iPad on its side. */
export const isSheetLayout = (l: LayoutClass): boolean => l === 'phone' || l === 'tablet-tall';
/** A phone, upright or sideways, or an upright tablet: every screen that is not the laptop's (the old PHONE_MQ). */
export const isNotWideLayout = (l: LayoutClass): boolean => l !== 'wide';

/** Put the screen's class on the root for the stylesheets and the readers; true when it changed. Safe with no document (a node test): nothing is set. */
export function publishLayout(w: number, h: number, root: Element | null = typeof document === 'undefined' ? null : document.documentElement): boolean {
  if (!root || !(w > 0) || !(h > 0)) return false;
  const next = layoutClassOf(w, h);
  if (root.getAttribute(ATTR) === next) return false;
  root.setAttribute(ATTR, next);
  for (const f of [...listeners]) f();
  return true;
}

/** The class now: the root's attribute, else (before it is published, or with no document) computed from the window, else `wide`. */
export function layoutNow(): LayoutClass {
  if (typeof document !== 'undefined') {
    const v = document.documentElement.getAttribute(ATTR);
    if (isLayout(v)) return v;
  }
  if (typeof innerWidth === 'number' && typeof innerHeight === 'number' && innerWidth > 0 && innerHeight > 0) return layoutClassOf(innerWidth, innerHeight);
  return 'wide';
}

/** Call back when the class changes (not on every resize). */
export function onLayoutChange(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** The class as a React value: re-renders only when the screen crosses from one class to another. */
export const useLayout = (): LayoutClass => useSyncExternalStore(onLayoutChange, layoutNow, () => 'wide');

/** Keep the root's class in step with the window, from before the first paint: resize and turn. The page's own viewport reader (Shell useViewport, ui-store setViewport) publishes the same value. */
export function installLayoutClass(win: Window = window): () => void {
  const sync = () => { publishLayout(Math.round(win.innerWidth), Math.round(win.innerHeight)); };
  sync();
  win.addEventListener('resize', sync);
  win.addEventListener('orientationchange', sync);
  return () => { win.removeEventListener('resize', sync); win.removeEventListener('orientationchange', sync); };
}

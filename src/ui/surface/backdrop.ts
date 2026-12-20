// The page behind an open dialog is inert (docs/accessibility.md: "modal ones are role=dialog with the page behind inert"; audit 10 Dec, 7.2). Before this only `#app` went inert, and only in a
// talk (Shell.tsx), so a VoiceOver swipe or a switch control walked out of Reset, About, Privacy, the Guide or Search into the figure's vessel buttons, the cards and the bars behind.
//
// The dialogs live beside the app (SheetsSlot, DeckDialogs), so the background is every element beside the open dialog's box, its parent, its grandparent and so on up to <body>: each
// of those is made inert while the dialog is the top one, and given back as it was when it closes. Live regions (aria-live, role status or alert) are left alone, so an announcement
// made while a dialog is up is still spoken.
//
// React owns `inert` on some of those elements (#app in a talk, a closing dialog's layer, the error note). A write React makes while the dialog is up is the page's wish, not ours:
// a MutationObserver reads it, keeps the element inert while the dialog stays, and gives it that value, not the one it had, when the dialog goes.
import { FOCUSABLE } from './gesture.ts';

export interface BackEl {
  hasAttribute(n: string): boolean;
  getAttribute(n: string): string | null;
  setAttribute(n: string, v: string): void;
  removeAttribute(n: string): void;
}
/** The attribute watch (a MutationObserver in the page; a fake in node tests). `take` returns and clears the records not yet delivered. */
export interface BackWatch<E extends BackEl = BackEl> { observe(el: E): void; take(): E[]; disconnect(): void }

/** An element that stays readable behind a dialog: a live region speaks what happens. */
export const isLive = (el: BackEl): boolean => {
  const live = el.getAttribute('aria-live'), role = el.getAttribute('role');
  return (live !== null && live !== 'off') || role === 'status' || role === 'alert';
};

/** Whether an element behind a dialog needs no `inert`: `aria-hidden` already takes it out of the accessibility tree, and with nothing in it to focus there is nothing else to hold back. */
export const holdsNothing = (el: BackEl & { querySelector?(sel: string): unknown }, focusable: string): boolean => el.getAttribute('aria-hidden') === 'true' && !el.querySelector?.(focusable);

export function createBackdrop<E extends BackEl>(
  watchOf: (seen: (els: E[]) => void) => BackWatch<E>, top: (el: E) => boolean, parentOf: (el: E) => E | null, kids: (el: E) => E[], skip: (el: E) => boolean = () => false,
) {
  const want = new Map<E, boolean>();   // (each element held behind, and the inert the page wants for it)
  let watch: BackWatch<E> | null = null;
  const seen = (els: E[]) => {
    for (const el of els) {
      if (!want.has(el)) continue;
      const on = el.hasAttribute('inert');
      want.set(el, on);
      if (!on) el.setAttribute('inert', '');   // (the page took it away while the dialog is up: it waits, and gets it back at release)
    }
    watch?.take();   // (our own writes are not the page's)
  };
  function release(): void {
    if (watch) { seen(watch.take()); watch.disconnect(); watch = null; }
    for (const [el, on] of want) if (!on) el.removeAttribute('inert');
    want.clear();
  }
  /** Makes everything beside `box`'s path to the top inert. Any earlier hold is released first, so the newest dialog is the one the page is held for. */
  function hold(box: E): void {
    release();
    watch = watchOf(seen);
    for (let n: E = box, p = parentOf(n); p && !top(n); n = p, p = parentOf(n)) {
      for (const sib of kids(p)) {
        if (sib === n || want.has(sib) || isLive(sib) || skip(sib)) continue;
        want.set(sib, sib.hasAttribute('inert'));
        sib.setAttribute('inert', '');
        watch.observe(sib);
      }
    }
    watch.take();
  }
  return { hold, release, held: (): E[] => [...want.keys()] };
}

/** The page's backdrop, or null where there is no DOM (node). */
export type PageBackdrop = ReturnType<typeof createBackdrop<Element>>;
const elementsOf = (recs: MutationRecord[]): Element[] => recs.map((r) => r.target).filter((t): t is Element => t instanceof Element);
export function pageBackdrop(): PageBackdrop | null {
  if (typeof document === 'undefined' || typeof MutationObserver !== 'function') return null;
  return createBackdrop<Element>((seen) => {
    const mo = new MutationObserver((recs) => seen(elementsOf(recs)));
    return {
      observe: (el) => mo.observe(el, { attributes: true, attributeFilter: ['inert'] }),
      take: () => elementsOf(mo.takeRecords()),
      disconnect: () => mo.disconnect(),
    };
  }, (el) => el === document.body || el === document.documentElement, (el) => el.parentElement, (el) => Array.from(el.children), (el) => holdsNothing(el, FOCUSABLE));
}

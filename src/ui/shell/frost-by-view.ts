// The card frost over the lobule and the sinusoid (his yes, 9 Dec 2026, capture 9369d93e: the strands of the lobule and the sinusoid show through a card as vertical stripes behind its words):
// the shell says which view the figure is in on the page's root (`data-fig-view`), and glass.css lays a stronger frost over those two views, eased with the view's change.
// Everywhere else the frost is the one 66 percent. The attribute is written only when the view changes, never in a frame.
import { useShell } from './store.ts';
import { readBox } from '../layout-snap.ts';

/** Keep the root's `data-fig-view` on the shell's view; returns the stop. */
export function watchFrost(): () => void {
  const set = (v: string): void => { document.documentElement.dataset.figView = v; };
  set(useShell.getState().view);
  return useShell.subscribe((s, p) => { if (s.view !== p.view) set(s.view); });
}

/** Mark a menu, sheet or dialog that sits over the open Tests card (glass.css frosts it more; his pick, 22 Dec). A sheet covers it; a floating box is measured. */
export function markOverScreen(el: HTMLElement, sheet: boolean): void {
  const card = document.querySelector('.t-card:not([inert])');
  let over = !!card && !card.closest('[data-away="true"]');
  if (over && !sheet) {
    const a = readBox(el), b = readBox(card);
    over = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  }
  el.toggleAttribute('data-over-screen', over);
}

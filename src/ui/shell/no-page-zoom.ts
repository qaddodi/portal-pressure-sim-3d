// The browser's own page zoom never fires from a pinch, anywhere in the app (owner, rule 12 "Pinch zoom off"; 1 Dec 3:20 PM: "when i pinched to zoom while mouse on top of
// those cards the browser actually zoomed in.. annoying"). Before, only a pinch on the figure was cancelled (F14 of the independent review left the page's zoom to cards and
// bars), so a pinch over a sheet or a slide card zoomed the whole page. Ctrl/⌘ + / − / 0 stays the browser's keyboard zoom, left to the person.
//  - gesturestart/change/end (Safari's pinch events, on iOS and on a Mac trackpad) are cancelled everywhere;
//  - a touch with two fingers is not given to the browser to zoom (touchmove cancelled; a one-finger touch is left alone, so taps, scrolls and sliders keep working);
//  - Ctrl/⌘ + wheel (a Mac trackpad pinch in Chrome and Firefox, and Ctrl + scroll) is cancelled everywhere; the figure's own wheel handler still sees it;
//  - a double tap does not zoom the page anywhere: `touch-action: manipulation` on every element at zero weight (global.css; on the body alone it stopped at each
//    scroll box, owner 4 Dec), and the figure's canvas takes no touch gesture at all (`touch-action: none` on it), which keeps iOS's magnifier away;
//  - in a talk the figure itself zooms, pans and turns by nothing (scene/gesture/controller.ts `still`, owner 4 Dec: "No control of screen in slides");
//  - selectstart is cancelled except in a field made for typing (SELECTABLE): no loupe or callout on the figure, the bars or a card;
//  - the browser's own right-click menu never opens, except in a field made for typing (owner, 1 Dec: "i could right click on them normal right click; also bad"); the figure's
//    own menu (scene/gesture/controller.ts, shell/context-menu) still opens, as it listens for the same event.
// SELECTABLE is the selector list of global.css, kept in the gesture table (surface/gesture.ts) for `closest`; tests/ui-no-select.test.ts fails when the two differ.
/** The figure's stage (scene/Stage.tsx): what a gesture on it is the figure's. */
import { SELECTABLE } from '../surface/gesture.ts';
export const FIGURE = '.stage-root';
export { SELECTABLE };

export function installNoPageZoom(doc: Document = document): () => void {
  const off: (() => void)[] = [];
  const on = <E extends Event>(type: string, fn: (e: E) => void) => {
    doc.addEventListener(type, fn as EventListener, { capture: true, passive: false });
    off.push(() => doc.removeEventListener(type, fn as EventListener, { capture: true } as EventListenerOptions));
  };
  const stop = (e: Event) => { if (e.cancelable) e.preventDefault(); };
  const hostOf = (target: EventTarget | null): Element | null => { const t = target as Node | null; return t && 'closest' in t ? (t as Element) : (t?.parentElement ?? null); };
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) on(t, stop);
  on<TouchEvent>('touchmove', (e) => { if (e.touches.length > 1) stop(e); });
  on<WheelEvent>('wheel', (e) => { if (e.ctrlKey) stop(e); });
  on<Event>('contextmenu', (e) => { if (!hostOf(e.target)?.closest?.(SELECTABLE)) stop(e); });
  // Text is selectable only where a person types (owner, rule 12): iOS's selection loupe and callout come from a double tap and hold on a label or a card, so a selection never starts anywhere else.
  on<Event>('selectstart', (e) => {
    const host = hostOf(e.target);
    if (!host?.closest?.(SELECTABLE)) stop(e);
  });
  return () => { off.forEach((f) => f()); };
}

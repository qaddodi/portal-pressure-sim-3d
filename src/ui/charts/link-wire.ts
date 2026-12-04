// The listeners of rec 84 (link.ts holds the keys and the store): started once, by the first chart that draws (Chart.tsx), for every card on screen (
// a slide card: one code path). Card to figure: the pointer over a linked word (Mac), or a finger pressed and held on it (touch), lights its vessels through the figure's intent (`pointed`, the
// pick's own highlight beside the pick). Figure to card: the vessel under the pointer on the figure (Mac) and the picked vessel mark their words. Nothing here moves the camera, opens or
// closes a card, or writes to a word but its class.
import { clock, type TimerId } from '../../clock/frame.ts';
import { setLayer } from '../../scene/intent.ts';
import { sceneApi, usePick } from '../../scene/api.ts';
import { NETWORK_BY_ID } from '../../scene/vessels/network.ts';
import { LINK_ON, LINK_WORD, markedKeys, useLink, vesselsOfKey } from './link.ts';
import { setLinkMarked } from './text-layer.ts';
import { HOLD_MS, TAP_SLOP_TOUCH, isFinger } from '../surface/gesture.ts';

// (a word the text layer writes is marked as it comes in when its vessel is pointed at now)
setLinkMarked((k) => markedKeys(useLink.getState()).has(k));

/** A finger held this long on a linked word lights its vessel (the gesture table's press and hold, surface/gesture.ts). */
export const LINK_HOLD_MS = HOLD_MS;
/** A finger that moves this far first is a scroll or a drag, not a hold (the table's slop for a touch). */
export const LINK_SLOP_PX = TAP_SLOP_TOUCH;

/** The figure's host of a vessel piece (a vein the engine cuts in pieces is one vessel). */
export const hostOf = (id: string | null): string | null => (id ? NETWORK_BY_ID.get(id)?.host ?? id : null);

/** Every linked word under `root` wears the mark exactly when its key is marked now. */
export function syncMarks(root: { getElementsByClassName(c: string): ArrayLike<Element> }): void {
  const on = markedKeys(useLink.getState()), words = root.getElementsByClassName(LINK_WORD);
  for (let i = 0; i < words.length; i++) { const el = words[i]!, k = el.getAttribute('data-link'); el.classList.toggle(LINK_ON, !!k && on.has(k)); }
}

/** The card's pointed key, and the figure's vessels for it (the base layer: under a slide's and a tool's, which never say `pointed`, so it shows through both). */
export function pointCard(key: string | null): void {
  if (useLink.getState().card === key) return;
  useLink.setState({ card: key });
  setLayer('base', { pointed: vesselsOfKey(key) });
}

let stop: (() => void) | null = null;
/** Start the listeners (once; a second call does nothing). Returns the remover (a test or hot reload undoes it all). */
export function startLinks(): () => void {
  if (stop) return stop;
  if (typeof document === 'undefined') return () => undefined;
  const off: (() => void)[] = [];
  const on = <K extends keyof DocumentEventMap>(t: EventTarget, type: K, fn: (e: DocumentEventMap[K]) => void) => {
    t.addEventListener(type, fn as EventListener, true);
    off.push(() => t.removeEventListener(type, fn as EventListener, true));
  };
  // the marks follow the store (a word that comes later is marked as it is written: text-layer.ts writeLink)
  off.push(useLink.subscribe(() => syncMarks(document)));
  useLink.setState({ picked: hostOf(usePick.getState().picked) });
  off.push(usePick.subscribe((s) => { const h = hostOf(s.picked); if (useLink.getState().picked !== h) useLink.setState({ picked: h }); }));

  // ── card to figure ──
  const wordOf = (t: EventTarget | null): HTMLElement | null => (t instanceof Element ? t.closest<HTMLElement>('[data-link]') : null);
  let over: HTMLElement | null = null, hold: TimerId | null = null, down: { x: number; y: number; id: number } | null = null;
  // (a word that leaves the page under the pointer, its card closed or the slide gone, gives no pointerout: let it go when it is no longer there)
  let watch: TimerId | null = null;
  const gone = () => { if (over && !over.isConnected) { over = null; pointCard(null); } if (!over) { clock.cancel(watch); watch = null; } };
  const watchGone = () => { clock.cancel(watch); watch = over ? clock.every(gone, 250, 'link-gone') : null; };
  const let_go = () => { clock.cancel(hold); hold = null; down = null; if (over) { over = null; pointCard(null); watchGone(); } };
  on(document, 'pointerover', (e) => {
    if (isFinger(e.pointerType)) return;
    const w = wordOf(e.target);
    if (w === over) return;
    over = w;
    pointCard(w?.getAttribute('data-link') ?? null);
    watchGone();
  });
  on(document, 'pointerout', (e) => {
    if (isFinger(e.pointerType) || !over) return;
    if (wordOf(e.relatedTarget) === over) return;
    over = null; pointCard(null); watchGone();
  });
  on(document, 'pointerdown', (e) => {
    if (!isFinger(e.pointerType)) return;
    let_go();
    const w = wordOf(e.target);
    if (!w) return;
    down = { x: e.clientX, y: e.clientY, id: e.pointerId };
    hold = clock.afterReal(() => { hold = null; if (!down || !w.isConnected) return; over = w; pointCard(w.getAttribute('data-link')); watchGone(); }, LINK_HOLD_MS, 'link-hold');
  });
  on(document, 'pointermove', (e) => {
    if (!isFinger(e.pointerType) || !down || e.pointerId !== down.id) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > LINK_SLOP_PX) let_go();
  });
  for (const t of ['pointerup', 'pointercancel'] as const) on(document, t, (e) => { if (isFinger(e.pointerType) && down && e.pointerId === down.id) let_go(); });

  // ── figure to card (a mouse over the figure: the vessel under it, read once a frame and only while a linked word is on screen) ──
  const words = document.getElementsByClassName(LINK_WORD);
  let at: { x: number; y: number } | null = null, done = '';
  const onFigure = (t: EventTarget | null) => t instanceof HTMLCanvasElement && !!t.closest('.stage-root');
  on(window, 'pointermove', (e) => {
    if (isFinger(e.pointerType)) return;
    const next = e.buttons === 0 && words.length > 0 && onFigure(e.target) ? { x: e.clientX, y: e.clientY } : null;
    if (!next && !at) return;
    at = next;
    clock.invalidate('link-figure');
  });
  on(document.documentElement, 'pointerleave', () => { if (at) { at = null; clock.invalidate('link-figure'); } });
  off.push(clock.on('tween', () => {
    const key = at ? `${Math.round(at.x)}|${Math.round(at.y)}` : '';
    if (key === done) return;   // (nothing moved: nothing is read, and the figure rests)
    done = key;
    const h = at ? hostOf(sceneApi.shunt.vesselAt(at.x, at.y)) : null;
    if (useLink.getState().figure !== h) useLink.setState({ figure: h });
  }, 6, { name: 'link-wire' }));
  off.push(() => { let_go(); clock.cancel(watch); useLink.setState({ card: null, figure: null }); });
  stop = () => { for (const f of off) f(); stop = null; };
  return stop;
}

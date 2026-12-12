// The top bar and the dock fade away for a talk and back (owner: nothing pops). They used to fade as wholes (`opacity` on .topbar and .vdock), but a backdrop blur sees nothing past an ancestor
// with opacity < 1 (it is a backdrop root), so every frosted face inside them lost its blur on the first frame of the fade. Now the wholes stay opaque and each part fades by itself: the glass
// faces (which keep their own blur while their own opacity falls) and every glass-free part that is a child of something holding glass. CSS (chrome-3d.css) sets the resting state, 0 in a talk;
// this plays the way there and back on the compositor, in the commit that changes the mode (a layout effect, so no frame is drawn at the new state first).
import { D_SURFACE, EASE_ARRIVE } from '../motion.ts';

/** The frosted faces the glass list gives the top bar and the dock (glass.css): the patient and figure pills' faces, the actions pill, the view switch, the dock's and the view pill's faces. */
export const FROSTED = '.tb-face, .vd-face, .vp-face, .topbar .float-pill:not(.has-face):not(.tb-id), .topbar #viewSeg';
/** What fades: a part with no glass inside it whose parent holds glass (a glass face itself, or the words and buttons beside one). A part that holds glass never fades, so its glass keeps its blur. */
export const FADERS = `:is(.topbar, .vdock):has(${FROSTED}) > :not(:has(${FROSTED})), :is(.topbar, .vdock) :has(${FROSTED}) > :not(:has(${FROSTED}))`;

/**
 * The faders are MARKED (`data-fades`), and the sheet (chrome-3d.css) fades what is marked. The sheet once asked FADERS itself, `:has(F) > :not(:has(F))`: a :has() whose subject names
 * nothing (`:not(...)` alone), so every element of the page was a candidate subject and any change anywhere, a card's words included, had the browser ask the question again up to
 * <html>. On the snapshot's production run every slide change held the page in four to six whole-page restyles of about 100 ms each (12 Dec trace, NCPH 3: "has on HTML", "has on BODY",
 * "has on DIV" on every card part). The question is now asked here, of the top bar and the dock only, when they change.
 */
export const MARK = 'data-fades';
/** Marks the parts FADERS names under `root` and unmarks the ones it no longer names. */
export function markFaders(root: ParentNode): void {
  const want = new Set(root.querySelectorAll<HTMLElement>(FADERS));
  for (const el of root.querySelectorAll<HTMLElement>(`[${MARK}]`)) if (!want.has(el)) el.removeAttribute(MARK);
  for (const el of want) if (!el.hasAttribute(MARK)) el.setAttribute(MARK, '');
}
/** Keeps the marks right while the app lives: marked now, and again after any change inside the top bar or the dock (a pill that mounts, a face that comes), before the next paint
 *  (a mutation record is delivered at the end of the task that made it). Returns the stop. */
export function watchFaders(app: HTMLElement): () => void {
  markFaders(app);
  if (typeof MutationObserver === 'undefined') return () => undefined;
  const inChrome = (n: Node): boolean => (n instanceof Element ? n : n.parentElement)?.closest('.topbar, .vdock') != null;
  const mo = new MutationObserver((rs) => { if (rs.some((r) => inChrome(r.target) || [...r.addedNodes].some((n) => n instanceof Element && n.matches('.topbar, .vdock')))) markFaders(app); });
  mo.observe(app, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'id'] });
  return () => mo.disconnect();
}

const ID = 'deck-fade';
export function fadeChrome(root: ParentNode, away: boolean): void {
  for (const el of root.querySelectorAll<HTMLElement>(`[${MARK}]`)) {
    el.getAnimations?.().forEach((a) => { if (a.id === ID) a.cancel(); });
    if (!el.animate) continue;
    const a = el.animate({ opacity: away ? [1, 0] : [0, 1] }, { duration: D_SURFACE, easing: EASE_ARRIVE, fill: away ? 'forwards' : 'none' });
    a.id = ID;
  }
}

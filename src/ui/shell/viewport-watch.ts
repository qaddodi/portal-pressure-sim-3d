// The screen's size, kept true (1 Dec: Anatomy opened tiny, high up in a big empty stage after a reload). The figure's room is cut from the size the shell measured (`vp`); the canvas the figure is
// drawn in measures itself from the layout. Measured once at mount and on the window's `resize`, the shell's copy could stay from an early moment of the load (a window still settling, a font
// or a bar arriving after) while the canvas was already its real size: the camera then fitted the figure into the small room, and nothing told the shell to look again.
// Now the shell looks again at every moment the screen can have changed (the layout's own box, the visual viewport, a page shown again, the load, the fonts) and whenever the canvas changes size,
// and once more a moment after the first look. A look that finds the same size changes nothing (ui-store setViewport), a different one is a screen change and refits the figure (Shell useFreeCamera).
import type { Viewport } from '../layout/device.ts';
import { layoutClass, layoutVars, sheetFoot, topBarH } from './room.ts';
import { M } from './metrics.ts';

/** The browser things the watch listens to: injected so a node test can drive them. */
export interface WatchEnv {
  win: Pick<Window, 'addEventListener' | 'removeEventListener'>;
  /** the visual viewport (iOS bars, pinch), when there is one */
  visual?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> | null;
  /** watches the layout's own box for a change of size; returns its remover */
  box?: ((fn: () => void) => () => void) | null;
  /** resolves when the fonts are ready */
  fonts?: Promise<unknown> | null;
  /** a look after `ms`, cancellable (the page's clock) */
  later: (fn: () => void, ms: number) => () => void;
}

/** Moments after the first look at which the shell looks again (ms): a window or a bar that was still settling. */
export const RELOOK_MS: readonly number[] = [400, 1500];

let asked: (() => void) | null = null;
/** Look at the screen's size again now (the canvas changed size: Stage). Does nothing while no watch is up. */
export const remeasureViewport = (): void => { asked?.(); };

/** Look now, and again at every moment the screen can have changed. Returns the remover. */
export function watchViewport(measure: () => void, env: WatchEnv): () => void {
  const offs: (() => void)[] = [];
  const on = (t: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> | null | undefined, ev: string) => {
    if (!t) return;
    t.addEventListener(ev, measure);
    offs.push(() => t.removeEventListener(ev, measure));
  };
  measure();
  for (const ev of ['resize', 'orientationchange', 'pageshow', 'load']) on(env.win as EventTarget, ev);
  on(env.visual, 'resize');
  if (env.box) offs.push(env.box(measure));
  let live = true;
  env.fonts?.then(() => { if (live) measure(); }, () => undefined);
  for (const ms of RELOOK_MS) offs.push(env.later(measure, ms));
  asked = measure;
  return () => { live = false; if (asked === measure) asked = null; for (const off of offs) off(); };
}

// ── the screen's own numbers, written on the page's root (the one place besides the looks and the boot) ──
// For what stands outside .app (the menu sheets, the dialogs, the palette, the note): where a phone sheet rests above the dock, where it stops under the top bar, the foot's height.
// They follow the SCREEN (its size, its layout class) and nothing else, so they are written when the screen changes, never for content.
const px = (n: number): string => `${Math.round(n)}px`;

/** original main.js publishes on the root what the menu sheets and the palette read: on the thumb dock a sheet rests one gap (M.sheetGap) above the dock's top edge (--thumb-occ, --sheet-foot-screen)
 *  and stops under the top bar (--thumb-top); the foot's height (the dock and the view pill over it) is --bot-occ, for what stands outside .app, the note (--toast-foot / --bot-occ, main.js). */
export function publishScreenVars(vp: Viewport, thumb: boolean, root: HTMLElement = document.documentElement): void {
  const d = layoutClass(thumb);
  root.classList.toggle('thumb-ui', thumb);
  const occ = thumb ? vp.safe.bottom + sheetFoot(d) : 0;   // (from the screen's bottom, safe area included, as original measures it)
  const put = (k: string, v: string): void => { root.style.setProperty(k, v); };   // (the screen's own numbers: the one write the lint rule root-custom-property lets stand)
  put('--sheet-gap', px(M.sheetGap)); put('--thumb-occ', px(occ)); put('--sheet-foot-screen', px(occ));
  put('--thumb-top', thumb ? px(vp.safe.top + topBarH(vp, d)) : '0px');
  const foot = layoutVars(vp, d)['--bot-occ'];
  if (foot) put('--bot-occ', foot);
}

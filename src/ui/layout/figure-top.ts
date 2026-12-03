// Where the figure's room starts at the top: ONE number every writer of words on the figure starts from (the station names and their callouts, the Circuit's, the Lobule's and the
// Sinusoid's captions, the probes), the same top the camera frames into (review 3 Dec P-03). In a talk the shell's top bar is away (data-mode="deck"), so the room starts where the
// talk's plan starts it (plan.ts talkTop); in free play it starts under the top bar, at the top bar's own height for this screen (shell/room.ts topBarH: 56 on a Mac, 50 on a phone
// upright, 48 on its side). Before, a fixed 56 px band was kept off in both: in a talk a station framed near the top had no room for its name above it.
import type { Viewport } from './device.ts';
import { talkTop } from './plan.ts';
import { layoutClass, topBarH } from '../shell/room.ts';
import { isSheetLayout, layoutClassOf } from './layout-class.ts';
import { useUi } from '../ui-store.ts';

/** The figure's top, px: in a talk (`talk`) the plan's, else under the top bar (the screen's class says whether it is the thumb layout's, shell/thumb.ts). Pure. */
export function figureTop(vp: Viewport, talk: boolean): number {
  return talk ? talkTop(vp) : vp.safe.top + topBarH(vp, layoutClass(isSheetLayout(layoutClassOf(vp.w, vp.h))));
}

/** The figure's top now (the talk is the deck the UI has open). */
export const figureTopNow = (): number => { const u = useUi.getState(); return figureTop(u.vp, !!u.deck); };

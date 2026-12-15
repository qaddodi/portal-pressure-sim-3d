// What the camera is asked for at a step of a talk: the view, the framing and whether the HVPG chase camera is on. The one place that works it out: scene-link.ts tells the scene, and
// the every-slide camera test (tests/camera-every-slide-helpers.ts) flies the same asks, so a rule here is a rule of every deck on every screen.
//
// A case card (Mohammad, 25 Nov, "Do it"): while the card is up the camera stands back on the whole figure, fitted to the patient coming in (camera/whole.ts: the organs and the water he will
// hold), in the room the card leaves; the patient loads as it goes, so the reader watches him change. Swipe or Next is then one move from the fit to where the slide looks. (Before, 20 to 24
// Nov, the camera kept the last slide's framing behind the card and moved on Next.) Coming out of the lobule, the zoom out is the dive out.
import type { View } from './presenter-machine.ts';
import { tipCloseShot, closeUpOf } from './cath-shot.ts';
import type { CathState } from '../../decks/schema.ts';
import type { Shot, ShotName } from '../../scene/camera/shots.ts';

export interface CameraAsk {
  view: 'body' | 'lobule' | 'sinusoid' | 'circuit';
  shot: ShotName | Shot;
  /** the HVPG chase camera, on while a body slide has the catheter out */
  chase: boolean;
  /** the framing is the step's own (a slide's time), not a catheter close-up (the hand's glide) */
  own: boolean;
}

/**
 * Print notes (14 Dec, the critic: "HVPG Fig. 1 is a pink box with an unlabeled catheter"): the route step's figure is the whole way in, neck to hepatic vein, as the slide's own shot frames it.
 * The chase camera that glides in behind the tip while the catheter advances would stop that figure on a close-up of the vein over bare tissue. The notes' walks turn this on for their
 * pictures only (figures/snap-walk.ts, in-app.ts); the reader's own app never does, so the chase is unchanged there.
 */
export const notesCamera = { wholeRoute: false, stationWiden: 1 };

/**
 * Print notes (15 Dec, "the lobule is cut off on the sides"): the central-vein station frames 0.7 lobule radii each way, so its picture slices the hexagon's left and right corners, which on
 * paper is a straight faded edge through the lobule. A central-vein picture that stands alone (no sibling panels: figures/blocks.ts `label` is null) is framed this much wider in the notes, so
 * the hexagon's corners (1.0 R) stand inside the tile; the vein and its resistance stay large. A panel of a group of stations (Fig. 1: portal tract, sinusoid, central vein) keeps its zoom,
 * which is what that figure teaches. The reader's own app never widens.
 */
export const STATION_WIDEN = 1.4;
/** The widening the notes give a figure: `label` is the figure's panel name (null for a picture that stands alone). */
export const stationWidenFor = (label: string | null): number => (label === null ? STATION_WIDEN : 1);
/** The lobule camera that frames the central vein (the one station the notes widen). */
export const isCentralStation = (cam: string | null | undefined): boolean => cam === 'lobule:central';

/** A shot with the room it frames made `k` times wider and taller about the same aim. */
function widened(s: Shot, k: number): Shot {
  return { ...s, half: [s.half[0] * k, s.half[1] * k], ...(s.halfNarrow ? { halfNarrow: [s.halfNarrow[0] * k, s.halfNarrow[1] * k] as [number, number] } : {}) };
}

export function cameraAsk(v: View, at: CathState | null): CameraAsk {
  if (v.words === 'case') return { view: 'body', shot: 'play', chase: false, own: true };
  const view = (v.scene ? v.scene.view : 'body') as CameraAsk['view'], body = view === 'body' && !v.slide?.visual;
  // (the catheter's own shots: the tip close up, the balloon just behind it and the vein ahead (2D cathFocus 'tip', both). The route step keeps the slide's own, the whole way in)
  const close = body ? closeUpOf(at) : null;
  // (print notes: a lone central-vein picture is framed wider, so the hexagon's corners stand in the tile)
  const wide = notesCamera.stationWiden > 1 && view === 'lobule' && isCentralStation(v.scene?.lobuleCam) && v.shot && typeof v.shot === 'object' ? widened(v.shot, notesCamera.stationWiden) : null;
  const shot = wide ?? (close ? tipCloseShot(close) : null) ?? v.shot;
  return { view, shot, chase: body && at !== null && !(notesCamera.wholeRoute && at === 'route'), own: wide ? true : shot === v.shot };
}

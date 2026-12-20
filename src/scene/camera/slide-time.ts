import { clock, MOTION_HITCH_MS } from '../../clock/frame.ts';
import type { Shot } from './shots.ts';
import { FOV } from './shots.ts';
import { CARD_IN_MS } from '../../shared/motion.ts';
import { type Room, effectiveDistance } from './room.ts';
import type { View } from '../gesture/ease.ts';

// What a deck slide's camera move takes and how its clock runs: the original src/ui/slide-cam.js (planSlide, createSlideClock) and ease.js (slideMs), lifted for the 3D rig.
// Pure numbers, no GPU and no clock: tests/camera-slide-time.test.ts holds them.

/** the original glide times (ease.js): 480 ms up to half a screen of reach, then in proportion to 900 ms (a hand's glide), and a slide's move slows on toward CAM_MS_FAR instead of stopping. */
export const CAM_MS_MIN = 480, CAM_MS_MAX = 900, CAM_MS_FAR = 1300;
/** The least and most a slide's move takes, ms (slide-cam.js: "a third of a screen in 480 ms read as a swoop"). */
export const SLIDE_MIN_MS = 800, SLIDE_MAX_MS = 1400;
/** The most one frame moves a slide's move on, ms (slide-cam.js STEP_MAX, a 20 fps frame): a longer frame pauses the move where it stood instead of landing the next part of it in one jump. */
export const STEP_MAX = MOTION_HITCH_MS;

/**
 * THE ONE TIMING TABLE (camera audit item 16, 3 Dec): every camera move is one of three kinds, and its time comes from here by kind.
 * - `guided`: a move the talk makes for the viewer (a slide, a procedure's step, a procedure's end, a time-lapse reached by Back): `slideSpanOf` its reach, 800 to 1400 ms.
 * - `hand`: a move the viewer asked for (a view button, a fit, a double tap): 480 to 900 ms (`reachMs`).
 * - a dive (the distance changes by more than DIVE_RATIO) takes the one dive speed's time whatever its kind (dive.ts DIVE_SPEED).
 * - a room change from rest (a card or a sheet opened beside the figure) takes ROOM_MS, the card's own arrival, so the two land together (review A8-14).
 * The rig answers `moveMs(kind, shot)`; no caller types a camera time of its own (lint rule `camera-time-copy`).
 */
/** A room change from rest: the card's arrival time (ui/motion.ts CARD_IN_MS, the owner's 340/520). */
export const ROOM_MS = CARD_IN_MS;
export type MoveKind = 'guided' | 'hand';
/** The hand's glide for a reach of `d` screens (the original ease.js camMs): 480 ms up to half a screen, then in proportion, at most 900. */
export const handMsOf = (d: number): number => Math.round(Math.min(CAM_MS_MAX, CAM_MS_MIN * Math.max(1, d / 0.5)));
/** A move's time by kind for a reach of `d` screens (not a dive). */
export const moveMsOf = (kind: MoveKind, d: number): number => (kind === 'guided' ? slideSpanOf(d) : handMsOf(d));

/** How far the camera goes on screen from shot `a` to shot `b` (the rig's reach: the pan in screens, the zoom with a doubling counting half a screen, combined). Judged on both axes (C-08, 3 Dec
 *  review): the camera's real zoom is whichever of the width and the height fits the room (room.ts effectiveDistance), so the zoom is the larger change of the two halves, and the pan is counted
 *  in screens of the axis it runs along. Width alone timed a pure height zoom (a tall subject on a Mac or an iPad on its side) as no move at all, and the D5 hold kept a frame too short for its
 *  subject across it. */
export function frameReach(a: Pick<Shot, 'target' | 'half'>, b: Pick<Shot, 'target' | 'half'>): number {
  const lg = (i: 0 | 1) => Math.abs(Math.log(Math.max(1e-6, b.half[i]) / Math.max(1e-6, a.half[i])));
  const dx = (b.target[0] - a.target[0]) / Math.max(1e-6, a.half[0] + b.half[0]), dy = (b.target[1] - a.target[1]) / Math.max(1e-6, a.half[1] + b.half[1]);
  return Math.hypot(Math.hypot(dx, dy), Math.max(lg(0), lg(1)) / (2 * Math.LN2));
}
/** Two frames nearer than this (a tenth of a screen) are one picture (camera audit D5, 3 Dec): a move that small reads as a twitch, not a change of subject, and took a slide's full 800 ms. */
export const HOLD_REACH = 0.1;

/** the original `slideMs`: a slide's glide for a reach of `d` screens (the pan in screens wide, the zoom with a doubling counting half a screen). */
export function slideMsOf(d: number): number {
  const knee = (CAM_MS_MAX / CAM_MS_MIN) * 0.5;
  return Math.round(d <= knee ? CAM_MS_MIN * Math.max(1, d / 0.5) : CAM_MS_MAX + (CAM_MS_FAR - CAM_MS_MAX) * (1 - Math.exp(-(d - knee) / 1.5)));
}
/** the original `planSlide` span: the slide's glide time clamped to 800 to 1400 ms. */
export const slideSpanOf = (d: number): number => Math.min(SLIDE_MAX_MS, Math.max(SLIDE_MIN_MS, slideMsOf(d)));

/** How much further a clock goes after a frame that took `dt` ms: never more than STEP_MAX, never backwards (the original createSlideClock). STEP_MAX is a stall cap in REAL ms, so it is
 *  taken through the clock's own hitchCap: at the audit's or the snapshot's speed a frame's page time is that many times longer, and a fixed 50 ms cap made every glide take that many
 *  times the frames (the snapshot's 100x: a slide's glide 20 frames, 0.34 s, 12 Dec). At 1x it is STEP_MAX itself. */
export const stepOf = (dt: number): number => Math.min(Math.max(0, dt), clock.hitchCap(STEP_MAX));

/** The hand view that frames `whole` (the whole body, the whole Circuit map) in the room, seen from the framing of `shot`; null when `shot` already is that (or is wider).
 *  Zoom: the camera sits at the shot's distance and would sit at the whole's, so the zoom that looks like the whole is the ratio of the two. Pan: the whole's aim stands off the shot's aim by a
 *  few world units, `px per unit` on screen at the shot's distance (the figure's plane faces the camera: yaw and pitch are zero or near it); the hand's pan moves with the zoom, p = c + pan + k (p0 - c). */
export function wholeViewOf(shot: Shot, whole: Shot, room: Pick<Room, 'w' | 'h'>, viewportH: number, viewportW: number, fov = FOV): View | null {
  const ds = effectiveDistance(shot, room, viewportH, viewportW), dw = effectiveDistance(whole, room, viewportH, viewportW);
  if (!(ds > 0) || !(dw > 0)) return null;
  const k = ds / dw;
  if (k >= 0.98) return null;
  const perUnit = viewportH / (2 * Math.tan((fov * Math.PI) / 360)) / ds;
  return { k, x: -k * perUnit * (whole.target[0] - shot.target[0]), y: k * perUnit * (whole.target[1] - shot.target[1]) };
}

/** The share of a move's zoom done at progress `k` when the distance goes from `da` to `db` evenly on a log scale: (1/d - 1/da) / (1/db - 1/da), lerpInto's `a`. The aim and the room go with it,
 *  so every point of the figure travels a straight line on the screen and the zoom goes one way (STG-4). With no change of distance it is `k`. */
export function zoomShare(da: number, db: number, k: number): number {
  if (!(da > 0) || !(db > 0) || Math.abs(1 / da - 1 / db) < 1e-9) return k;
  const d = da * Math.pow(db / da, k);
  return Math.min(1, Math.max(0, (1 / d - 1 / da) / (1 / db - 1 / da)));
}

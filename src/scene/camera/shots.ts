import type { Vec3 } from '../anatomy/vessels.ts';
import { x3, y3 } from '../frame2d.ts';
import { boxOfNames, centreOf, FIGURE_NAMES, VISIBLE_FIGURE_NAMES, unionBox3, type Box3 } from '../anatomy/source.ts';
import { piecesOf } from '../anatomy/whole-pieces.ts';

// Named shots for the HVPG slice. A shot says what to look at (target, direction, how close at least, how much of the body it needs
// on screen); the room solver (room.ts) then fits it into whatever room the cards leave free on this device. Frontal view: the patient's
// right is on the viewer's left.

export interface Shot {
  /** Turn round the target, radians; 0 looks straight at the front, positive swings the camera to the viewer's right. */
  yaw: number;
  /** Tilt above the horizon, radians. */
  pitch: number;
  /** The nearest the camera may sit, scene units. The room solver pulls back when the subject would not fit. */
  r: number;
  target: Vec3;
  /** The camera's roll about its view axis, radians (0 when left out): the picture turns the other way. A shot's own (the sinusoid on a portrait screen: sinusoid/portrait.ts), carried through every move so the
   *  whole picture (the lobule and the sinusoid with it) turns as ONE camera move, never one thing turning alone. */
  roll?: number;
  /** Half extents (scene units, in the view plane) of what the shot must keep in the free room. */
  half: [number, number];
  /** The half extents on a narrow stage (a phone, under `NARROW_STAGE` px wide), where the shot is framed differently (the lobule's: 2D's phone frame box). */
  halfNarrow?: [number, number];
  /** Points (scene x, y and, for a station, its depth z) that must stand `KEEP_PX` or more inside the free room, whatever room the cards leave: the stations a slide labels (decks/hp/cams.ts
   *  withStations). The room solver (room.ts `effectiveDistance`) pulls back until they do, projected through the shot's own turn at the point's own depth (a point with no z stands at
   *  room.ts KEEP_DEPTH), so the margin is in pixels on every device and on a turned shot too, never in scene units. */
  keep?: readonly KeepPoint[];
  /** The share of the free room the half extents may fill (room.ts FILL when left out). The whole-figure frames carry WHOLE_FILL: their ends fade, so they stand nearer the room's edge (Mohammad, 25 Nov: "decrease the upper and lower margin ... so it's more zoomed"). */
  fill?: number;
  /** The placed box a deck's whole-figure 'fit' frames (decks/hp/cams.ts); grown to hold the ascites' water (camera/whole.ts `fitWith`). */
  fitBox?: Box3;
  /** The least share of the half height (`halfNarrow`'s) a narrow room must show (his pick 13 Dec, "crop to the room"). A whole-figure frame on a phone fills the room's width and may be cut
   *  at the top and the foot down to this share of its height, so a room only 100 to 200 px tall draws the organ band large, not a small island. Only on a narrow room (NARROW_ROOM); the
   *  stations a slide keeps still stand inside the room (room.ts keepDistance), so a named part is never what is cut. */
  crop?: number;
  /** A shot of the lobule, a lobule unit or the sinusoid (scene/lobule/shots.ts): the printed notes frame it with air round it (camera/notes-frame.ts). */
  micro?: boolean;
}

/** A point a shot keeps in its room: scene x and y, and its depth when it has one of its own. */
export type KeepPoint = readonly [number, number] | readonly [number, number, number];

/** A stage narrower than this is a phone (2D: `phoneMQ`, the lobule's `W < 720`). */
export const NARROW_STAGE = 720;
/** A room narrower than this frames a shot in its phone box (`halfNarrow`), px: the box is for a narrow ROOM, whatever the screen (review 4 Dec F-07: judged by the screen's width, a phone on its
 *  side, 874 or 956 wide, took the laptop box in a room 402 to 456 wide). Upright phones' rooms are 402 to 440; the narrowest laptop or iPad room is over 600. */
export const NARROW_ROOM = 520;
/** The half extents a shot is framed in for a room `roomW` px wide: its phone box in a narrow room, else its own (the one rule: room.ts, ui/layout/plan.ts figureAspect, twin/fit.ts). */
export function halfFor(shot: { half: readonly [number, number]; halfNarrow?: readonly [number, number] }, roomW: number): readonly [number, number] {
  return shot.halfNarrow && roomW < NARROW_ROOM ? shot.halfNarrow : shot.half;
}

/** The share of a whole-figure frame's torso height a phone must show (Shot.crop).
 *  0.4: a room 97 px tall (Recompensation 8 on a 440 x 736 phone, two tall cards) draws the band 242 px tall, 40% of it. */
export const TORSO_CROP = 0.4;
/** The half extents a shot is FITTED to in a room `roomW` wide: its own (halfFor), and on a narrow room a cropping shot's height cut to its `crop` share. The subject's true reach stays `halfFor`. */
export function framedHalf(shot: { half: readonly [number, number]; halfNarrow?: readonly [number, number]; crop?: number }, roomW: number): readonly [number, number] {
  const h = halfFor(shot, roomW);
  return shot.crop && shot.halfNarrow && roomW < NARROW_ROOM ? [h[0], h[1] * shot.crop] : h;
}

export type ShotName = 'route' | 'free' | 'wedge' | 'hvpg' | 'play' | 'pick';

/** Vertical field of view, degrees. The anatomy is a long lens (atlas-look-plan §6, owner's decision B, 19 Nov): at rest the figure is nearly
 *  orthographic, so the 3D plate lines up with the 2D app's flat one and a turn still shows depth. (30° until 19 Nov.) */
export const FOV = 14;
/** The distance that frames, at `FOV`, what a 30° lens framed at `r`: the shots below were set for the 30° lens, and the distance scales by the ratio of the half-angle tangents. */
export const lensDistance = (r: number, fov = FOV): number => (r * Math.tan((15 * Math.PI) / 180)) / Math.tan((fov * Math.PI) / 360);

// Positions are the 2D figure's own (1400 x 1000 units, the confluence at 700, 556) carried by frame2d.ts: x = (x2d - 700) / 300, y = -(y2d - 556) / 300. The figure is
// about 4.7 x 3.3 scene units; `r` is the nearest the camera may sit and `half` what the shot must keep in the free room, so the room solver does the framing.
// The rest shots (title, play, pick) look straight at the plate (yaw 0, pitch 0): that is the atlas, and what the 2D app shows. The orbit is the reward for touching
// (the drag turns it, ±25°, and it springs back to the shot: gesture/controller.ts). The catheter shots keep a small turn, because they look past the liver at the hepatic veins.
const TODAY_SHOTS: Readonly<Record<ShotName, Shot>> = {
  // route: from the neck down the SVC, the right atrium and the IVC to the hepatic vein junction
  route: { yaw: -0.1, pitch: 0, r: lensDistance(3.7), target: [x3(560), y3(70), -0.3], half: [0.8, 0.75] },
  // free: tip free in the right hepatic vein; the hepatic veins, the IVC and the liver
  free: { yaw: -0.18, pitch: 0.04, r: lensDistance(3.7), target: [x3(560), y3(260), -0.2], half: [1.1, 0.87] },
  // wedge and hvpg: closer on the right lobe where the balloon sits
  wedge: { yaw: -0.18, pitch: 0.04, r: lensDistance(3.0), target: [x3(540), y3(250), -0.25], half: [0.87, 0.7] },
  hvpg: { yaw: -0.18, pitch: 0.04, r: lensDistance(3.0), target: [x3(540), y3(250), -0.25], half: [0.87, 0.7] },
  // free play (outside the deck): the whole splanchnic bed, then a pick on the portal tree
  // (what the figure draws, measured: the organs' outlines and the vessels' courses together run x 321 to 1104 and y -90 to 1072 in the 2D units (the esophagus's top to the colon's foot), so the middle is (712, 491) and
  // the half extents 1.31 by 1.94. The plate (PLATE_BOUNDS, 380 to 1100 by 0 to 1000) is less than that: framing it cut the foot off in a short room, with the Tests sheet up and in a talk. tests/atlas-camera.test.ts measures them.)
  play: { yaw: 0, pitch: 0, r: lensDistance(7.6), target: [x3(712), y3(491), 0.2], half: [1.32, 1.94] },
  pick: { yaw: 0, pitch: 0, r: lensDistance(5.5), target: [x3(740), y3(500), 0.2], half: [1.15, 1.1] },
};


/** What each named shot is about, by name (organs, engine edges, whole-vessel keys: anatomy/placed-bounds.ts). Placed, the shot keeps its turn, tilt, nearest distance and room, and follows
 *  its subject: the target moves as the subject's middle moved, it looks at the subject's own depth, and the room grows where the subject would no longer fit in it. */
export const SHOT_SUBJECTS: Readonly<Record<ShotName, readonly string[]>> = {
  route: ['V_UP', ...piecesOf('SVC_RA'), 'heart-ra', 'IVCS_RA', 'IVC_IS', ...piecesOf('RHV_IVC')],
  free: [...piecesOf('RHV_IVC'), 'rhva', 'rhvb', 'MHV_IVC', 'LHV_IVC', 'IVCS_RA', 'IVC_IS', 'liver'],
  // (the wedge sits in the main right hepatic vein's trunk, short of its fork: Mohammad 24 Nov, docs/approved/anatomy-placement.md; the frame keeps the fork and its branches round it)
  wedge: [...piecesOf('RHV_IVC'), 'rhva', 'rhvb', 'IVC_IS'],
  hvpg: [...piecesOf('RHV_IVC'), 'rhva', 'rhvb', 'IVC_IS'],
  play: VISIBLE_FIGURE_NAMES,
  pick: [
    ...piecesOf('PV_TRUNK'), 'SV_CONF', 'SV_MID', ...piecesOf('V_SPL'), 'SMV_CONF', ...piecesOf('V_INT'), 'V_IMV', 'V_COL', 'LGV_CONF',
    ...piecesOf('PVH_R'), ...piecesOf('PVH_L'), 'rpva', 'rpvp',
  ],
};

/** The camera's right and up in the scene for a turn and tilt (the rig's: positive yaw swings the camera to the viewer's right, the camera at target + r (sin yaw cos pitch, sin pitch, cos yaw cos pitch)). */
export function viewAxes(yaw: number, pitch: number): { right: Vec3; up: Vec3 } {
  return { right: [Math.cos(yaw), 0, -Math.sin(yaw)], up: [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)] };
}
/** How far a box reaches from a shot's target across the view, scene units (right, up): what the shot's half extents must hold for the box to be in the room. */
export function viewReach(b: Box3, s: Pick<Shot, 'yaw' | 'pitch' | 'target'>): [number, number] {
  const { right, up } = viewAxes(s.yaw, s.pitch);
  let rx = 0, ry = 0;
  for (const x of [b[0], b[3]]) for (const y of [b[1], b[4]]) for (const z of [b[2], b[5]]) {
    const d = [x - s.target[0], y - s.target[1], z - s.target[2]] as const;
    rx = Math.max(rx, Math.abs(d[0] * right[0] + d[1] * right[1] + d[2] * right[2]));
    ry = Math.max(ry, Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]));
  }
  return [rx, ry];
}
/** How far points reach from a shot's target across the view, scene units (right, up): `viewReach` for a set of points (C-10, one way to measure a frame in the view plane: every frame builder,
 *  the catheter's close-ups and steps (ui/deck/cath-shot.ts), the stations a slide keeps (decks/hp/cams.ts withStations) and the whole figure, reads its half extents through the shot's turn). */
export function viewReachOfPoints(points: readonly (readonly number[])[], s: Pick<Shot, 'yaw' | 'pitch' | 'target'>): [number, number] {
  const { right, up } = viewAxes(s.yaw, s.pitch);
  let rx = 0, ry = 0;
  for (const p of points) {
    const d = [p[0]! - s.target[0], p[1]! - s.target[1], (p[2] ?? s.target[2]) - s.target[2]] as const;
    rx = Math.max(rx, Math.abs(d[0] * right[0] + d[1] * right[1] + d[2] * right[2]));
    ry = Math.max(ry, Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]));
  }
  return [rx, ry];
}
/** A point's offset from a shot's target in the view plane, scene units (right, up; signed). */
export function viewOffsetOf(p: readonly number[], s: Pick<Shot, 'yaw' | 'pitch' | 'target'>): [number, number] {
  const { right, up } = viewAxes(s.yaw, s.pitch), d = [p[0]! - s.target[0], p[1]! - s.target[1], (p[2] ?? s.target[2]) - s.target[2]] as const;
  return [d[0] * right[0] + d[1] * right[1] + d[2] * right[2], d[0] * up[0] + d[1] * up[1] + d[2] * up[2]];
}
/** The room kept round a placed subject inside a shot's half extents, scene units (about 1 cm of body). */
export const SHOT_MARGIN = 0.04;
/** The whole figure's share of the free room and the margin kept round it (Mohammad, 25 Nov: "Zoom fit: decrease the upper and lower margin ... so it's more zoomed"; then "it doesn't look centered"; then "bottom needs to have less margin").
 *  The margin is 0.01 (a part keeps SHOT_MARGIN 0.04). Free play (the Fit button's frame) and a talk's overview fill WHOLE_FILL 0.96 of the room. The limit on a 393 pt phone is its names: at 0.98 the right hepatic vein and the left sinusoids' names find no
 *  place in the wide type (tests/labels-give-way.test.ts); the right sinusoids' name takes a second line where one has no room (type.ts TWO_LINES). */
export const WHOLE_FILL = 0.96, WHOLE_MARGIN = 0.01;
export const DECK_WHOLE_FILL = WHOLE_FILL;
/** A shot carried onto the placed anatomy: the same turn, tilt and nearest distance; the target moved as its subject's middle moved, at the subject's depth; the half extents the shot's own,
 *  grown only where the placed subject would reach past them. */
export function placedShot(s: Shot, names: readonly string[], margin = SHOT_MARGIN): Shot {
  const was = boxOfNames(names, false).box, now = boxOfNames(names, true).box;
  if (!was || !now) throw new Error(`a shot names nothing placed: ${names.join(', ')}`);
  const cw = centreOf(was), cn = centreOf(now);
  const target: Vec3 = [s.target[0] + cn[0] - cw[0], s.target[1] + cn[1] - cw[1], cn[2]];
  const reach = viewReach(now, { ...s, target });
  const grow = (h: number, k: 0 | 1) => Math.max(h, reach[k] + margin);
  return { ...s, target, half: [grow(s.half[0], 0), grow(s.half[1], 1)], ...(s.halfNarrow ? { halfNarrow: [grow(s.halfNarrow[0], 0), grow(s.halfNarrow[1], 1)] as [number, number] } : {}) };
}
/** The whole figure as a shot (free play): aimed at the middle of the organs' silhouette (VISIBLE_FIGURE_NAMES), across and up and down, and framed on what it reaches plus WHOLE_MARGIN. Root cause of the lopsided figure (Mohammad, 25 Nov, a phone screenshot: 68 pt of empty room on the left and 43 on the right, 37 above and 23 below, measured
 *  on the organs): the aim was the 2D plate's (712, 491) carried across, not the figure's own middle, and the frame took in the vessels and the esophagus' faded top as well. */
function wholeFigureShot(s: Shot, names: readonly string[], extra: Box3 | null = null): Shot {
  const drawn = boxOfNames(names, true).box;
  if (!drawn) throw new Error('the whole figure names nothing placed');
  // (`extra`: what else is drawn now and belongs to the whole figure, the ascites' water: camera/whole.ts)
  const now: Box3 = extra ? unionBox3([drawn, extra])! : drawn;
  const c = centreOf(now);
  // (the figure's own middle, across and up and down: not the 2D plate's aim, which stood 12.5 pt right of it and 0.125 units too high)
  const target: Vec3 = [c[0], c[1], c[2]], reach = viewReach(now, { ...s, target });
  return { ...s, target, half: [reach[0] + WHOLE_MARGIN, reach[1] + WHOLE_MARGIN], fill: WHOLE_FILL };
}
/** The organs the portal talks are about, as a phone frames the whole figure (capture review 94f3447 S4, his pick "frame the
 *  slide's organ"; framing rule F7, a phone-only variant for a tall subject): the whole figure runs from the heart to the colon,
 *  0.6 wide for its height, and the free band a phone's cards leave is wider than that, so it was drawn about 220 px wide with empty sides. */
export const TORSO_NAMES: readonly string[] = ['liver', 'stomach', 'spleen', 'kidney-l', 'duodenum'];
/** The half extents that hold the torso organs (and `extra`, the ascites' water) about `target` plus WHOLE_MARGIN, never more
 *  than the whole figure's own `half`: what a whole-figure frame shows on a narrow room. */
export function torsoHalf(shot: Pick<Shot, 'yaw' | 'pitch' | 'target' | 'half'>, extra: Box3 | null = null): [number, number] {
  const drawn = boxOfNames(TORSO_NAMES, true).box;
  if (!drawn) throw new Error('the torso names nothing placed');
  const now: Box3 = extra ? unionBox3([drawn, extra])! : drawn, reach = viewReach(now, shot);
  return [Math.min(shot.half[0], reach[0] + WHOLE_MARGIN), Math.min(shot.half[1], reach[1] + WHOLE_MARGIN)];
}
/** The whole figure's shot with something more drawn in it (the ascites' water, camera/whole.ts): the free play frame grown to hold it, centred on the lot. `base`: another whole-figure
 *  shot (a talk's overview, its turn, its fill and its kept points) framed the same way (C-18: one whole-figure frame, the water with the same margin and the same reach across the view). */
export const wholeFigureWith = (extra: Box3, base: Shot = TODAY_SHOTS.play): Shot => {
  const w = wholeFigureShot(base, SHOT_SUBJECTS.play, extra);
  return base === TODAY_SHOTS.play ? w : { ...base, target: w.target, half: w.half };
};
export const SHOTS: Readonly<Record<ShotName, Shot>> = Object.fromEntries(Object.entries(TODAY_SHOTS).map(([k, s]) => [k, k === 'play' ? wholeFigureShot(s, SHOT_SUBJECTS.play) : placedShot(s, SHOT_SUBJECTS[k as ShotName])])) as Record<ShotName, Shot>;
/** The whole figure as the organ veil measures zoom from (rig.zoomOverWhole, organ-veil/config.ts: whole at the whole framing, gone at twice as close, Mohammad's curves): the framing free play had before Zoom fit was tightened (the vessels' box, 0.04 of margin,
 *  0.92 of the room). A fixed reference, so a closer Fit does not move the curves: the HVPG, wedge and route shots are crisp as they were (tests/organ-veil.test.ts). Root cause of the veil drifting: its reference was the Fit frame itself. */
export const VEIL_WHOLE: Shot = placedShot(TODAY_SHOTS.play, FIGURE_NAMES);

/** Gentle limited orbit around the shot, radians (±25°). */
/** (owner, 25 Nov: vertical tilt 20 degrees; the turn about the vertical axis is free all the way round in the body and the lobule, 25 degrees elsewhere.) The two limits of the viewer's turn, in one place (owner, 20 Nov: tune by feel): left and right, and up and down (tighter). Both stop softly (rig.ts softLimit). */
export const TURN_LIMIT_DEG = 25, TILT_LIMIT_DEG = 12;
/** The body's free exploration (owner, 25 Nov): all the way round the vertical axis, and 20 degrees up and down. The lobule keeps the two limits above (25 and 12). */
export const BODY_TILT_LIMIT_DEG = 20;
export const BODY_TILT_LIMIT = (BODY_TILT_LIMIT_DEG * Math.PI) / 180;
export const ORBIT_LIMIT = (TURN_LIMIT_DEG * Math.PI) / 180;
export const TILT_LIMIT = (TILT_LIMIT_DEG * Math.PI) / 180;
/** Fit brings a turn home as a critically damped spring (`orbitHome` in rig.ts); `ORBIT_HOME_OMEGA` is its stiffness, rad/s: about 1.3 s to settle. A free drag is not brought home: the angle the viewer left stays. */
export const ORBIT_HOME_OMEGA = 7;

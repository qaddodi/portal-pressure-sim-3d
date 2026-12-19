// The lobule's and the sinusoid's camera shots, as the 2D app's slide cameras name them (decks: cam 'lobule' | 'lobule:fit' | 'lobule:triad' |
// 'lobule:sinusoid' | 'lobule:central' | 'sinusoid'). A shot is the same `Shot` the rest of the scene uses, so `sceneApi.goTo(shot, room)` flies to
// it straight from wherever the camera is (no fit waypoint, 950 ms), fitted into the room the cards leave free.
//
// The views are INSIDE the liver (owner, 19 Nov: "the lobule and sinusoid views have to be INSIDE, like a dive in"). The lobule is built in its own
// local units (R = 3, a slab 0.9 thick) and stands at a point inside the right lobe, at LOBULE_SCALE of the scene (frames.ts); the sinusoid is built
// in its own units and stands inside the lobule, at a sinusoid, one more step down. Opening a view is therefore one straight camera dive from the body:
// anatomy, liver, lobule, sinusoid, and back out the same way. Nothing is built or moved to open one (the views open instantly, owner 17 Nov).
// The shots here are in WORLD units (local × the frame's scale, plus its place), so `goTo` needs nothing else.
import type { Shot } from '../camera/shots.ts';
/** A point in the scene: x, y, z. */
export type V3 = [number, number, number];
import { LOBULE_SCALE, SIN_SCALE, lobuleWorld, sinusoidWorld } from './frames.ts';
import { FILL } from '../camera/room.ts';
import { LOBULE_R } from './sizes.ts';
import { PORTRAIT_ROLL, shownUm } from '../sinusoid/portrait.ts';
import { UNIT_IDS, unitShape, type UnitId } from './geometry.ts';
/** Micrometres across the stretch the sinusoid's own shot frames: `SPAN_UM` of sinusoid/view.ts, kept here so the shots do not import the view. */
const SPAN_UM = 97.4;

/** The lobule's radius in scene units (the body plate is about 4.6 wide) and the slab's thickness. */
export { LOBULE_R };
export const LOBULE_T = 0.9;
/** The views' own origins: each is built around its own (0, 0, 0); frames.ts puts the lobule inside the liver and the sinusoid inside the lobule. */
export const LOBULE_ORIGIN: V3 = [0, 0, 0];
export const SINUSOID_ORIGIN: V3 = [0, 0, 0];
/** The sinusoid's drawn length (portal end at -L/2, central vein end at +L/2). */
export const SINUSOID_L = 6;

export type LobuleCam = 'lobule' | 'lobule:fit' | 'lobule:triad' | 'lobule:sinusoid' | 'lobule:central' | 'lobule:triad-close' | 'lobule:sinusoid-close'
  | 'lobule:central-close' | 'lobule:field' | 'sinusoid'
  | `lobule:unit-${UnitId}`;
export const LOBULE_CAMS: readonly LobuleCam[] = [
  'lobule', 'lobule:fit', 'lobule:triad', 'lobule:sinusoid', 'lobule:central',
  'lobule:triad-close', 'lobule:sinusoid-close', 'lobule:central-close', 'lobule:field', 'sinusoid',
  ...UNIT_IDS.map((u) => `lobule:unit-${u}` as const),
];
/** The camera that centres a lobule unit (geometry.ts units): the slides that compare the units and Show > Lobule drawn as land on it. */
export const unitCam = (u: UnitId): LobuleCam => `lobule:unit-${u}`;

/** The portal triad's frame (Mohammad, 25 Nov, "do it", docs/approved/framing-rules.md S7): 1.75 times closer than 2D's 2x station (zoom 3.5), centred ON the tract (the corner at angle pi, x = -1 R; the small vessels stand out to -1.106 R and its collagen reaches 0.23 R,
 *  collagen-edge.ts TRACT_REACH_PX), not 0.12 R in from it. The triad was 18 % of a Mac room's width and 24 % of a phone's; it is now 31 % to 45 %, the schisto cuff (0.23 R each way) still whole (30 px or more of air upright, 11 px on a phone held sideways: tests/scene-lobule-triad-frame.test.ts). */
export const TRIAD_ZOOM = 3.5;
/** The 2D app's framing of a part: how far from the portal corner (the left one, at angle π) toward the centre the station is, and the zoom over the fit. */
const STATION = {
  fit: { wf: 1, zoom: 1 },
  triad: { wf: 0, zoom: TRIAD_ZOOM },
  sinusoid: { wf: 0.5, zoom: 2 },
  central: { wf: 1, zoom: 2 },
} as const;

/** The closer stations (Mohammad, 8 Dec 2026, Inside the lobule slide 2: "we should zoom more portal venule -> sinusoid -> central vein -> overview"):
 *  the same places, framed tighter, for the one slide that asks. The triad is the venule and its small vessels (the collagen cuff is cut by the room's
 *  edge, as a phone's is; the venule, arteriole and ductule stay whole); the sinusoid is 1.35 x closer, the most that still holds the three zone marks
 *  (zone-marks.ts) inside the room; the central vein is 1.75 x closer. tests/lobule-close-shots.test.ts holds each one's frame in numbers. */
const CLOSE = {
  triad: { wf: 0, zoom: 5 },
  sinusoid: { wf: 0.5, zoom: 2.7 },
  central: { wf: 1, zoom: 3.5 },
} as const;

/** Face on, as 2D shows the lobule: a flat plate seen square (decision B of the atlas plan). The viewer can still orbit from here (the camera rig's limit). */
const YAW = 0, PITCH = 0;
/** 2D's frame box of the fitted lobule (lobule-zoom.js frameBox: half widths wx, hy in lobule radii; 2D fits it into the free room whole, fitInto): a phone's keeps the hexagon nearly the
 *  room's width (1.05 R, so the six neighbours round it show above and below), a laptop's or iPad's leaves 1.52 R either side for the labels. The room solver keeps FILL of the room for the
 *  subject, so each half is made FILL of 2D's, and the hexagon lands the size 2D's `k` gives it. */
const FIT_HALF: [number, number] = [LOBULE_R * 1.52 * FILL, LOBULE_R * 1.04 * FILL];
const FIT_HALF_NARROW: [number, number] = [LOBULE_R * 1.05 * FILL, LOBULE_R * 1.02 * FILL];
/** The whole-lobule shot ('lobule' / 'lobule:fit') frames the lobule's own bounds (24 Nov, Mohammad: "could be more zoomed in so the entire lobule fits the available space"): the hexagon's corners and the glow of the
 *  portal tracts on them reach 1.12 R either side and 0.98 R up and down (measured on the shipped picture), so the free room is fitted to that box on every screen, not to 2D's 1.52 R of room for labels
 *  (the labels sit over the figure on leaders). A narrow stage keeps its own box, which is already the lobule's width. The stations (triad, sinusoid, central) keep 2D's box (FIT_HALF, twice its zoom), exactly as before: they are not part of the whole-lobule fit. */
// (4 Dec, his pick "4 % air", review F-06: the bounds were made FILL of themselves and the solver keeps FILL of the room, so the corners and the glow touched the room's edge, zero air. Now the
//  bounds fill LOBULE_SHARE of the room's limiting side, 2 % of air each side: the lobule about 4 % smaller. FIT_HALF and FIT_HALF_NARROW above are times FILL on purpose, to land 2D's `k`)
/** The share of the free room's limiting side the whole lobule's bounds fill (Mohammad, 4 Dec: "4 % air"). */
export const LOBULE_SHARE = 0.96;
const FIT_BOUNDS: [number, number] = [(LOBULE_R * 1.12 * FILL) / LOBULE_SHARE, (LOBULE_R * 0.98 * FILL) / LOBULE_SHARE];

/** The wide field frame ('lobule:field', docs/approved/nrh-field.md): about two lobules across on a laptop, a phone's room as high as wide; `field: 1` locks focus, blur and fades (parts/dive.ts). */
const FIELD_HALF: [number, number] = [LOBULE_R * 2.6 * FILL, LOBULE_R * 1.7 * FILL];
const FIELD_HALF_NARROW: [number, number] = [LOBULE_R * 1.5 * FILL, LOBULE_R * 1.9 * FILL];
export const fieldShot = (): Shot => ({
  yaw: YAW, pitch: PITCH, r: 6 * LOBULE_SCALE, target: lobuleWorld([LOBULE_ORIGIN[0], LOBULE_ORIGIN[1], LOBULE_ORIGIN[2]]),
  half: [FIELD_HALF[0] * LOBULE_SCALE, FIELD_HALF[1] * LOBULE_SCALE], halfNarrow: [FIELD_HALF_NARROW[0] * LOBULE_SCALE, FIELD_HALF_NARROW[1] * LOBULE_SCALE], field: 1,
});

/** The shot for a lobule camera name (world units: inside the liver). */
export function lobuleShot(cam: LobuleCam): Shot {
  const [ox, oy, oz] = LOBULE_ORIGIN;
  if (cam === 'sinusoid') return sinusoidShot();
  if (cam === 'lobule:field') return fieldShot();
  if (cam.startsWith('lobule:unit-')) return unitShot(cam.slice(12) as UnitId);
  const close = cam.endsWith('-close');
  const part = cam === 'lobule' || cam === 'lobule:fit' ? 'fit' : (cam.slice(7).replace('-close', '') as 'triad' | 'sinusoid' | 'central');
  const st = close ? CLOSE[part as 'triad' | 'sinusoid' | 'central'] : STATION[part];
  // the corner at angle π (x = -1) is the portal tract the 2D framing starts from; the station lies wf of the way from it to the centre.
  // The whole lobule and the central vein look at the centre.
  const along = part === 'fit' || part === 'central' ? 0 : -1 + st.wf;
  return {
    yaw: YAW, pitch: PITCH,
    r: (part === 'fit' ? 6 : 2.5) * LOBULE_SCALE,
    target: lobuleWorld([ox + along * LOBULE_R, oy, oz]),
    half: part === 'fit' ? [FIT_BOUNDS[0] * LOBULE_SCALE, FIT_BOUNDS[1] * LOBULE_SCALE] : [(FIT_HALF[0] / st.zoom) * LOBULE_SCALE, (FIT_HALF[1] / st.zoom) * LOBULE_SCALE],
    // (a phone's whole-lobule box is 2D's 1.05 R, but the corners' dots and the tract glow reach 1.12 R: the box is never narrower than the lobule's own bounds, so none is cut at the screen's edge; capture af1c51a0, Mohammad 25 Nov)
    halfNarrow: [((part === 'fit' ? Math.max(FIT_HALF_NARROW[0], FIT_BOUNDS[0]) : FIT_HALF_NARROW[0]) / st.zoom) * LOBULE_SCALE, (FIT_HALF_NARROW[1] / st.zoom) * LOBULE_SCALE],
  };
}

/** The air round a unit's outline when the camera centres it (lobule radii each way): the rings on its veins and the tracts' small vessels stay whole inside the room. */
export const UNIT_AIR = 0.14;
/** The shot that centres a lobule unit (Mohammad, 8 Dec 2026, the lobule-definitions mocks: "the camera centres the unit"): the outline's box with UNIT_AIR round it fills the room
 *  as the whole lobule's bounds do (LOBULE_SHARE), face on. The Classic lobule is the whole-lobule shot itself, so its button never moves the camera off the slide's own frame. */
export function unitShot(u: UnitId): Shot {
  if (u === 'classic') return lobuleShot('lobule:fit');
  const [ox, oy, oz] = LOBULE_ORIGIN, s = unitShape(u);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of s.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  // (every unit, the Voronoi one too, frames at the lobule's own landing distance or nearer: farther out the dive's blur, the field's softening and the body's dissolve, all functions of the
  //  camera's distance, start; the Voronoi frame once added 0.9 radii of air, sat at twice that distance, and blurred the lobule in focus and dissolved its neighbours: Mohammad 8 Dec, Mac.
  //  tests/lobule-cams-landed.test.ts)
  const air = UNIT_AIR;
  const hx = ((x1 - x0) / 2 + air) * LOBULE_R * FILL / LOBULE_SHARE, hy = ((y1 - y0) / 2 + air) * LOBULE_R * FILL / LOBULE_SHARE;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return {
    yaw: YAW, pitch: PITCH, r: 6 * LOBULE_SCALE,
    target: lobuleWorld([ox + cx * LOBULE_R, oy - cy * LOBULE_R, oz]),
    half: [hx * LOBULE_SCALE, hy * LOBULE_SCALE], halfNarrow: [hx * LOBULE_SCALE, hy * LOBULE_SCALE],
  };
}

/** The sinusoid view's shot: the whole length of one cut sinusoid, portal end left (world units: inside the lobule). On a portrait screen (2D: W < H * 0.95) the sinusoid runs top to bottom (the view's
 *  camera rolls a quarter turn, `roll`, sinusoid/portrait.ts: the plane keeps its own frame, along the lobule's capillary, so the lobule and the sinusoid turn together), so the half extents (screen axes) swap. `shortPx`, the free room's short side in CSS px, gives 2D's own framing (sinusoid-view.js ensureGeo: lerp(40, 54, smooth(380, 720, short))
 *  µm across the short side, at most 14 px per µm (shownUm), plates cut by the edges on a phone, both whole on a large screen); without it the whole stretch is kept in view. */
export function sinusoidShot(portrait = false, shortPx?: number, upstreamUm = 0): Shot {
  const [ox, oy, oz] = SINUSOID_ORIGIN;
  const along = (SINUSOID_L / 2 + 0.4) * SIN_SCALE, across = 1.9 * SIN_SCALE;
  const short = shortPx != null && shortPx > 0 ? (shownUm(shortPx) / 2) * FILL * (SINUSOID_L / SPAN_UM) * SIN_SCALE : null;   // (the room keeps FILL of itself for the subject: 2D shows `across` over the whole short side)
  // (2D fits only the side it names, `short`: the screen's width on a tall stage, its height on a wide one; the other side shows whatever the screen's shape gives, so a short tall room never backs the camera out)
  const half: [number, number] = short != null ? (portrait ? [short, 0] : [0, short]) : portrait ? [across, along] : [along, across];
  // (`upstreamUm`: the camera's middle moved toward the portal end, so a short portrait room holds the venule's throat: sinusoid/inlet.ts PORTRAIT_UPSTREAM_UM)
  const target = sinusoidWorld([ox - upstreamUm * (SINUSOID_L / SPAN_UM), oy, oz]);
  return { yaw: 0, pitch: 0, r: 3 * SIN_SCALE, target, half, ...(portrait ? { roll: PORTRAIT_ROLL } : {}) };
}

/** The corners (scene units) of the box the hand's pan and zoom keep on screen while the sinusoid is the view: the stretch and a plate either side, in the plane's own frame (the camera's roll turns it
 *  on screen in portrait, and the corners are projected through the camera). */
export function sinusoidBox(): V3[] {
  const out: V3[] = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) out.push(sinusoidWorld([sx * (SINUSOID_L / 2 + 0.3), sy * 1.4, sz * 1.0]));
  return out;
}

/** Lobule coordinates (the 2D plane: x right, y DOWN, in lobule radii) to the lobule's own local units, on the slab's middle plane plus z. */
export function lobuleToScene(x: number, y: number, z = 0, out: V3 = [0, 0, 0]): V3 {
  out[0] = LOBULE_ORIGIN[0] + x * LOBULE_R; out[1] = LOBULE_ORIGIN[1] - y * LOBULE_R; out[2] = LOBULE_ORIGIN[2] + z;
  return out;
}

/** The plate's z at a place: 0 everywhere. The lobule is a flat histology plate, as 2D draws it (WP5, atlas-look-plan.md §5.1): every course lies in one
 *  plane, over the painted tissue, so nothing shows a side wall from any angle the camera takes. (It was a swell of ±0.14, which put courses under the tissue.) */
export function slabZ(_x: number, _y: number): number {
  return 0;
}

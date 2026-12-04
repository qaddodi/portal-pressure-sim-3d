import { FOV, halfFor, viewOffsetOf, type Shot } from './shots.ts';
import { FRAMING_TILT_RAD } from './tilt.ts';

// Room first (look-and-feel.md section 8): the cards take their room, then the camera frames the subject in the free room left over,
// by shifting the projection centre. The art is never squeezed and the camera never fights the cards.

/** A rectangle in CSS pixels of the canvas: the free room the cards leave. */
export interface Room {
  x: number; y: number; w: number; h: number;
  /** The glass over the figure's foot on a sideways phone (the pill and the lens key on it, ui/layout/plan.ts glassOf), screen px: a labelled station that would stand in it is cleared by
   *  `glassRoom` (Mohammad, 4 Dec, mock D "Nudge up"). */
  glass?: Glass;
}
/** Where no labelled station may stand: x0 to x1 across, below y0 (screen px). `box`: the subject's own box keeps off it too (a wide screen's pill and lens key, which stand in the
 *  corner of the room right of the cards: Mohammad, 4 Dec, "Figure fills the free room"). */
export interface Glass { x0: number; x1: number; y0: number; box?: boolean }

/** Fraction of the room the subject may fill; the rest is breathing room. */
export const FILL = 0.92;

export function fullRoom(width: number, height: number): Room { return { x: 0, y: 0, w: width, h: height }; }

/** The nearest camera distance at which the shot's half extents fit in the room. */
export function fitDistance(half: readonly [number, number], room: Pick<Room, 'w' | 'h'>, viewportH: number, fill = FILL): number {
  const tan = Math.tan((FOV * Math.PI) / 360);
  const perPx = viewportH / (2 * tan); // pixels per world unit at distance 1
  const needW = (half[0] * 2) / (Math.max(room.w, 1) * fill);
  const needH = (half[1] * 2) / (Math.max(room.h, 1) * fill);
  return Math.max(needW, needH) * perPx;
}

/** How far inside the free room's edge a labelled station stands at least (px): room for its tag and leader (framing rule F3, docs/approved/framing-rules.md). */
export const KEEP_PX = 40;
/** Where a kept point with no depth of its own stands (the figure's plane, scene units). A station's own depth comes with it (decks/hp/cams.ts stationDot, C-17: the dots stand from -0.17 to
 *  +0.06). */
export const KEEP_DEPTH = 0.03;

/**
 * How far inside the room's edge (px) a kept point stands at distance `d` when the camera is turned `dyaw`, `dpitch` about the shot's aim: the exact
 * pinhole projection of a point in the figure's plane.
 */
type Aimed = Pick<Shot, 'target'> & Partial<Pick<Shot, 'yaw' | 'pitch'>>;
function tiltedMargin(shot: Aimed, p: readonly number[], room: Pick<Room, 'w' | 'h'>, perPx: number, d: number, dyaw: number, dpitch: number): number {
  const yaw = (shot.yaw ?? 0) + dyaw, pitch = (shot.pitch ?? 0) + dpitch, cp = Math.cos(pitch), t = shot.target;
  const ex = t[0] + Math.sin(yaw) * cp * d, ey = t[1] + Math.sin(pitch) * d, ez = t[2] + Math.cos(yaw) * cp * d;
  const fx = (t[0] - ex) / d, fy = (t[1] - ey) / d, fz = (t[2] - ez) / d, rl = Math.hypot(fz, fx) || 1, rx = -fz / rl, rz = fx / rl;
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const qx = p[0]! - ex, qy = p[1]! - ey, qz = (p[2] ?? KEEP_DEPTH) - ez;
  const Z = qx * fx + qy * fy + qz * fz || 1e-9;
  return Math.min(room.w / 2 - Math.abs((perPx * (qx * rx + qz * rz)) / Z), room.h / 2 - Math.abs((perPx * (qx * ux + qy * uy + qz * uz)) / Z));
}
/**
 * The sweeps' own tolerance on the 40 px (tests/camera-framing-rules.test.ts allows half a pixel): the tilted corners use 0.4 of it,
 * so a tight slide keeps its 8 px vein (sites/healthy, upright iPhone, 7.5 degrees).
 */
const TILT_SLACK_PX = 0.4;
const TILT_TURNS: readonly (readonly [number, number])[] = [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
/** The nearest distance at which every point the shot must keep stands KEEP_PX inside the room (0 for a shot with none). A point is judged from the shot's aim, which the room's middle shows. */
export function keepDistance(shot: Pick<Shot, 'target' | 'keep'> & Partial<Pick<Shot, 'yaw' | 'pitch'>>, room: Pick<Room, 'w' | 'h'>, viewportH: number): number {
  if (!shot.keep?.length) return 0;
  const perPx = viewportH / (2 * Math.tan((FOV * Math.PI) / 360));
  let d = 0;
  for (const p of shot.keep) {
    // (the point's offset across the view, through the shot's own turn: a turned shot keeps its stations as a face-on one does, C-04)
    const o = viewOffsetOf([p[0], p[1], p[2] ?? KEEP_DEPTH], { yaw: shot.yaw ?? 0, pitch: shot.pitch ?? 0, target: shot.target }), dx = Math.abs(o[0]), dy = Math.abs(o[1]);
    // (px per unit at the nearest allowed distance d: the point stands d-independent offset * perPx / d from the middle; it must be at most half the room less the margin)
    if (dx > 0) d = Math.max(d, (dx * perPx) / Math.max(room.w / 2 - KEEP_PX, 1));
    if (dy > 0) d = Math.max(d, (dy * perPx) / Math.max(room.h / 2 - KEEP_PX, 1));
  }
  // the gentle tilt (tilt.ts; on slides too, 28 Nov) turns the camera about the aim by up to FRAMING_TILT_DEG (7.5 degrees, the owner's cap) each way, which moves a station
  // that stands off the aim's depth: the room keeps the air for the worst corner of the tilt
  // (the least distance, found by halving between this one and a quarter further, at which every kept point still stands KEEP_PX inside the room at every corner)
  if (d > 0) {
    const ok = (dist: number, p: readonly number[]) => TILT_TURNS.every(([a, b]) => tiltedMargin(shot, p, room, perPx, dist, a * FRAMING_TILT_RAD, b * FRAMING_TILT_RAD) >= KEEP_PX - TILT_SLACK_PX);
    let need = d;
    for (const p of shot.keep!) {
      if (ok(need, p)) continue;
      let lo = need, hi = need * 1.25;
      if (!ok(hi, p)) { need = hi; continue; }
      for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (ok(mid, p)) hi = mid; else lo = mid; }
      need = hi;
    }
    d = need;
  }
  return d;
}

/** The distance to use: the shot's own, or further out when the free room is too small for it or for the stations it keeps. */
export function effectiveDistance(
  shot: Pick<Shot, 'r' | 'half' | 'halfNarrow' | 'target' | 'keep' | 'fill'> & Partial<Pick<Shot, 'yaw' | 'pitch'>>,
  room: Pick<Room, 'w' | 'h'>, viewportH: number, _viewportW = Infinity,
): number {
  const half = halfFor(shot, room.w);
  return Math.max(shot.r, fitDistance(half, room, viewportH, shot.fill), keepDistance(shot, room, viewportH));
}

/** The projection shift (pixels) that moves the picture's centre from the middle of the canvas to the middle of the room. */
export function viewOffset(room: Room, width: number, height: number): { x: number; y: number } {
  return { x: width / 2 - (room.x + room.w / 2), y: height / 2 - (room.y + room.h / 2) };
}

/** Where a point stands on screen (px from the room's middle, y down) with the shot fitted at distance `d`: the pinhole projection, the point at its own depth. */
function onScreen(shot: Aimed, p: readonly number[], perPx: number, d: number): { x: number; y: number } {
  const yaw = shot.yaw ?? 0, pitch = shot.pitch ?? 0, cp = Math.cos(pitch), t = shot.target;
  const ex = t[0] + Math.sin(yaw) * cp * d, ey = t[1] + Math.sin(pitch) * d, ez = t[2] + Math.cos(yaw) * cp * d;
  const fx = (t[0] - ex) / d, fy = (t[1] - ey) / d, fz = (t[2] - ez) / d, rl = Math.hypot(fz, fx) || 1, rx = -fz / rl, rz = fx / rl;
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const qx = p[0]! - ex, qy = p[1]! - ey, qz = (p[2] ?? KEEP_DEPTH) - ez;
  const Z = qx * fx + qy * fy + qz * fz || 1e-9;
  return { x: (perPx * (qx * rx + qz * rz)) / Z, y: -(perPx * (qx * ux + qy * uy + qz * uz)) / Z };
}

/** How much of the room's height a subject box that keeps off the glass keeps above it at least when it is panned up: half the air its fill leaves (FILL 0.92: 4 % each side). */
export const BOX_TOP_AIR = (1 - FILL) / 4;
/** The subject's box on screen (its half extents about the room's middle, where the camera puts the shot's aim) at the distance this room fits it at. */
export function subjectBox(shot: GlassShot, r: Pick<Room, 'x' | 'y' | 'w' | 'h'>, viewportH: number, viewportW = Infinity): { x0: number; x1: number; y0: number; y1: number } {
  const d = effectiveDistance(shot, r, viewportH, viewportW), k = viewportH / (2 * Math.tan((FOV * Math.PI) / 360)) / d, half = halfFor(shot, r.w);
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2, hx = half[0] * k, hy = half[1] * k;
  return { x0: cx - hx, x1: cx + hx, y0: cy - hy, y1: cy + hy };
}
const boxUnder = (b: { x0: number; x1: number; y1: number }, g: Glass) => b.y1 > g.y0 && b.x1 > g.x0 && b.x0 < g.x1;

/** The most the picture pans up for the glass, as a share of the room's height (half: the aim never leaves the room). */
const GLASS_PAN_MAX = 0.5;
/**
 * THE NUDGE (Mohammad, 4 Dec, mock D "Nudge up", /mnt/project-files/mocks/2026-12-04-sideways-glass/): on a phone on its side the pill and the lens key stand over the figure's foot, glass on the
 * picture. A labelled station (a point the shot keeps) that would stand under that glass is cleared by panning the picture up, 1 px at a time and only as far as the lowest one needs, never so far
 * that a station at the top comes within KEEP_PX of the room's top; only if that is not enough does the camera back off, in steps of 2 %, about the panned middle. The room is what moves: up by the
 * pan, and smaller about its middle for a back-off, so the rig glides to it as to any room. A room with no glass, or a shot with no stations under it, is returned as it is.
 */
type GlassShot = Pick<Shot, 'r' | 'half' | 'halfNarrow' | 'target' | 'keep' | 'fill'> & Partial<Pick<Shot, 'yaw' | 'pitch'>>;
export function glassRoom(shot: GlassShot, room: Room, viewportH: number, viewportW = Infinity): Room {
  const g = room.glass;
  if (!g || !(shot.keep?.length || g.box) || !(room.w > 1) || !(room.h > 1)) return room;
  const perPx = viewportH / (2 * Math.tan((FOV * Math.PI) / 360)), keep = shot.keep ?? [];
  const at = (r: Room) => {
    const d = effectiveDistance(shot, r, viewportH, viewportW), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    return keep.map((p) => { const o = onScreen(shot, p, perPx, d); return { x: cx + o.x, y: cy + o.y }; });
  };
  const under = (r: Room) => at(r).some((p) => p.y > g.y0 && p.x > g.x0 && p.x < g.x1) || (!!g.box && boxUnder(subjectBox(shot, r, viewportH, viewportW), g));
  if (!under(room)) return room;
  // (the pan: up one pixel at a time while a station is under the glass and every station keeps KEEP_PX below the top; then, if one still is, a 2 % back-off about the middle and the pan
  //  again from there, so the back-off is the least the two together need. The subject's box, where it keeps off the glass, keeps BOX_TOP_AIR of the room's height above it: it is never
  //  panned out of the top of the room)
  const top = room.y + KEEP_PX, lowest = room.y + room.h / 2 - room.h * GLASS_PAN_MAX, up1 = (r: Room): Room => ({ ...r, y: r.y - 1 });
  const boxTop = room.y + BOX_TOP_AIR * room.h;
  const fits = (r: Room) => at(r).every((p) => p.y >= top) && (!g.box || subjectBox(shot, r, viewportH, viewportW).y0 >= boxTop);
  const pan = (r: Room): Room => { while (under(r) && r.y + r.h / 2 > lowest && fits(up1(r))) r = up1(r); return r; };
  let out = pan(room);
  if (g.box && under(out)) {
    // (a wide screen: the least back-off, to a twentieth of a per cent, about the room's middle and panned again, so the subject gives up no more size than clearing the pill takes;
    //  the 2 % steps below would give up to 2 % more)
    const at2 = (f: number): Room => pan({ ...room, x: room.x + (room.w - room.w / f) / 2, y: room.y + (room.h - room.h / f) / 2, w: room.w / f, h: room.h / f });
    let lo = 1, hi = 1.02;
    while (under(at2(hi)) && hi < 4) { lo = hi; hi *= 1.02; }
    for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (under(at2(mid))) lo = mid; else hi = mid; }
    return at2(hi);
  }
  for (let i = 0; i < 70 && under(out); i++) {
    const cx = out.x + out.w / 2, cy = out.y + out.h / 2, w = out.w / 1.02, h = out.h / 1.02;
    out = pan({ ...out, x: cx - w / 2, y: cy - h / 2, w, h });
  }
  return out;
}

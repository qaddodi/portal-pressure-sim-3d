import { fadeMs, reduced, reducedMs, REDUCED_MOVE_MS } from '../../shared/a11y/motion.ts';
import { coveredLook } from '../../boot/ready.ts';
import { Matrix4, PerspectiveCamera, Vector3 } from 'three';
// (scratch vectors for the fit's corners and every projection: no allocation per frame, 4 Dec F-16)
const CORNER = new Vector3(), PROJECTED = new Vector3(), FUSED = new Matrix4();
import { easeInOutCubic, smootherstep } from '../../clock/tween.ts';
import { FIGURE_Z, PLATE_BOUNDS } from '../anatomy/placeholder.ts';
import type { Vec3 } from '../anatomy/vessels.ts';
import { type View, lerpView } from '../gesture/ease.ts';
import type { Rect } from '../gesture/view.ts';
import { type Room, effectiveDistance, glassRoom, viewOffset } from './room.ts';
import { airRoom } from './notes-frame.ts';
import { DIVE_FOV, PLUNGE_RATIO, diveMsOfZoom, dollyDistance, fovAt, fovBump } from './dive.ts';
import { Tilt } from './tilt.ts';
import { LongPath } from './arc.ts';
import { ROOM_MS, frameReach, moveMsOf, stepOf, wholeViewOf, zoomShare, type MoveKind } from './slide-time.ts';
import type { ChasePose } from './chase.ts';
import { BODY_TILT_LIMIT, FOV, ORBIT_HOME_OMEGA, ORBIT_LIMIT, TILT_LIMIT, TURN_LIMIT_DEG, SHOTS, VEIL_WHOLE, type Shot, type ShotName } from './shots.ts';
import { clock } from '../../clock/frame.ts';

/** The lens swell in a plunge (dive.ts: 14 -> 35 degrees and back). OFF (20 Nov 2026, owner: the camera moves as 2D's do, 1:1; 2D has no lens): the dive is the distance and the framing alone. */
export const LENS_SWELL = false;
/** 2D's long-move pull-back (arc.ts). OFF (20 Nov 2026, owner: "zoom in and out should still be ONE shot, not zigzaggy"): a zoom out and in again inside one move reads as a zigzag. Every move is one continuous glide. */
export const LONG_ARC = false;
/** How quickly the aim eases after a followed point (ms): about a third of a second, so a moving tip is followed as one smooth glide, never in steps. */
export const FOLLOW_TAU_MS = 350;
/** A camera approach (the inspector's turn, the follow of a point) under Reduce Motion: a tenth of REDUCED_MOVE_MS,
 *  so the approach (ten time constants to its last 1e-4 of a half turn) lands inside the short form. */
export const REDUCED_TAU_MS = REDUCED_MOVE_MS / 10;
/** The chase camera (chase.ts) comes in and goes out over this long (ms), eased; its pose follows the catheter with a short lag (CHASE_TAU_MS) so a bend never jerks it. */
export const CHASE_MS = 900, CHASE_TAU_MS = 180;

/** Radians of turn per pixel of drag. */
export const ORBIT_PER_PX = 0.006;
/** The most the free turn tilts up or down (radians): just short of straight over or under, where the camera's up would flip. */
export { TILT_LIMIT as PITCH_LIMIT } from './shots.ts';
/** The inspector's tilt stops here (88 degrees): straight up or down the camera has no up vector. */
export const INSPECT_PITCH = (88 * Math.PI) / 180;
/** A soft stop at ±lim: follows the hand exactly up to 70% of the limit, then eases into it (never a hard wall). Exact in the middle, so taking hold again never jumps there. */
export const softLimit = (x: number, lim: number): number => {
  const a = Math.abs(x), k = 0.7 * lim;
  return a <= k ? x : Math.sign(x) * (k + (lim - k) * Math.tanh((a - k) / (lim - k)));
};
/** A turn kept in (-π, π]: the same direction, the short way round. */
export const wrapTurn = (x: number): number => (Math.abs(x) <= Math.PI ? x : x - 2 * Math.PI * Math.round(x / (2 * Math.PI)));
/** The tilt after a drag of `dy` CSS pixels (down = positive): the top of the figure comes toward the viewer. */
export const dragToPitch = (start: number, dy: number): number => start + dy * ORBIT_PER_PX;

/** The orbit angle after a drag of `dx` CSS pixels (positive = to the right) from `start`. The figure follows the finger or pointer: its front
 *  face moves the way the drag moves, which means the camera swings the other way, so yaw goes down as dx goes up. One rule for every input
 *  (touch, mouse, pen and trackpad all arrive as pointer events); Stage.tsx calls nothing else. */
export const dragToOrbit = (start: number, dx: number): number => start - dx * ORBIT_PER_PX;

/** The turn `t` ms after Fit started it home from `x0` (radians): a critically damped spring home to the shot, `(x0 (1 + ωs)) e^(-ωs)` with s in seconds. It never overshoots,
 *  is `x0` at 0 and settles (under a thousandth of a radian) in about 1.3 s at ORBIT_HOME_OMEGA. The gesture controller steps it on Fit (refit); this is the one place its shape lives. */
export const orbitHome = (x0: number, t: number, omega = ORBIT_HOME_OMEGA): number => {
  const s = Math.max(0, t) / 1000;
  return x0 * (1 + omega * s) * Math.exp(-omega * s);
};

/** The camera's curve: the quintic smootherstep (clock/tween.ts; 2D's camera ease). Its speed and its acceleration both start and end at zero, so a long glide has no catch half way. */
export const easeCamera = smootherstep;
export { easeInOutCubic };
/** The carry of a glide begun while another is moving (2D's idea, ease.js carried: start at the speed the view has, not from rest). 2D adds c·t(1−t)² to the ease and caps c at 0.8 so the progress never passes 1; that cap cannot hold a
 *  fast move's speed across a retarget (the camera following a catheter tip, a slide changed mid-move), so the speed dipped at every retarget and the picture pulsed. Here the progress is the cubic Hermite from 0 to 1 that starts with slope c and ends at
 *  rest (never reverses for c up to 3), blended into easeCamera so a carry of 0 is exactly 2D's curve and a small one is 2D's too. */
export const CARRY_MAX = 3;
export const easeCarry = (t: number, c: number): number => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (!(c > 0)) return easeCamera(t);
  const m = Math.min(c, CARRY_MAX), t2 = t * t, t3 = t2 * t;
  const hermite = (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3);
  const w = Math.min(1, m / 0.8);   // (a carry of 0.8 or more is all Hermite; a smaller one eases in from the quintic)
  return Math.min(1, Math.max(0, easeCamera(t) * (1 - w) + hermite * w));
};
/** The ease of a dive inside the liver, lobule <-> sinusoid (30 Nov 2026, Mohammad: "zooming from lobule to sinusoid it seems is a linear motion;
 *  it shouldn't be"). The zoom is already on a log scale; the plain cubic it ran on left the first and last tenth of the move at 3 % and 2 % of the zoom
 *  and a top speed of 1.5 times the average, which reads as an even glide. Halfway between the cubic and 2D's quintic (easeCamera): both ends at rest,
 *  top speed about 1.7 times the average, and the crossfade (share 0.42 to 0.86) still gets about 0.5 s, not the quintic's 0.4 s. tests/dive-ease.test.ts. */
export const easeInside = (k: number): number => (k <= 0 ? 0 : k >= 1 ? 1 : 0.5 * (k * k * (3 - 2 * k)) + 0.5 * easeCamera(k));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Shortest way round between two angles, so a turn never spins the long way. */
export function lerpAngle(a: number, b: number, k: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}

interface Pose { shot: Shot; room: Room }

const copyShot = (s: Shot): Shot => ({
  yaw: s.yaw, pitch: s.pitch, r: s.r, target: [...s.target], half: [...s.half], ...(s.roll ? { roll: s.roll } : {}),
  ...(s.halfNarrow ? { halfNarrow: [...s.halfNarrow] as [number, number] } : {}), ...(s.keep ? { keep: s.keep } : {}),
  ...(s.fill ? { fill: s.fill } : {}), ...(s.field ? { field: s.field } : {}) });
/** A blend's narrow-stage extents: only where one of the two shots has its own (a shot without one frames a phone as any other screen). */
/** The points a move keeps inside the room: the ones of the end it is nearer (the in-flight distance is the even glide between the two ends' own, so only the rest pose reads them). */
const keepOf = (a: Shot, b: Shot, k: number): { keep?: Shot['keep']; fill?: number } => { const s = k >= 0.5 ? b : a; return { ...(s.keep ? { keep: s.keep } : {}), ...(s.fill ? { fill: s.fill } : {}) }; };
const narrowOf = (a: Shot, b: Shot, f: (x: number, y: number) => number): { halfNarrow?: [number, number] } => {
  if (!a.halfNarrow && !b.halfNarrow) return {};
  const p = a.halfNarrow ?? a.half, q = b.halfNarrow ?? b.half;
  return { halfNarrow: [f(p[0], q[0]), f(p[1], q[1])] };
};
const copyRoom = (r: Room): Room => ({ ...r });
/** A blend's roll: the two shots' rolls on the move's own eased share, so the picture turns in the same move that zooms and pans it (the lobule and the sinusoid turn together, Mohammad 20 Nov 2026). Left out when
 *  both are square (exact at both ends: a move lands on its shot's own roll to the last digit). */
const rollOf = (a: Shot, b: Shot, k: number): { roll?: number } => {
  const p = a.roll ?? 0, q = b.roll ?? 0;
  if (p === 0 && q === 0) return {};
  return { roll: k <= 0 ? p : k >= 1 ? q : lerp(p, q, k) };
};

/** A blend's field share (Shot.field): the two shots' on the move's own eased share, left out when both are 0. */
const fieldOf = (a: Shot, b: Shot, k: number): { field?: number } => {
  const p = a.field ?? 0, q = b.field ?? 0;
  return p === 0 && q === 0 ? {} : { field: k <= 0 ? p : k >= 1 ? q : lerp(p, q, k) };
};

/** Beyond this ratio between two shots' distances the move is a dive (body to lobule is 200 to 1, lobule to sinusoid 20 to 1): see `blendPose`. */
export const DIVE_RATIO = 6;
/** A shot at least this far (scene units) is a body shot: a dive in from it keeps the view (plan 30). */
const BODY_R_MIN = 0.5;
/** Two shots that ask for the same picture (C-02): the same pose, extents and turn, and the same points kept and fill (a held slide's shot is a new object with the same frame). */
const samePic = (a: Shot, b: Shot): boolean => {
  const near = (x: number, y: number) => Math.abs(x - y) < 1e-9;
  const ka = a.keep ?? [], kb = b.keep ?? [];
  return sameShot(a, b) && near(a.yaw, b.yaw) && near(a.pitch, b.pitch) && near(a.roll ?? 0, b.roll ?? 0) && near(a.fill ?? 0, b.fill ?? 0) && near(a.field ?? 0, b.field ?? 0)
    && (a.halfNarrow ?? a.half).every((v, i) => near(v, (b.halfNarrow ?? b.half)[i]!))
    && ka.length === kb.length && ka.every((p, i) => p.every((v, j) => near(v, kb[i]![j]!)));
};
const sameRoom = (a: Room, b: Room): boolean => Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5 && Math.abs(a.w - b.w) < 0.5 && Math.abs(a.h - b.h) < 0.5;
const sameShot = (a: Shot, b: Shot): boolean => Math.abs(a.r - b.r) < 1e-9 && a.target.every((v, i) => Math.abs(v - b.target[i]!) < 1e-9) && Math.abs(a.half[0] - b.half[0]) < 1e-9 && Math.abs(a.half[1] - b.half[1]) < 1e-9;
const isDive = (a: Pose, b: Pose) => Math.max(a.shot.r, b.shot.r) / Math.max(1e-9, Math.min(a.shot.r, b.shot.r)) > DIVE_RATIO;

/** The pose halfway (k) between two: every field interpolated directly, so the camera goes straight from any view to any view with no
 *  fit-everything waypoint in between (Mohammad, 18 Nov).
 *  A dive (the two distances differ by more than DIVE_RATIO: into the liver, the lobule, the sinusoid, and back out) zooms the way the eye does: the distance and the
 *  framing change by the same ratio every moment (geometric, so the picture grows evenly instead of nothing happening and then a plunge at the end), and the aim
 *  settles on the target as the distance closes (the target's share is the distance covered), so the place dived to stays in the middle of the picture all the way. */
/** A shot may fit one side only (half 0 on the other: the sinusoid fits its short side, 2D's rule). For blending, the free side takes the extent the room's shape gives the fitted one,
 *  which frames the shot exactly the same at the end. Blending a 0 straight (geo falls back to a line to 0) made the fit distance sag and then collapse near the end of the move: the camera
 *  ran 2.2x closer in one frame as the Lobule -> Sinusoid zoom landed (and the same going out). */
function fillHalf(p: Pose): Pose {
  const h = p.shot.half, w = p.room.w > 1 ? p.room.w : 1, ht = p.room.h > 1 ? p.room.h : 1;
  if ((h[0] > 0) === (h[1] > 0)) return p;
  const half: [number, number] = h[0] > 0 ? [h[0], (h[0] * ht) / w] : [(h[1] * w) / ht, h[1]];
  return { shot: { ...p.shot, half }, room: p.room };
}
/** What the even glide needs to know about a move's zoom: the camera's distance at its two ends (as the room fits them) and the pixels one scene unit spans at distance 1 (the lens). */
export interface ZoomEnds { da: number; db: number; px?: number }
/** The even glide (2D cam-arc.js lerpInto, STG-4): the zoom runs on a log scale, so it neither rushes at one end nor crawls at the other, and the aim and the room go with the ZOOM's share (not the clock's)
 *  so that every point of the figure travels a straight line on the screen: a point's place is `o + p·s`, the zoom `s` is linear in the share q by its definition, and the offset `o` (the room's middle
 *  less the aim times the zoom) is made linear in q too, which gives the aim as 2D's pan: it is derived from the offsets, not interpolated itself (interpolated, it bows every point's path).
 *  Linear in the distance (what this did until 20 Nov) zoomed in with a rush at its end, out with a rush at its start, and curved the paths. `z`: the move's zoom ends (rig.zoomEnds); without it the shots' own
 *  `r`, and the aim goes with the share q directly. Angles stay linear (a turn is not a zoom). */
export function blendPose(a0: Pose, b0: Pose, k: number, arc = 1, z?: ZoomEnds): Pose {
  const a = fillHalf(a0), b = fillHalf(b0);
  if (isDive(a, b)) return blendDive(a, b, k, arc, z);
  const da = z?.da ?? a.shot.r, db = z?.db ?? b.shot.r, q = zoomShare(da, db, k);
  const room = { x: lerp(a.room.x, b.room.x, q), y: lerp(a.room.y, b.room.y, q), w: lerp(a.room.w, b.room.w, q), h: lerp(a.room.h, b.room.h, q) };
  const ta = a.shot.target, tb = b.shot.target;
  let tx = lerp(ta[0], tb[0], q), ty = lerp(ta[1], tb[1], q);
  if (z?.px && z.px > 0 && da > 0 && db > 0 && a.room.w > 1 && b.room.w > 1) {
    // the aim that keeps each point's screen offset linear in q: o = Rc ∓ T·s (x: room middle less aim·s; y is flipped), then T back from the offset at this q
    const sa = z.px / da, sb = z.px / db, s = sa + (sb - sa) * q;
    const cx = (r: Room) => r.x + r.w / 2, cy = (r: Room) => r.y + r.h / 2;
    const oxa = cx(a.room) - ta[0] * sa, oxb = cx(b.room) - tb[0] * sb, oya = cy(a.room) + ta[1] * sa, oyb = cy(b.room) + tb[1] * sb;
    tx = (cx(room) - lerp(oxa, oxb, q)) / s; ty = (lerp(oya, oyb, q) - cy(room)) / s;
  }
  return {
    shot: {
      yaw: lerpAngle(a.shot.yaw, b.shot.yaw, k), pitch: lerp(a.shot.pitch, b.shot.pitch, k), r: geo(a.shot.r, b.shot.r, k),
      target: [tx, ty, lerp(ta[2], tb[2], q)],
      half: [geo(a.shot.half[0], b.shot.half[0], k), geo(a.shot.half[1], b.shot.half[1], k)],
      ...rollOf(a.shot, b.shot, k),
      ...fieldOf(a.shot, b.shot, k),
      ...narrowOf(a.shot, b.shot, (x, y) => geo(x, y, k)),
      ...keepOf(a.shot, b.shot, k),
    },
    // (a move that is not a dive: the room goes with the zoom's share q, as blendDive's does)
    room,
  };
}

/** The cinematic arc of a dive: the camera swings a little to one side and rises as it plunges, then settles square on the place it dives to, instead of a straight push. A bell in k (zero at both ends, so a
 *  move that lands or starts leaves the shots' own yaw and pitch exactly; the same both ways, so the way out is the way in run backward). Its size grows with how deep the move goes (body to lobule 0.2 rad
 *  of yaw and 0.09 of pitch, lobule to sinusoid about half that); Reduce Motion passes `arc` 0. */
// (OFF in the rig since 20 Nov: the swing read as a zigzag; the rig passes arc 0. blendPose(…, arc = 1) still computes it for the test.)
export const ARC_YAW = 0.2, ARC_PITCH = 0.09;
export function arcBell(k: number): number { const s = Math.sin(Math.PI * Math.min(1, Math.max(0, k))); return s * s; }
export function arcSize(ra: number, rb: number): number {
  const ratio = Math.max(ra, rb) / Math.max(1e-9, Math.min(ra, rb));
  return Math.min(1, Math.log(ratio / DIVE_RATIO + 1) / Math.log(200 / DIVE_RATIO + 1));
}
const geo = (a: number, b: number, k: number) => (k <= 0 ? a : k >= 1 ? b : a > 0 && b > 0 ? a * Math.pow(b / a, k) : lerp(a, b, k));   // (exact at both ends: a move lands on its shot to the last digit)
/** The room's share in a dive (blendDive's q) at the pose `c` between `a` and `b`. */
function roomShareOf(a: Pose, b: Pose, c: Pose): number {
  return diveRoomMove(a.shot.r, b.shot.r, c.shot.r);
}
/** The room's share in a dive with the camera at distance r (a.r to b.r): the zoom's own share, log(a/r) / log(a/b), the same both ways. Tied to the aim's share q (21539e4) the room and the aim
 *  ran on different profiles and pulled the place dived to one way and back on screen (the zoom out of the sinusoid zigzagged); on the zoom's share it moves one way. tests/camera-one-shot.test.ts traces it. */
export function diveRoomShare(ra: number, rb: number, r: number): number {
  const span = ra - rb;
  if (Math.abs(span) < 1e-12 || !(r > 0)) return 1;
  return Math.min(1, Math.max(0, Math.log(ra / r) / Math.log(ra / rb)));
}
/** The share of a dive from or to the body (the zoom's log share, which is the move's eased share) over which the place dived to is brought to
 *  the middle of the room and out from it: the camera TURNS to the place early, while the picture is still the body, and the rest of the dive is a
 *  straight push into the middle of the screen (Mohammad, 27 Nov, the Sites deck, anatomy to the lobule: "zooming to the portal vein area, then
 *  going towards the lobule and zooming in"). The place's screen offset used to be let go on the distance's linear share, which is almost all of it
 *  by the first tenth of a geometric zoom of a thousand times, while the picture, which is that offset on screen, held the place at its first
 *  off-centre spot (130 px up and left on a Mac) for the first fifth of the move and then slid it to the middle at a steady pace over the rest:
 *  the liver's neighbourhood magnified where it stood, then a pan across tissue grown a hundred times, the two legs. Out is the same run backward. */
export const AIM_SETTLE = 0.4;
/** How far the room has gone in a dive at the camera's distance r. A dive from or to the body settles the place on the middle of the room by AIM_SETTLE (aimShare), so the room
 *  goes the same way, on the same share: a place already in the middle of a room that is still gliding drifted the rest of the move toward where the room ends (the iPad's Lobule
 *  dive, 2 Dec 2026: the stain pill moved the lobule's room 21 px up from the Anatomy's, and the lobule overshot its landing by 12 px and crept back for a second).
 *  Inside the liver (lobule <-> sinusoid) it is the zoom's own share, as before. */
export function diveRoomMove(ra: number, rb: number, r: number): number {
  const m = diveRoomShare(ra, rb, r);
  if (Math.max(ra, rb) < BODY_R_MIN) return m;
  return ra >= rb ? aimShare(m) : 1 - aimShare(1 - m);
}
export function aimShare(kc: number): number { const t = Math.min(1, Math.max(0, kc / AIM_SETTLE)); return t * t * (3 - 2 * t); }
function blendDive(a: Pose, b: Pose, k: number, arc = 1, z?: ZoomEnds): Pose {
  const swing = arc * arcSize(a.shot.r, b.shot.r) * arcBell(k);
  const r = geo(a.shot.r, b.shot.r, k);
  // the share of the way the aim has gone: 0 at the start, 1 at the end, and most of it early when diving in (the distance is still large), so the target is centred before the close part
  const span = a.shot.r - b.shot.r;
  const q = Math.abs(span) < 1e-12 ? k : Math.min(1, Math.max(0, (a.shot.r - r) / span));
  // The camera's roll turns the picture about the AIM (the room's middle). The aim is still some way from the place dived to for most of the dive (it settles as the distance closes), so a roll
  // run on top swings that place round the middle in an arc: on a portrait screen the lobule to sinusoid dive sent the sinusoid up and out and back (24 Nov: "crazy places before landing"). The
  // offset between the aim and the place is turned the other way by the roll (about the view axis, the plane's x and y at the dive's square view), so on screen the place keeps the straight
  // line it has without a roll and the picture turns about it. Exact at both ends (the offset is nil at the landing, the roll nil at the start of a move that is not rolled).
  const rl = rollOf(a.shot, b.shot, k).roll ?? 0;
  // the place dived to (going in) or from (coming out) is the closer end's aim, `c`; the other end's aim, `far`, is where the camera starts looking (or ends)
  const inNow = a.shot.r >= b.shot.r, c = inNow ? b.shot : a.shot, far = inNow ? a.shot : b.shot;
  // (inside the liver, lobule <-> sinusoid, the offset is let go as ONE glide on the move's own eased share, not on the distance's share q: q keeps the place nearly where it stood for most of the zoom and then sends it across the
  //  screen in the last third, a lurch. The place's screen offset is the world offset over the camera's distance, so the world offset is the far end's, times the share left and r / far.r.)
  const inside = Math.max(a.shot.r, b.shot.r) < BODY_R_MIN, kc = inNow ? k : 1 - k;
  // (k is already the move's eased share, and the room's centre goes with it (diveRoomShare is k here), so the place's screen offset is linear in it: one straight line.
  //  From the body the place is let go on the AIM_SETTLE share of the move instead (aimShare), see there)
  const sk = inside ? kc : aimShare(kc);
  // (the distance the camera is REALLY at is the room's fit of the shot's extents, not the shot's own r: the offset on screen is over that, so the ends' fitted distances (z) stand in for r)
  const dEnd = z && z.da > 0 && z.db > 0 ? (inNow ? z.da : z.db) : far.r, dNow = z && z.da > 0 && z.db > 0 ? geo(z.da, z.db, k) : r;
  const w = ((1 - sk) * dNow) / dEnd;
  let dx = w * (far.target[0] - c.target[0]), dy = w * (far.target[1] - c.target[1]);
  if (rl !== 0) { const cs = Math.cos(rl), sn = Math.sin(rl); [dx, dy] = [dx * cs - dy * sn, dx * sn + dy * cs]; }
  return {
    shot: {
      yaw: lerpAngle(a.shot.yaw, b.shot.yaw, k) + ARC_YAW * swing, pitch: lerp(a.shot.pitch, b.shot.pitch, k) + ARC_PITCH * swing, r,
      target: [c.target[0] + dx, c.target[1] + dy, lerp(a.shot.target[2], b.shot.target[2], q)],
      half: [geo(a.shot.half[0], b.shot.half[0], k), geo(a.shot.half[1], b.shot.half[1], k)],
      ...rollOf(a.shot, b.shot, k),
      ...fieldOf(a.shot, b.shot, k),
      ...narrowOf(a.shot, b.shot, (x, y) => geo(x, y, k)),
      ...keepOf(a.shot, b.shot, k),
    },
    room: (() => { const m = diveRoomMove(a.shot.r, b.shot.r, r); return { x: lerp(a.room.x, b.room.x, m), y: lerp(a.room.y, b.room.y, m), w: lerp(a.room.w, b.room.w, m), h: lerp(a.room.h, b.room.h, m) }; })(),
  };
}

/** One owner of the camera. The clock calls `update(now)` once per frame, in its order (engine, tweens, camera, render, tags), and keeps
 *  asking for frames while it returns true. */
export class CameraRig {
  readonly camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  private from: Pose;
  private to: Pose;
  private cur: Pose;
  /** The move's own clock (2D createSlideClock): ms into the move, advanced each frame by what the frame took but never by more than STEP_MAX, so a stalled frame pauses the move where it stood instead of landing the next part of it in one jump. -1 `lastT`: the first frame draws the start. */
  private at = 0;
  private lastT = -1;
  private dur = 0;
  /** The camera's distance at the move's two ends as the room fits them: what the even glide's zoom share is measured on (blendPose). */
  private zoomEnds: ZoomEnds | null = null;
  /** The camera's distance now while a plain (not a dive) move is in flight: the move's zoom as ONE geometric glide between the two ends' distances (2D's even glide, `geo(da, db, share)`), or 0 (the pose's own `effectiveDistance`:
   *  at rest, in a dive, and at the move's landing, where the two are the same number). The pose's own is the farther of `r` and what its two half extents need, each blended on its own, so it is not monotone: when the
   *  fitting axis changes between two shots (one frames the height, the next the width) the distance dipped between them, a zoom in and back out inside one move: the zigzag (22 Nov). tests/camera-slide-paths.test.ts. */
  private distNow = 0;
  /** A refit that came while the camera flew (a card settled, the dock glided): the landing distance goes from the one the move was heading for (`from`) to the new room's
   *  on the rest of the move's own share (from `e0`), so the zoom never steps in one frame; null otherwise. */
  private zoomLate: { from: number; e0: number; d0?: number } | null = null;
  /** The move's zoom ends as they stand this frame: the landing distance with a late refit carried in (zoomLate). */
  private zoomNow(e: number): ZoomEnds | null {
    const z = this.zoomEnds, L = this.zoomLate;
    if (!z || !L || !(L.from > 0) || !(z.db > 0)) return z;
    const u = easeCamera(Math.min(1, Math.max(0, (e - L.e0) / Math.max(1e-6, 1 - L.e0))));
    return { ...z, db: geo(L.from, z.db, u) };
  }
  /** The speed the move began with (easeCarry's slope): zero from a standstill. */
  private carry = 0;
  /** The progress the last frame was drawn at (the eased value the pose is at now). */
  private eNow = 0;
  /** A point the aim follows (the catheter's tip on the way in), or null. Smoothed, never a restart: while a move is on its way its destination drifts to the point, and once it lands the aim eases after it. */
  private followAt: [number, number, number] | null = null;
  private followT = 0;
  /** A move retargeted in flight starts with the velocity it had (a Hermite curve for the aim and the width: the curve bends toward the new target instead of stopping at a corner); null from a standstill. */
  private hv: { x: number; y: number; lh: number } | null = null;
  /** The camera's distance on that Hermite this frame (0: none). */
  private hermD = 0;
  /** The aim's speed per ms (x, y in world units, lh the log of the camera's distance: the zoom as it is drawn, not the shot's extents), sampled each frame of a move: what a retarget carries on. */
  private readonly vel = { on: false, t: 0, x: 0, y: 0, lh: 0 };
  private velLast = { t: 0, x: 0, y: 0, lh: 0, ok: false };
  /** The camera's distance now, as `apply` draws it (the glide's while a move flies, the pose's own fit at rest). */
  private distHere(): number {
    if (this.distNow > 0) return this.distNow;
    const room = this.cur.room, sc = this.scaleNow.w > 1 ? this.scaleNow : room.w > 1 ? room : { w: this.width, h: this.height };
    return effectiveDistance(this.cur.shot, sc, this.height, this.width);
  }
  /** 2D's long-move path (arc.ts) for this move, or null for the plain glide. */
  private long: LongPath | null = null;
  private readonly longPath = new LongPath();
  /** What the last frame advanced the move's clock by, ms. */
  private step = 0;
  private active = false;
  /** The curve of a move that brings its own (a time-lapse's slow push: 2D's driftEase); null for the plain glide's easeCarry. */
  private easeFn: ((k: number) => number) | null = null;
  private orbit = 0;
  private orbitFrom = 0;
  /** Where the turn is heading with the move in flight: 0 (a new shot starts square on), or where it stands when only the room changed (a card opened). */
  private orbitTo = 0;
  /** The viewer's tilt up or down (within TILT_LIMIT, where the gate allows; zero otherwise), eased home with a new shot like the turn. */
  private pitchOrbit = 0;
  private pitchFrom = 0;
  private pitchTo = 0;
  /** The lens's share now (0 the long lens, 1 the widest, dive.ts), the share a move began with (a move reversed mid-plunge carries it, so the lens never jumps) and whether this move is a plunge into the figure. */
  private bump = 0;
  private bumpFrom = 0;
  private bumpTo = 0;
  private plunge = false;
  /** The share of the way the room has gone in the move now (see update). */
  private roomP = 0;
  /** The room size the camera's distance is fitted to (owner, 20 Nov: opening a card or a sheet never zooms the figure out, it only pans it into the free room). Only an explicit fit, a
   *  goTo (a view, a slide, a test's own shot, Fit), sets it; a change of room alone (setRoom) moves the picture's centre into the new room and keeps this, so the zoom stays. */
  private scaleFrom = { w: 0, h: 0 };
  private scaleTo = { w: 0, h: 0 };
  private scaleNow = { w: 0, h: 0 };
  private keepScale = false;
  /** The kind of move a refit with no time of its own is timed as (the one timing table): a guided step onto the same shot (setRoom's homeTurn), else the hand's. */
  private roomKind: MoveKind = 'hand';
  /** A move whose frame and room stay but whose turn goes home (levelOut): it is a move, never the same picture. */
  private turning = false;
  /** The room size the distance is fitted to now (debug: pps.rig). */
  get fitSize(): { w: number; h: number } { return { ...this.scaleNow }; }
  private lateRoom: { from: Room; e0: number } | null = null;
  /** A refit that came while a dive flew: the fitted room's size goes on from where it stood to the new one on the dive's own share
   *  (`p0` the room's share then, or `e0` the clock's when the room had all but arrived), so the camera's distance (the fit of the shot
   *  in that size) never steps by a share of the change in one frame. */
  private lateScale: { from: { w: number; h: number }; p0: number; e0: number; clock: boolean } | null = null;
  private width = 1;
  private height = 1;
  private dirty = true;
  private readonly pos = new Vector3();
  /** Where the eye would be with the shot's own yaw and pitch only (no orbit, tilt or inspector turn): it follows every shot change and dolly on the camera's own easing; the hand's zoom and pan are projection changes and do not move it. */
  readonly restEye = new Vector3();
  /** How far the eye is turned off `restEye` about the target, 0 (at rest) to 1 (TURN_LIMIT_DEG or more). */
  offRest = 0;
  private readonly offA = new Vector3();
  private readonly offB = new Vector3();
  /** What the hand's pan and zoom keep on screen: the body plate, or (inside the liver) the lobule's or the sinusoid's own box. Its corners, in scene units. */
  private subject: readonly Vec3[] | null = null;
  /** The hand's view on top of the shot: zoom k (the camera's own zoom, about the projection centre) and a pan in canvas px. Identity = the shot's framing. */
  private hand: View = { k: 1, x: 0, y: 0 };
  private handFrom: View = { k: 1, x: 0, y: 0 };
  private handTween = false;
  /** A dive that starts with the hand's zoom or pan off the fit (the viewer is zoomed in on another part of the figure): the place dived to (a world point), where it stands on screen now against where the
   *  camera alone would put it (px), and the hand's zoom. The hand's way home is then not on the clock but follows the dive (`stepDiveHand`), so the place dived to only ever goes one way. */
  private diveHand: { p: Vector3; sx: number; sy: number; lx: number; ly: number; k0: number; k1: number } | null = null;
  /** Where the hand ends this move: home, or (a dive back out to the view he left) the hand view he had when he went in. */
  private handEnd: View = { k: 1, x: 0, y: 0 };
  /** The body view he dived from (plan 30): the shot, the hand's zoom and pan and his turn and tilt. A dive back out to the same shot lands on it, not on the fit. */
  private kept: { shot: Shot; hand: View; orbit: number; pitch: number } | null = null;
  /** Forget the kept body view (a reset, a slide to another camera or a preset change). */
  dropKept(): void { this.kept = null; }
  private placedFirst = false;
  /** The plate the hand may pan the figure within (the body's plate, or the Circuit's map), as a rectangle in the plane at depth z. */
  private bounds: { x0: number; x1: number; y0: number; y1: number; z: number } = { ...PLATE_BOUNDS, z: FIGURE_Z };
  readonly reduceMotion: boolean;
  /** The chase camera's pose to be at (null: none). Engaged, the picture is the chase's, eased in from the shot the camera is on; the room's centring and the hand's zoom stay. */
  private chaseGoal: ChasePose | null = null;
  private chaseCur: ChasePose | null = null;
  private chaseK = 0;
  private chaseT = 0;
  private chaseMoving = false;
  /** The chase is easing out (it was asked to go and its share is not yet nothing): the picture is still partly the chase's. */
  get chaseLeaving(): boolean { return this.chaseCur !== null && this.chaseGoal === null; }
  /** Any of the chase is in the picture (engaged, or easing in or out): the camera follows the catheter's tip and the hand does not move it (Stage's gesture lock). */
  get chasing(): boolean { return this.chaseCur !== null; }
  /** A dive waits for its parts (scene.hold): the chase stands where it is, as the rest of the camera does, and the move that comes takes the picture on from there. */
  holdChase = false;
  /** The move in flight lands on the chase (it was asked for with the chase on): its end is the chase's pose and lens, and on landing the chase
   *  takes the picture with nothing changed. The shot the slide asked for is kept under it, for when the chase leaves on its own. */
  private chaseLand: { shot: Shot; room: Room } | null = null;
  /** The lens's share for a field of view (fovAt's inverse). */
  private static lensShare(fov: number): number { return (fov - FOV) / (DIVE_FOV - FOV); }
  /** The distance a shot needs (before the lens's dolly) for the camera to stand `dist` from its aim on a `fov` lens: dollyDistance's inverse. */
  private static baseDist(dist: number, fov: number): number { return (dist * Math.tan((fov * Math.PI) / 360)) / Math.tan((FOV * Math.PI) / 360); }
  /** The chase as a shot: its turn, tilt and aim, a distance that the shot's own fit never overrides, the room it is in. */
  private chaseShot(c: ChasePose, under: Shot): Shot {
    return { yaw: c.yaw, pitch: c.pitch, r: CameraRig.baseDist(c.dist, c.fov), target: [c.target[0], c.target[1], c.target[2]], half: [1e-9, 1e-9], ...(under.roll ? { roll: under.roll } : {}) };
  }
  /** ONE OWNER (25 Nov, HVPG 4 to 5, "a camera tilt or something"): a move begun while the chase is in the picture starts from the picture as it
   *  is drawn. The chase's share is folded into the camera's own pose (its turn, tilt, aim and distance) and its lens into the lens's share, and the
   *  chase lets go: nothing on screen changes in that frame. Before, a dive waited for the chase to ease out over 900 ms (the camera backed off,
   *  turned to the body shot's own angle and changed lens), then dove and turned back; and a chase asked for in a dive came in after it landed,
   *  a second move. */
  private absorbChase(): void {
    const cc = this.chaseCur;
    if (!cc) return;
    const ck = easeCamera(this.chaseK);
    if (ck > 0) {
      const shot = this.cur.shot, fov0 = fovAt(this.bump), r0 = dollyDistance(this.distHere(), fov0);
      const fov = lerp(fov0, cc.fov, ck), r = geo(r0, cc.dist, ck);
      const target: [number, number, number] = [lerp(shot.target[0], cc.target[0], ck), lerp(shot.target[1], cc.target[1], ck), lerp(shot.target[2], cc.target[2], ck)];
      const yaw = lerp(shot.yaw, cc.yaw, ck), pitch = lerp(shot.pitch, cc.pitch, ck);
      this.cur = { shot: { ...copyShot(shot), yaw, pitch, target, r: CameraRig.baseDist(r, fov), half: [1e-9, 1e-9] }, room: this.cur.room };
      delete this.cur.shot.keep; delete this.cur.shot.fill; delete this.cur.shot.halfNarrow;
      this.bump = CameraRig.lensShare(fov); this.distNow = 0;
    }
    this.chaseK = 0; this.chaseT = 0; this.chaseMoving = false;
    // (a chase that stays asked for comes back as the move's end: goTo; one that was leaving is gone)
    if (!this.chaseGoal) this.chaseCur = null;
  }
  setChase(p: ChasePose | null): void {
    this.chaseGoal = p;
    if (p && !this.chaseCur) this.chaseCur = { yaw: p.yaw, pitch: p.pitch, dist: p.dist, fov: p.fov, target: [p.target[0], p.target[1], p.target[2]] };
    this.dirty = true;
  }
  /** One frame of the chase: its share eases to 1 (or 0) over CHASE_MS, and its pose follows the goal with a short lag. True while either is still going. */
  private stepChase(now: number): boolean {
    const g = this.chaseGoal, c = this.chaseCur;
    if (!c) { this.chaseT = 0; this.chaseMoving = false; return false; }
    if (this.holdChase) { this.chaseT = 0; this.chaseMoving = false; return false; }
    const dt = this.chaseT > 0 ? Math.min(clock.hitchCap(100), Math.max(0, now - this.chaseT)) : 16;
    this.chaseT = now;
    // (Reduce Motion: the chase keeps a short glide, fadeMs of CHASE_MS (240 to 420 ms), never a landing in one frame: his "yes, all four", 4 Dec F-03)
    const calm = this.reduceMotion || reduced();
    const goal = g ? 1 : 0, kStep = dt / (calm ? fadeMs(CHASE_MS, true) : CHASE_MS);
    // (the chase never blends over a move in flight: a move begun with the chase in the picture folded it into its start (absorbChase), and one
    //  asked for with the chase on lands on it (chaseLand). A chase asked for while a move flies that does not land on it waits for the landing)
    const waiting = (goal > this.chaseK && this.active && isDive(this.from, this.to)) || (this.active && this.chaseLand !== null);
    if (!waiting) this.chaseK = goal > this.chaseK ? Math.min(goal, this.chaseK + kStep) : Math.max(goal, this.chaseK - kStep);
    let busy = this.chaseK !== goal;
    if (g) {
      const k = 1 - Math.exp(-dt / (calm ? REDUCED_TAU_MS : CHASE_TAU_MS));
      const dy = g.yaw - c.yaw, dp = g.pitch - c.pitch, dd = Math.log(g.dist / c.dist), df = g.fov - c.fov;
      const dx = g.target[0] - c.target[0], dyy = g.target[1] - c.target[1], dz = g.target[2] - c.target[2];
      if (Math.abs(dy) + Math.abs(dp) + Math.abs(dd) + Math.abs(df) + Math.hypot(dx, dyy, dz) > 1e-4) {
        c.yaw += dy * k; c.pitch += dp * k; c.dist *= Math.exp(dd * k); c.fov += df * k; c.target[0] += dx * k; c.target[1] += dyy * k; c.target[2] += dz * k;
        busy = true;
      } else { c.yaw = g.yaw; c.pitch = g.pitch; c.dist = g.dist; c.fov = g.fov; c.target[0] = g.target[0]; c.target[1] = g.target[1]; c.target[2] = g.target[2]; }
    }
    if (this.chaseK <= 0 && !g) { this.chaseCur = null; this.chaseT = 0; }
    this.chaseMoving = busy;
    if (busy || this.chaseK > 0) this.dirty = true;
    return busy;
  }
  /** Follow a world point with the aim (null stops following). */
  follow(p: readonly [number, number, number] | null): void {
    this.followAt = p ? [p[0], p[1], p[2]] : null;
    if (p) this.dirty = true;
  }
  /** Whether the viewer may turn the figure without limit on both axes (Stage: the setting is on and the view is the body). */
  freeGate: (() => boolean) | null = null;
  /** The body's wider free turn (all the way round, 20° tilt); the lobule is `free` but keeps ±25° and ±12°. Absent: the narrow limits. */
  wideGate: (() => boolean) | null = null;
  get wide(): boolean { return this.free && !!this.wideGate && this.wideGate(); }
  get free(): boolean { return this.inspectOn || (!!this.freeGate && this.freeGate()); }

  // ── THE INSPECTOR'S TURN (`?inspect`, src/ui/debug/inspect): the figure turned round without limit, on top of the shot's own turn and tilt, never kept in the hand's or the shot's state. While it is on, the gestures' turn and tilt
  //    land HERE (setOrbit, setOrbitPitch, orbitAngle and pitchAngle answer for it), nothing springs home by itself (the gesture controller's `holdTurn`), and a view button or Reset eases to its angle on the clock. Off: nothing of this runs. ──
  private inspectOn_ = false;
  private inspectYaw = 0;
  private inspectPitch = 0;
  private inspectGoal: { yaw: number; pitch: number } | null = null;
  private inspectT = 0;
  get inspectOn(): boolean { return this.inspectOn_; }
  /** Turns the inspector's turn on or off. Off, it eases back to square on the clock (the angles are kept until then, so nothing jumps). */
  setInspect(on: boolean): void {
    if (this.inspectOn_ === on) return;
    this.inspectOn_ = on;
    if (!on) this.inspectGoal = { yaw: 0, pitch: 0 };
    this.inspectT = 0; this.dirty = true;
  }
  /** The inspector's turn and tilt now (radians). */
  get inspectAngles(): { yaw: number; pitch: number } { return { yaw: this.inspectYaw, pitch: this.inspectPitch }; }
  /** Eases the inspector's turn to (yaw, pitch) (radians; the tilt stops short of straight up and down, where the camera has no up). The turn takes the short way round. */
  inspectTo(yaw: number, pitch: number): void {
    const d = yaw - this.inspectYaw, wrapped = this.inspectYaw + Math.atan2(Math.sin(d), Math.cos(d));
    this.inspectGoal = { yaw: wrapped, pitch: Math.max(-INSPECT_PITCH, Math.min(INSPECT_PITCH, pitch)) };
    this.inspectT = 0; this.dirty = true;
  }
  /** One step of the inspector's ease toward its goal (a smoothed approach, never a snap); true while it still goes. */
  private stepInspect(now: number): boolean {
    const g = this.inspectGoal;
    if (!g) { this.inspectT = 0; return false; }
    // (Reduce Motion: the turn keeps its short form, a quicker approach that lands within REDUCED_MOVE_MS, never a one-frame jump: 4 Dec M-02)
    const dt = this.inspectT > 0 ? Math.min(clock.hitchCap(100), Math.max(0, now - this.inspectT)) : 16, k = 1 - Math.exp(-dt / (this.reduceMotion || reduced() ? REDUCED_TAU_MS : 120));
    this.inspectT = now;
    this.inspectYaw += (g.yaw - this.inspectYaw) * k; this.inspectPitch += (g.pitch - this.inspectPitch) * k;
    this.dirty = true;
    if (Math.abs(g.yaw - this.inspectYaw) < 1e-4 && Math.abs(g.pitch - this.inspectPitch) < 1e-4) { this.inspectYaw = g.yaw; this.inspectPitch = g.pitch; this.inspectGoal = null; this.inspectT = 0; return false; }
    return true;
  }
  /** Gentle tilt (tilt.ts): a few degrees added to the shot's yaw and pitch when the camera is written, never kept in the hand's or the orbit's state. Square (zero) until Stage gives it a gate. */
  readonly tilt = new Tilt();
  /** What Stage says about the tilt: whether Settings > Figure depth has it on, and whether something other than a camera move holds it (a gesture, a view other than the body). */
  tiltGate: { on(): boolean; locked(): boolean; /** Locks only the pointer's lean (a talk: the Mac's pointer never moves a slide; the device's turn does). */ pointerLocked?(): boolean } | null = null;
  /** True while the camera is written without the tilt (fitRect measures the shot's own framing). */
  private noTilt = false;
  /** The hand's zoom over the shot's own framing (1 as framed). */
  get handZoom(): number { return this.hand.k; }
  /** How much closer the camera is than the whole-figure framing in the room it is fitted to (1: the whole figure is framed, 2: twice as close), the hand's zoom included: what the organ veil's curves are in (organ-veil/config.ts). */
  get zoomOverWhole(): number { return this.zoomW; }
  private zoomW = 1;

  constructor(shot: ShotName | Shot = 'play', room?: Room, reduceMotion = false) {
    const s = typeof shot === 'string' ? SHOTS[shot] : shot;
    const r = room ?? { x: 0, y: 0, w: 1, h: 1 };
    this.cur = { shot: copyShot(s), room: copyRoom(r) };
    this.from = this.to = this.cur;
    this.reduceMotion = reduceMotion;
  }

  /** Canvas size in CSS pixels. */
  resize(width: number, height: number): void {
    if (width === this.width && height === this.height) return;
    // a room set before the first size was a fraction; keep it filling the canvas until the app sends a real one
    this.width = width; this.height = height; this.camera.aspect = width / height; this.dirty = true;
  }

  get isMoving(): boolean { return this.active || this.chaseMoving; }
  /** The ms the camera's move still has to run (0 when still): what waits for a landing reads this, never a typed copy of a glide or dive time. */
  get msLeft(): number { return this.active ? Math.max(0, this.dur - this.at) : 0; }
  /** The canvas's width in CSS px (what the strands' detail window sizes itself by, lobule/strand-detail.ts). */
  get viewWidth(): number { return this.width; }
  /** 2D's glide time (ease.js camMs): 480 ms up to half a screen of reach (the pan in screens wide and the zoom, a doubling counting half a screen), then in proportion, at most 900 ms; a dive (the distance changes by more than DIVE_RATIO) takes the one dive speed's time (diveMsTo). */
  reachMs(shot: ShotName | Shot): number { return this.moveMs('hand', shot); }
  /** A move's time by kind (slide-time.ts, the one timing table): a dive takes the one dive speed's time, any other move its kind's time for its reach. */
  moveMs(kind: MoveKind, shot: ShotName | Shot): number {
    const { d, dive } = this.reach(shot);
    return dive ? this.diveMsTo(shot) : moveMsOf(kind, d);
  }
  /** A deck slide's glide time (2D planSlide: slideMs clamped to 800 to 1400 ms, where `reachMs` is a hand's glide at 480 to 900): the move is longer, "a third of a screen in 480 ms read as a swoop". A dive takes
   *  the one dive speed's time (diveMsTo). */
  slideMs(shot: ShotName | Shot): number { return this.moveMs('guided', shot); }
  /** The zoom of a move to `shot` in the room: the camera's distance now to the distance the shot fits there, in doublings. */
  diveZoomTo(shot: ShotName | Shot, room?: Pick<Room, 'w' | 'h'>): number {
    const t = typeof shot === 'string' ? SHOTS[shot] : shot;
    const sc = room ?? (this.keepScale && this.scaleTo.w > 1 ? this.scaleTo : this.targetRoom.w > 1 ? this.targetRoom : { w: this.width, h: this.height });
    return Math.abs(Math.log2(Math.max(1e-12, effectiveDistance(t, sc, this.height, this.width)) / Math.max(1e-12, this.distHere())));
  }
  /** A dive to `shot`'s time: its zoom at the one dive speed (dive.ts DIVE_SPEED). Every dive's time comes from here or from `diveMs` with this zoom. */
  diveMsTo(shot: ShotName | Shot, room?: Pick<Room, 'w' | 'h'>): number { return diveMsOfZoom(this.diveZoomTo(shot, room)); }
  /** How far a move to `shot` goes on screen, in 2D's units (the pan in screens wide, the zoom with a doubling counting half a screen, combined), and whether it is a dive. */
  private reach(shot: ShotName | Shot): { d: number; dive: boolean } {
    const t = typeof shot === 'string' ? SHOTS[shot] : shot, a = this.cur.shot;
    return { d: frameReach(a, t), dive: Math.max(a.r, t.r) / Math.max(1e-9, Math.min(a.r, t.r)) > DIVE_RATIO };
  }
  /** The move's zoom ends: the camera's distance at its start and end as the room fits them, and the lens's pixels per unit (blendPose's even glide). */
  private measureZoom(live = false): ZoomEnds {
    return { da: live && this.distNow > 0 ? this.distNow : effectiveDistance(this.from.shot, this.scaleFrom, this.height, this.width), db: effectiveDistance(this.to.shot, this.scaleTo, this.height, this.width), px: this.height / (2 * Math.tan((FOV * Math.PI) / 360)) };
  }
  /** The hand view that frames the whole figure (`whole`: the body's play shot, the Circuit's whole map) in the room the camera is fitted to, seen from the shot it is going to; null when that shot already is it.
   *  What the hand's zoom limits and its zoomed-out resting place are measured on (2D measures them on the whole plate: scene/gesture/view.ts zoomLimits). */
  wholeView(whole: Shot): View | null {
    const sc = this.scaleTo.w > 1 ? this.scaleTo : this.targetRoom;
    return wholeViewOf(this.to.shot, whole, sc, this.height, this.width);
  }
  /** The lens's field of view now (degrees): the long lens at rest, wider in the middle of a plunge. */
  get fov(): number { return fovAt(this.bump); }
  /** Whether the camera has its first real shot and room; nothing is drawn before. */
  get placed(): boolean { return this.placedFirst; }
  get pose(): Readonly<Pose> { return this.cur; }
  /** The room the camera's distance is fitted to (the scale room), which is not always the room the picture is centred in: a room change alone keeps the zoom (setRoom). Anything that judges "where the camera is framed" (the dive's blur and fades) reads this, never targetRoom. */
  get fitRoom(): Readonly<Room> { return this.scaleTo.w > 1 ? { x: 0, y: 0, w: this.scaleTo.w, h: this.scaleTo.h } : this.targetRoom; }
  /** The room the camera is going to (or is in): what a layout decision reads, so it changes once as a card opens and not all along the glide. */
  get targetRoom(): Readonly<Room> { return this.to.room.w > 1 ? this.to.room : { x: 0, y: 0, w: this.width, h: this.height }; }

  /** Fly to a shot (and a room) in one straight move. Called again mid-flight, the new move starts from where the camera is now. */
  goTo(shot: ShotName | Shot, roomIn: Room, now: number, msIn?: number, keepHand = false, ease: ((k: number) => number) | null = null): void {
    let s = typeof shot === 'string' ? SHOTS[shot] : shot;
    // (a sideways phone's glass: the stations the shot keeps are cleared of it, room.ts glassRoom)
    const room = this.glassed(roomIn, s);
    if (!keepHand) this.followAt = null;   // a new shot ends a follow (the caller that wants one asks again after it)
    // The first shot with a real room is where the camera starts, not somewhere it flies to: until then it has no pose worth showing (the constructor's
    // title shot filling a canvas that has no size yet), so it is put there at once and nothing is drawn before. (Mohammad, 19 Nov: the figure started at the
    // top left and zoomed in.)
    if (!this.placedFirst && room.w > 1 && room.h > 1) {
      this.placedFirst = true;
      this.cur = { shot: copyShot(s), room: copyRoom(room) };
      this.from = this.to = this.cur;
      this.scaleFrom = { w: room.w, h: room.h }; this.scaleTo = { w: room.w, h: room.h }; this.scaleNow = { w: room.w, h: room.h };
      this.orbit = this.orbitFrom = 0; this.active = false; this.distNow = 0; this.handTween = false; this.dirty = true;
      return;
    }
    // THE SAME PICTURE IS NOT A MOVE (C-02, 3 Dec review): a shot that asks for the picture the camera is on, or already going to, in the same room, with the hand, the turn and the tilt home
    // (or going home), starts nothing. A held slide (overlay.ts HOLD, hp/deck.ts holdNearFrames) builds a new shot object with the same frame, and that flew a full 800 ms guided move to where
    // the camera stood: the labels waited, the tags hid and anything that reads msLeft waited for nothing. Its own fields (the points kept, the fill) are taken over.
    // (a move already flying there keeps its own time, unless the caller asks it to land sooner: then it is hurried, as before)
    const sameNow = !ease && !this.chaseGoal && !this.chaseCur && this.sameGoal(s, room, keepHand) && (!this.active || msIn === undefined || this.msLeft <= msIn);
    if (sameNow) { this.to.shot = copyShot(s); if (!this.active) this.cur = this.to; this.dirty = true; return; }
    // (no time asked: the one timing table's, by kind and by what the move really does: its frame, its room and the hand's zoom and pan coming home. It was SHOT_MS, 950 ms, whatever the reach: C-12)
    const ms = msIn ?? this.defaultMs(s, room);
    // (the chase in the picture is folded into where the camera stands; a chase still asked for is where this move lands)
    this.absorbChase();
    if (this.chaseGoal && this.chaseCur) { this.chaseLand = { shot: copyShot(s), room: copyRoom(room) }; s = this.chaseShot(this.chaseCur, s); } else this.chaseLand = null;
    // retargeted in flight: carry the speed on, 2D's carryRate: the view's speed (the aim in screens a second, the zoom with a doubling counting half a screen) projected on the way to the new framing,
    // in the new glide's own progress per glide, so nothing slows to a stop and starts again whatever the new target is
    let carry = 0;
    const newDur = reducedMs(ms, this.reduceMotion || reduced());
    // (the zoom is the camera's distance, where it is and where the new move lands: a refit to the same shot in a smaller room is a zoom with the same extents, and judged on the extents it had no
    //  zoom at all, so the carried pan speed set the zoom off at full speed from rest, a kick)
    const scTo = this.keepScale && this.scaleTo.w > 1 ? this.scaleTo : { w: room.w, h: room.h };
    const zoomLog = Math.log(Math.max(1e-12, effectiveDistance(s, scTo, this.height, this.width)) / Math.max(1e-12, this.distHere()));
    if (this.active && this.vel.on && now - this.vel.t < 80 && newDur > 0) {
      const a = this.cur.shot, w = Math.max(1e-6, a.half[0] + s.half[0]);
      const T0 = zoomLog / (2 * Math.LN2), T1 = (s.target[0] - a.target[0]) / w, T2 = (s.target[1] - a.target[1]) / w;
      const tt = T0 * T0 + T1 * T1 + T2 * T2;
      if (tt > 1e-12) carry = Math.min(CARRY_MAX, Math.max(0, ((this.vel.lh / (2 * Math.LN2)) * T0 + (this.vel.x / w) * T1 + (this.vel.y / w) * T2) / tt * newDur));
    }
    let hv: { x: number; y: number; lh: number } | null = null;
    // A DIVE, the one in flight or the new one, never takes the carried curve: its path is its own (blendDive: the aim tied to the zoom), and the Hermite over the aim and the zoom took it over.
    // Turned back mid-plunge (the Lobule tapped, then Anatomy before it landed), the speed in ran out first: the camera went on zooming in and slid off toward where it was heading for a third
    // of the way out, then swung back (Mohammad, 27 Nov: "does NOT take the same path out, but instead it like pans to the portal vein area"). It now turns where it stands and goes back along
    // its line; a carry that heads the same way is still the eased share's own slope (easeCarry), along the path.
    const diveNow = isDive(this.cur, { shot: s, room }) || (this.active && isDive(this.from, this.to));
    if (!diveNow && this.active && this.vel.on && now - this.vel.t < 80 && newDur > 0 && !(this.reduceMotion || reduced())) {
      const a = this.cur.shot, dx = s.target[0] - a.target[0], dy = s.target[1] - a.target[1], dl = zoomLog;
      let vx = this.vel.x * newDur, vy = this.vel.y * newDur, vl = this.vel.lh * newDur;
      const w = a.half[0] + s.half[0], mv = Math.hypot(vx / w, vy / w, vl / (2 * Math.LN2)), md = Math.hypot(dx / w, dy / w, dl / (2 * Math.LN2));
      if (mv > 1e-9 && md > 1e-9) {
        // only the part of the speed that already heads to the new framing is carried, along the straight way there: the path stays one straight shot. Carrying the whole
        // velocity (sideways or backwards parts too) bent the path out and back, the zigzag of a slide that retargets while the camera still moves (outline -> first slide).
        const along = ((vx / w) * (dx / w) + (vy / w) * (dy / w) + (vl / (2 * Math.LN2)) * (dl / (2 * Math.LN2))) / (md * md);
        if (along > 1e-6) {
          const f = Math.min(along, 2.5);   // (never carry so much that the curve overshoots its target)
          // (the zoom carries its OWN speed: on the pan's share it set off at the pan's pace, whatever it was doing, a kick when a card's refit turned it round)
          const lh = vl * dl > 0 ? Math.sign(dl) * Math.min(Math.abs(vl), 2.5 * Math.abs(dl)) : vl * Math.min(0.5, (2.5 * Math.abs(dl)) / Math.max(1e-9, Math.abs(vl)));
          hv = { x: dx * f, y: dy * f, lh };
        } else {
          // the new framing is behind or beside the way it was going: a straight line would stop dead (a jolt), so the old speed runs out over one short bulge (half the speed it had,
          // never more than the old cap) and the camera turns back once, smoothly: one bend, never a zig and a zag
          const f = Math.min(0.5, (2.5 * md) / mv);
          hv = { x: vx * f, y: vy * f, lh: vl * f };
        }
      }
    }
    // a move with a curve of its own (a slow push) is one straight, even glide from where the camera stands: no carried speed, no long arc, no stretch
    if (ease) { carry = 0; hv = null; }
    this.hv = hv;
    this.easeFn = ease;
    this.from = { shot: copyShot(this.cur.shot), room: copyRoom(this.cur.room) };
    this.to = { shot: copyShot(s), room: copyRoom(room) };
    // a dive between the lobule and the sinusoid from a standstill takes the gentler cubic ease: the quintic packs its middle (where the sinusoid crossfades over the lobule, share 0.42 to
    // 0.86) into a quarter of the move, which read as a cut; the cubic spends a third of it there (with DIVE_SINUSOID_MS, about 0.6 s). Judged on THIS move's two ends: it was read before
    // they were set, off the move before (most often the plunge in from the body, 1000 to 1), so the lobule's dive to the sinusoid almost never had it (27 Nov, tests/dive-speeds.test.ts)
    if (!ease && carry === 0 && !hv && isDive(this.from, this.to) && Math.max(this.from.shot.r, this.to.shot.r) / Math.max(1e-12, Math.min(this.from.shot.r, this.to.shot.r)) < PLUNGE_RATIO) this.easeFn = easeInside;
    this.scaleFrom = { ...this.scaleNow };
    if (!this.keepScale || !(this.scaleTo.w > 1)) this.scaleTo = { w: room.w, h: room.h };
    if (!(this.scaleFrom.w > 1)) this.scaleFrom = { ...this.scaleTo };
    this.carry = this.reduceMotion || reduced() ? 0 : carry;
    this.long = LONG_ARC && !ease && !isDive(this.from, this.to) && !(this.reduceMotion || reduced()) && this.longPath.fill(this.from.shot, this.to.shot, SHOTS.play.half[0] * 2).arc ? this.longPath : null;
    // a new shot takes the hand's zoom and pan back to the shot's own framing, in the same move
    this.handFrom = { ...this.hand };
    const diving = isDive(this.from, this.to), still = !(this.reduceMotion || reduced());
    // plan 30: a dive in from the body keeps the body view (hand, turn, tilt); the dive back out to that same shot lands on it
    if (diving && !keepHand && this.from.shot.r > this.to.shot.r && this.from.shot.r > BODY_R_MIN) this.kept = { shot: copyShot(this.from.shot), hand: { ...this.hand }, orbit: this.orbit, pitch: this.pitchOrbit };
    const back = diving && !keepHand && this.from.shot.r < this.to.shot.r && this.kept && sameShot(this.kept.shot, this.to.shot) ? this.kept : null;
    this.handEnd = back ? { ...back.hand } : { k: 1, x: 0, y: 0 };
    const endHome = this.handEnd.k === 1 && this.handEnd.x === 0 && this.handEnd.y === 0;
    this.handTween = keepHand ? this.handTween : this.hand.k !== 1 || this.hand.x !== 0 || this.hand.y !== 0 || !endHome;
    // the lens: a plunge into the figure (the body to the lobule or the sinusoid, or back) widens it and narrows it again (dive.ts); Reduce Motion keeps the long lens throughout
    this.bumpFrom = this.bump;
    this.bumpTo = this.chaseLand && this.chaseCur ? CameraRig.lensShare(this.chaseCur.fov) : 0;
    this.plunge = LENS_SWELL && !(this.reduceMotion || reduced()) && Math.max(this.from.shot.r, this.to.shot.r) / Math.max(1e-9, Math.min(this.from.shot.r, this.to.shot.r)) > PLUNGE_RATIO;
    this.zoomEnds = this.measureZoom(this.active);   // (a move retargeted in flight starts from the distance the camera is really at: distNow)
    this.zoomLate = null;
    // (carrying speed: the first frame is one frame in, so the retarget frame is not a stand-still)
    this.at = carry > 0 || hv || (this.active && this.vel.on) ? 16 : 0;
    this.lastT = -1; this.eNow = 0; this.roomP = 0; this.lateRoom = null; this.lateScale = null;
    // (behind the loading cover nobody sees a glide: the start's own moves (the Shell's first view and its rooms, 480 and 950 ms) land at once, so the figure is at rest and its labels in on the
    //  first frames. Flying them kept the body 'leaving' a view and every label hidden until the camera landed: 750 ms between the first draw and the lift on Mac Safari, 26 Nov)
    this.dur = coveredLook() ? 0 : reducedMs(ms * (this.long ? this.long.stretch : 1), this.reduceMotion || reduced());   // Reduce Motion: the glide keeps a short form, never a jump (a11y/motion.ts)
    this.orbitTo = keepHand ? (this.active ? this.orbitTo : this.orbit) : 0;
    this.orbitFrom = this.orbit;
    this.pitchTo = keepHand ? (this.active ? this.pitchTo : this.pitchOrbit) : 0;
    this.pitchFrom = this.pitchOrbit;
    if (back) { this.orbitTo = back.orbit; this.pitchTo = back.pitch; }
    this.diveHand = this.handTween && diving && still ? this.startDiveHand() : null;
    this.active = true;
    this.dirty = true;
  }

  /** Whether `s` in `room` is where the camera already is, or already goes, with nothing of the hand's to bring home (keepHand: the hand is the caller's to keep). */
  private sameGoal(s: Shot, room: Room, keepHand: boolean): boolean {
    if (this.turning || !this.placedFirst || !samePic(this.to.shot, s) || !sameRoom(this.to.room, room)) return false;
    if (!this.keepScale && this.scaleTo.w > 1 && (Math.abs(this.scaleTo.w - room.w) >= 0.5 || Math.abs(this.scaleTo.h - room.h) >= 0.5)) return false;
    // (a guided step onto the same shot (roomKind guided) brings the hand and the turn home, so it is the same picture only when they are home already)
    if (keepHand && this.roomKind !== 'guided') return true;
    const home = (v: View) => v.k === 1 && v.x === 0 && v.y === 0;
    return this.active ? home(this.handEnd) && this.orbitTo === 0 && this.pitchTo === 0 : home(this.hand) && this.orbit === 0 && this.pitchOrbit === 0;
  }
  /** A move's time when the caller asks none (a refit, a room change at rest, the turn levelled): the one timing table's, by `roomKind`, for the reach of what the move really does (C-12):
   *  the frame's own change, the room's centre shift and the zoom the new room needs, and the hand's zoom and pan coming home. A dive takes the one dive speed's time. */
  private defaultMs(s: Shot, room: Room): number {
    const a = this.cur.shot;
    if (Math.max(a.r, s.r) / Math.max(1e-9, Math.min(a.r, s.r)) > DIVE_RATIO) return this.diveMsTo(s, room);
    const r0 = this.cur.room.w > 1 ? this.cur.room : room, sc = this.keepScale && this.scaleTo.w > 1 ? this.scaleTo : room;
    const pan = Math.hypot(room.x + room.w / 2 - (r0.x + r0.w / 2), room.y + room.h / 2 - (r0.y + r0.h / 2)) / Math.max(1, Math.max(r0.w, room.w));
    const zoom = Math.abs(Math.log(Math.max(1e-12, effectiveDistance(s, sc, this.height, this.width)) / Math.max(1e-12, this.distHere()))) / (2 * Math.LN2);
    const hand = Math.hypot(Math.abs(Math.log(Math.max(1e-6, this.hand.k))) / (2 * Math.LN2), Math.hypot(this.hand.x, this.hand.y) / Math.max(1, room.w));
    return moveMsOf(this.roomKind, Math.max(frameReach(a, s), Math.hypot(pan, zoom), hand));
  }

  /** The cards changed room (a card opened, the phone turned): move the room alone, same curve; the hand's zoom and the viewer's turn stay (cards opening keep both). `homeTurn`: a guided step brings the turn home with the move. */
  /** The room the camera frames `shot` in: the room the cards leave, cleared of a sideways phone's glass for the stations the shot keeps (room.ts glassRoom; Mohammad, 4 Dec, mock D). */
  // (on the printed notes only, a shot that is not a whole-figure frame also keeps air round it: camera/notes-frame.ts)
  glassed(room: Room, shot: Shot = this.to.shot): Room { return airRoom(glassRoom(shot, room, this.height, this.width), shot); }
  setRoom(roomIn: Room, now: number, ms?: number, homeTurn = false, refit = false, ease: ((k: number) => number) | null = null): void {
    const room = this.glassed(roomIn);
    // a card opening in the middle of a dive keeps the dive's own time: it lands when it was going to, in the new room (not a fresh 950 ms from a standstill)
    // a move in flight whose room alone changes (a card opening or closing): the same move, the same clock and the same curve, with only its destination room swapped, so the picture never stops or restarts
    const scaleWas = { ...this.scaleNow };
    if (refit) {
      this.scaleTo = { w: room.w, h: room.h };
      // (in flight, only the landing distance changes, and it changes over the rest of the move: re-measuring both ends at once moved the start (a retarget's live distance) and the
      //  end in one frame, a step in the zoom. At rest the next move measures its own ends)
      const z = this.zoomNow(this.eNow), db = effectiveDistance(this.to.shot, this.scaleTo, this.height, this.width);
      if (this.active && z && z.da > 0 && z.db > 0) { this.zoomLate = { from: z.db, e0: this.eNow, ...(this.distNow > 0 ? { d0: this.distNow } : {}) }; this.zoomEnds = { ...z, db }; }
      else { this.zoomLate = null; this.zoomEnds = this.measureZoom(); }
    }
    // (a DIVE in flight keeps its own clock and curve whatever a caller says (a dock glide's 300 ms and its curve): a new move to the same
    //  shot from the middle of a dive started the plain blend of a move that is no longer a dive once the distance had closed to under
    //  DIVE_RATIO, and ended the dive in the glide's time, a rush at its end. The room only goes into the move that flies)
    // (a refit of a plain move in flight changes where it lands, the zoom too: that is a new target, so it is a retarget from where the camera is (goTo below, its speed carried along the
    //  straight way to the new landing). Swapping the room alone kept the old curve toward a landing it no longer had: the eye bent away from the new one and then hurried back)
    if (this.active && (ms == null || isDive(this.from, this.to)) && !homeTurn && this.dur > 0 && (!refit || isDive(this.from, this.to))) {
      // (the room's own share, not the clock's: in a dive the room follows the aim (q). Rebuilding it with the clock's share made the picture jump each time a card arrived mid-dive,
      //  a zoom-out and a shift right per card: the Lobule -> Sinusoid staircase)
      const e = this.roomP;
      if (e >= 0.98 && this.eNow < 0.98) {
        // (in a dive diving in, the room's share runs ahead of the clock: it can be home while the move still has a while to go. Rebuilding from a share that near 1 would throw
        //  the room far off; instead the rest of the room's way runs on the move's own clock from where it is, so it lands with the move, and nothing jumps)
        this.lateRoom = { from: copyRoom(this.cur.room), e0: this.eNow };
        if (refit && isDive(this.from, this.to)) this.lateScale = { from: scaleWas, p0: e, e0: this.eNow, clock: true };
        this.to.room = copyRoom(room); this.dirty = true;
        return;
      }
      if (e < 0.98) {
        const c = this.cur.room, r = room;
        this.from.room = { x: (c.x - e * r.x) / (1 - e), y: (c.y - e * r.y) / (1 - e), w: (c.w - e * r.w) / (1 - e), h: (c.h - e * r.h) / (1 - e) };
        this.to.room = copyRoom(room); this.dirty = true;
        if (refit && isDive(this.from, this.to)) this.lateScale = { from: scaleWas, p0: e, e0: this.eNow, clock: false };
        return;
      }
    }
    const left = this.active ? Math.max(1, this.dur - this.at) : undefined;
    // (a room change alone keeps the zoom: the camera only pans into the new room. A guided step (homeTurn: a slide on the same shot) is an explicit fit and may refit)
    this.keepScale = !homeTurn && !refit;
    // (a guided step onto the same shot is timed as a guided move; a card or a turn of the phone as the hand's: rig.defaultMs)
    this.roomKind = homeTurn ? 'guided' : 'hand';
    // (from rest a room change takes the card's own arrival time, ROOM_MS, so the figure and the card that opened land together: never the 950 ms shot default, review A8-14)
    this.goTo(this.to.shot, room, now, ms ?? (left != null ? Math.max(left, 200) : ROOM_MS), true, ease);
    this.keepScale = false; this.roomKind = 'hand';
    // a guided step (a slide, a catheter step) that asks for the shot the camera is already on still brings the turn home: the viewer's angle is theirs only between guided poses.
    // The hand's zoom and pan come home with it in the same move (camera audit F3: a talk's look closer ends on Next or Back, whether or not the next slide changes the shot)
    if (homeTurn) {
      this.orbitTo = 0;
      this.handFrom = { ...this.hand }; this.handEnd = { k: 1, x: 0, y: 0 }; this.diveHand = null;
      this.handTween = this.hand.k !== 1 || this.hand.x !== 0 || this.hand.y !== 0;
    }
  }

  /** Orbit by drag: ±25° clamped, or all the way round in free exploration. Returns true when it changed (a frame is needed). */
  setOrbit(rad: number): boolean {
    if (this.inspectOn_) { if (rad === this.inspectYaw && !this.inspectGoal) return false; this.inspectYaw = rad; this.inspectGoal = null; this.dirty = true; return true; }   // (the inspector's turn has no limit)
    // free exploration of the body (not the lobule, not in a talk): a full turn all the way round the vertical axis, no stop (owner, 25 Nov: "allow me to tilt more, 360 in horizontal axis"); the angle is kept in (-180°, 180°] so Fit's spring takes the short way home. Elsewhere ±25° with the soft stop.
    const o = this.wide ? wrapTurn(rad) : softLimit(rad, ORBIT_LIMIT);
    if (o === this.orbit) return false;
    this.orbit = o; this.orbitFrom = o; this.orbitTo = o; this.dirty = true;
    return true;
  }
  get orbitAngle(): number { return this.inspectOn_ ? this.inspectYaw : this.orbit; }
  /** Tilt up or down by `rad` (only while the free turn is on; otherwise it stays square). Returns true when it changed. */
  setOrbitPitch(rad: number): boolean {
    if (this.inspectOn_) { const p = Math.max(-INSPECT_PITCH, Math.min(INSPECT_PITCH, rad)); if (p === this.inspectPitch && !this.inspectGoal) return false; this.inspectPitch = p; this.inspectGoal = null; this.dirty = true; return true; }
    const o = this.free ? softLimit(rad, this.wide ? BODY_TILT_LIMIT : TILT_LIMIT) : 0;
    if (o === this.pitchOrbit) return false;
    this.pitchOrbit = o; this.pitchFrom = o; this.pitchTo = o; this.dirty = true;
    return true;
  }
  get pitchAngle(): number { return this.inspectOn_ ? this.inspectPitch : this.pitchOrbit; }
  /** The free turn was switched off: ease the turn and the tilt home (the pose and the hand stay). */
  levelOut(now: number): void {
    if (this.orbit === 0 && this.pitchOrbit === 0) return;
    // (the hand's time from the one timing table for the turn's reach, a quarter turn counting as a screen: it was a typed 500 ms, C-12)
    // (the same frame and room, but the turn moves: never taken for the same picture)
    this.turning = true;
    this.goTo(this.to.shot, this.to.room, now, moveMsOf('hand', Math.hypot(this.orbit, this.pitchOrbit) / (Math.PI / 2)), true);
    this.turning = false;
    this.orbitTo = 0; this.pitchTo = 0;
  }

  get handView(): Readonly<View> { return this.hand; }
  /** The hand puts the figure where its fingers are. */
  setHand(v: View): void { this.hand.k = v.k; this.hand.x = v.x; this.hand.y = v.y; this.dirty = true; }
  /** The hand takes the camera: a shot's return of the hand to its fit stops where it is. */
  holdHand(): void { this.handTween = false; }
  // ── THE BOOT REVEAL (splash plan A2, 22 Nov): the figure settles in from a camera a little closer than rest, by the rig's own glide, so every frame is drawn crisp at full resolution (the CSS scale of the canvas it
  //    replaces stretched a finished bitmap) and the labels follow by projection. `primeSettle` puts the closer view in under the splash; `settle` (the lift) glides it home on the hand's own return. ──
  private settleK = 0;
  /** Under the splash: the camera `k` times closer than rest (a hand zoom), unseen behind the cover. Not with Reduce Motion, and not over a move or a hand already in play. */
  primeSettle(k: number): boolean {
    if (this.reduceMotion || reduced() || !this.placedFirst || this.active || this.handTween || this.hand.k !== 1 || this.hand.x !== 0 || this.hand.y !== 0) return false;
    this.hand.k = k; this.settleK = k; this.dirty = true;
    return true;
  }
  /** The lift: the primed zoom glides home over `ms`. Does nothing when nothing was primed or the camera was moved since (a start that never primed, a resize that refitted under the cover): no jump to the closer view. */
  settle(now: number, ms: number, ease: (k: number) => number): boolean {
    const k = this.settleK; this.settleK = 0;
    if (!k || this.active || this.hand.k !== k || this.hand.x !== 0 || this.hand.y !== 0) return false;
    this.handTween = true;
    this.goTo(this.to.shot, this.to.room, now, ms, true, ease);
    return true;
  }
  /** The middle of the free room, in canvas px: what the figure is zoomed about. */
  roomCentre(): { x: number; y: number } {
    const r = this.cur.room.w > 1 ? this.cur.room : { x: 0, y: 0, w: this.width, h: this.height };
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }
  get stageSize(): { w: number; h: number } { return { w: this.width, h: this.height }; }

  /** What the figure's edge is kept to: the body's plate, or the Circuit's map (the view calls this when it changes). */
  setBounds(b: { x0: number; x1: number; y0: number; y1: number; z: number }): void { this.bounds = { ...b }; }

  /** What the hand keeps on screen: the corners (scene units) of the view's subject, or null for the body plate (or the Circuit's map). The lobule and the sinusoid stand inside the liver, a
   *  hundred times smaller than the plate, so limits measured on the plate would drag them off (Mohammad, 19 Nov: the lobule "flings out of place" when panned or zoomed). */
  setSubject(corners: readonly Vec3[] | null): void { this.subject = corners; }

  /** The subject's rectangle on screen in the shot's own framing (hand at the fit): the bounds the hand may pan the figure within. */
  fitRect(): Rect {
    const keep = { ...this.hand };
    this.hand.k = 1; this.hand.x = 0; this.hand.y = 0;
    this.noTilt = true;   // what the fit measures never includes the tilt
    this.apply();
    this.noTilt = false;
    const b = this.bounds;
    const corners: readonly Vec3[] = this.subject ?? ([[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]] as const).map(([x, y]) => [x, y, b.z] as Vec3);
    const rect: Rect = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const [x, y, z] of corners) {
      const p = this.project(CORNER.set(x, y, z));
      rect.x0 = Math.min(rect.x0, p.x); rect.x1 = Math.max(rect.x1, p.x); rect.y0 = Math.min(rect.y0, p.y); rect.y1 = Math.max(rect.y1, p.y);
    }
    this.hand.k = keep.k; this.hand.x = keep.x; this.hand.y = keep.y;
    this.apply();
    return rect;
  }

  /** Where a world point stands on the canvas (px) with the hand view `h` and the camera as it is now; the hand and the camera are left as they were. */
  private placeWith(p: Vector3, h: View): { x: number; y: number } {
    const keep = { ...this.hand };
    this.hand.k = h.k; this.hand.x = h.x; this.hand.y = h.y;
    this.apply();
    const at = this.project(p);
    this.hand.k = keep.k; this.hand.x = keep.x; this.hand.y = keep.y;
    this.apply();
    return at;
  }
  /** A dive begins with the viewer zoomed or panned elsewhere (22 Nov: "many lobules sweep across the screen"). The hand's way home ran on the clock (lerpView) while the dive's own aim and distance ran on the
   *  distance's share: the two never agreed, so the place dived to (which may start off screen) swung across the picture and the neighbours with it. Here the hand's offset is taken from the place dived to
   *  (the closer end's aim, or the one the dive is already going to) and let go with the dive's own share: the place goes where the camera alone would put it, plus the offset it had, run out linearly. */
  private startDiveHand(): { p: Vector3; sx: number; sy: number; lx: number; ly: number; k0: number; k1: number } | null {
    if (!(this.width > 1) || !(this.height > 1)) return null;
    const near = this.to.shot.r <= this.from.shot.r;
    const t = near ? this.to.shot.target : (this.diveHand?.p ? ([this.diveHand.p.x, this.diveHand.p.y, this.diveHand.p.z] as const) : this.from.shot.target);
    const p = new Vector3(t[0], t[1], t[2]);
    const s0 = this.placeWith(p, this.hand), l = this.placeAtEnd(p, this.handEnd);
    if (![s0.x, s0.y, l.x, l.y].every(Number.isFinite)) return null;
    return { p, sx: s0.x, sy: s0.y, lx: l.x, ly: l.y, k0: this.hand.k, k1: this.handEnd.k };
  }
  /** Where a world point lands with the hand `h` when this move has ended (the end pose, room, turn and lens), then the rig is put back as it was. */
  private placeAtEnd(p: Vector3, h: View): { x: number; y: number } {
    const keep = { cur: this.cur, sn: this.scaleNow, bump: this.bump, dn: this.distNow, o: this.orbit, po: this.pitchOrbit };
    this.cur = { shot: copyShot(this.to.shot), room: copyRoom(this.to.room) }; this.scaleNow = { ...this.scaleTo }; this.bump = 0; this.distNow = 0; this.orbit = this.orbitTo; this.pitchOrbit = this.pitchTo;
    const at = this.placeWith(p, h);
    this.cur = keep.cur; this.scaleNow = keep.sn; this.bump = keep.bump; this.distNow = keep.dn; this.orbit = keep.o; this.pitchOrbit = keep.po;
    this.apply();
    return at;
  }
  /** One frame of that hand: the zoom runs on the dive's share m (geometric, as the lens does) from where it was to where it ends, and the pan is solved so the place dived to stands at S(t) = lerp(where it stood, where the
   *  landing frames it, the move's own eased share): one path, monotone, so nothing he looks at lurches sideways (plan 30: the old offset ran out linearly in the camera's distance, 93 % of it in the first part of a 200:1 dive). */
  private stepDiveHand(m: number): void {
    const d = this.diveHand!, h = this.hand;
    h.k = 1; h.x = 0; h.y = 0;
    this.apply();
    const n = this.project(d.p), k = d.k0 * Math.pow(d.k1 / d.k0, m), cx = this.width / 2, cy = this.height / 2, e = Math.min(1, Math.max(0, this.eNow));
    h.k = k;
    // (the screen's place of a point is the centre + k · (its place with the hand home less the centre) + (k - 1) · the room's offset + the pan. Three scales the window's offset by the zoom, so the pan is not
    //  zoomed but the room's centring is: with the room not centred on the canvas (cards on a side or the top) the old centre + k · (...) + pan missed (k - 1) · offset, 5 x 70 px = 350 px at zoom 6 on an iPad: the
    //  place dived to jumped on the first frame and flew off its way, 23 Nov "zooming into the wrong place when zoomed into a different area")
    const off = viewOffset(this.cur.room.w > 1 ? this.cur.room : { x: 0, y: 0, w: this.width, h: this.height }, this.width, this.height);
    h.x = d.sx + (d.lx - d.sx) * e - cx - k * (n.x - cx) - (k - 1) * off.x;
    h.y = d.sy + (d.ly - d.sy) * e - cy - k * (n.y - cy) - (k - 1) * off.y;
  }

  /** The aim and the width of a retargeted move on a cubic Hermite from where it was, starting at the speed it had and ending at rest. */
  private hermiteAim(k: number, z: ZoomEnds): number {
    const hv = this.hv!, a = this.from.shot, b = this.to.shot, c = this.cur.shot, k2 = k * k, k3 = k2 * k;
    const h01 = 3 * k2 - 2 * k3, h10 = k3 - 2 * k2 + k;
    c.target[0] = a.target[0] + (b.target[0] - a.target[0]) * h01 + hv.x * h10;
    c.target[1] = a.target[1] + (b.target[1] - a.target[1]) * h01 + hv.y * h10;
    // (the zoom on the same curve, in the log of the camera's distance between the move's two ends; the extents and r follow its share)
    const la = Math.log(z.da), lb = Math.log(z.db), lc = la + (lb - la) * h01 + hv.lh * h10;
    const q = Math.abs(lb - la) > 1e-6 ? Math.min(1, Math.max(0, (lc - la) / (lb - la))) : this.eNow;
    c.half[0] = geo(a.half[0], b.half[0], q); c.half[1] = geo(a.half[1], b.half[1], q);
    c.r = geo(a.r, b.r, q);
    this.hermD = Math.exp(lc);
    return q;
  }
  private sampleVel(now: number, step: number): void {
    const c = this.cur.shot, L = this.velLast, lh = Math.log(Math.max(1e-12, this.distHere()));
    // (the speed is what the picture moved per ms of the move's own clock: a stalled frame moved it by STEP_MAX, not by the wall time it took)
    if (L.ok && now > L.t && now - L.t < 100 && step > 0) { const dt = step; this.vel.x = (c.target[0] - L.x) / dt; this.vel.y = (c.target[1] - L.y) / dt; this.vel.lh = (lh - L.lh) / dt; this.vel.t = now; this.vel.on = true; }
    L.t = now; L.x = c.target[0]; L.y = c.target[1]; L.lh = lh; L.ok = true;
  }
  /** Steps the tween and writes the camera. Returns true while the camera is still moving (the clock needs another frame). */
  update(now: number): boolean {
    const moving = this.advance(now);
    const on = this.isMoving;
    if (on !== this.wasMoving) { this.wasMoving = on; for (const f of [...this.moveListeners]) f(on); }
    return moving;
  }
  private wasMoving = false;
  private moveListeners = new Set<(on: boolean) => void>();
  /** Tells `fn` the frame the camera starts a flight (true) and the frame it lands (false): the camera's own start and end, not a poll of it. Returns the stopper. */
  onMoving(fn: (on: boolean) => void): () => void { this.moveListeners.add(fn); return () => { this.moveListeners.delete(fn); }; }
  private advance(now: number): boolean {
    let moving = false;
    if (this.active) {
      // the move's own clock: this frame adds what it took, at most STEP_MAX (2D createSlideClock). A move with a curve of its own (a time-lapse's push, which has to end with the days) keeps the wall clock.
      const dt = this.lastT >= 0 ? Math.max(0, now - this.lastT) : 0;
      this.lastT = now;
      this.step = this.easeFn ? dt : stepOf(dt);
      this.at += this.step;
      const k = this.dur <= 0 ? 1 : Math.min(1, this.at / this.dur);
      const e = this.easeFn ? this.easeFn(k) : easeCarry(k, this.carry);
      this.eNow = e;
      const z = this.zoomNow(e);
      this.cur = blendPose(this.from, this.to, e, 0, z ?? undefined);
      // the share of the way the room has gone (blendPose: the zoom's share, in a dive the aim's share q): what setRoom must rebuild a retargeted room from, or the picture jumps
      this.roomP = isDive(this.from, this.to) ? roomShareOf(this.from, this.to, this.cur) : zoomShare(z?.da ?? this.from.shot.r, z?.db ?? this.to.shot.r, e);
      this.scaleNow = { w: lerp(this.scaleFrom.w, this.scaleTo.w, this.roomP), h: lerp(this.scaleFrom.h, this.scaleTo.h, this.roomP) };
      if (this.lateScale) {
        const L = this.lateScale, u = L.clock ? easeCamera(Math.min(1, Math.max(0, (e - L.e0) / Math.max(1e-6, 1 - L.e0)))) : Math.min(1, Math.max(0, (this.roomP - L.p0) / Math.max(1e-6, 1 - L.p0)));
        this.scaleNow = { w: lerp(L.from.w, this.scaleTo.w, u), h: lerp(L.from.h, this.scaleTo.h, u) };
      }
      if (this.lateRoom) {   // a card that came after the room had all but arrived (see setRoom): the room goes the rest of the way on the clock, from where it was
        const L = this.lateRoom, u = easeCamera(Math.min(1, Math.max(0, (e - L.e0) / Math.max(1e-6, 1 - L.e0)))), c = this.cur.room = copyRoom(this.cur.room), b = this.to.room;
        c.x = lerp(L.from.x, b.x, u); c.y = lerp(L.from.y, b.y, u); c.w = lerp(L.from.w, b.w, u); c.h = lerp(L.from.h, b.h, u);
      }
      // ONE zoom for every move, a dive too: the camera's distance glides geometrically from where it stood to where it lands (the two ends as their rooms fit them). A dive read the distance
      // off the blended pose instead (the farther of its r, its extents and its kept points), and a body slide's kept points, judged from an aim already on its way to the lobule, pulled the
      // camera back out for the first half; at the half the kept points switched to the lobule's (none) and the distance fell 30x in one frame. Circulation 4 to 5, 25 Nov: "zooms out
      // into the liver, glitches, THEN zooms into the lobule" (tests/camera-every-slide.test.ts).
      this.distNow = 0;
      if (z && z.da > 0 && z.db > 0 && e < 1) {
        if (this.hv) { this.hermiteAim(k, z); this.distNow = this.hermD; } else this.distNow = geo(z.da, z.db, e);
        // (a late refit: from the distance the camera stood at, the rest of the zoom is ONE geometric line to the new landing over the rest of the move's share, so it goes one way and
        //  turns at most once, where the card settled. Scaling only the landing (zoomNow's eased ramp) on top of the move's own remaining zoom rose past the new landing and came back,
        //  or bulged out and back in, two turns in a dozen frames (a card settling as a dive lands: Circulation 4 to 5, camera audit 3 Dec). The share is linear, so the zoom's speed
        //  changes by only the landing's own share at the card, never a step)
        const L = this.zoomLate, zb = this.zoomEnds?.db;
        if (L?.d0 && zb && !this.hv) this.distNow = geo(L.d0, zb, Math.min(1, Math.max(0, (e - L.e0) / Math.max(1e-6, 1 - L.e0))));
      }
      this.sampleVel(now, this.step);
      if (this.long && e < 1) this.long.at(e, this.cur.shot);
      // (the lens goes from where it stood to where the move lands, on the move's own share: the rest lens, or the chase's when the move lands on it)
      this.bump = this.plunge ? fovBump(k, this.bumpFrom, this.plunge) : lerp(this.bumpFrom, this.bumpTo, e);
      // the orbit eases back to centre with the shot (a new shot always starts square on), but a change of room alone (a card opening) leaves the turn the viewer chose
      this.orbit = lerp(this.orbitFrom, this.orbitTo, e);
      this.pitchOrbit = lerp(this.pitchFrom, this.pitchTo, e);
      if (this.handTween) {
        if (this.diveHand) this.stepDiveHand(this.roomP); else lerpView(this.handFrom, this.handEnd, e, this.hand);
        if (k >= 1) { this.handTween = false; this.diveHand = null; this.hand.k = this.handEnd.k; this.hand.x = this.handEnd.x; this.hand.y = this.handEnd.y; }
      }
      if (this.chaseLand && this.chaseCur && k < 1) {
        // (the chase's pose moves with the catheter: the move's end goes with it, as a followed point's does)
        const c = this.chaseShot(this.chaseCur, this.chaseLand.shot), t = this.to.shot;
        t.target[0] = c.target[0]; t.target[1] = c.target[1]; t.target[2] = c.target[2]; t.yaw = c.yaw; t.pitch = c.pitch;
      }
      if (k >= 1 && this.chaseLand) {
        // landed on the chase: the chase takes the picture whole (the same pose and lens), and the slide's own shot stands under it for when the chase leaves
        const L = this.chaseLand;
        this.chaseLand = null;
        if (this.chaseGoal && this.chaseCur) {
          const c = this.chaseCur, d = this.cur.shot;
          c.yaw = d.yaw; c.pitch = d.pitch; c.target[0] = d.target[0]; c.target[1] = d.target[1]; c.target[2] = d.target[2]; c.fov = fovAt(this.bump); c.dist = dollyDistance(this.distHere(), c.fov);
          this.chaseK = 1;
          this.cur = { shot: copyShot(L.shot), room: copyRoom(this.cur.room) }; this.from = this.to = this.cur; this.bump = 0; this.distNow = 0;
        }
      }
      if (k >= 1) this.active = false; else moving = true;
      this.dirty = true;
    }
    if (this.followAt) {
      const f = this.followAt;
      if (this.active) { this.to.shot.target[0] = f[0]; this.to.shot.target[1] = f[1]; this.to.shot.target[2] = f[2]; moving = true; }
      else {
        // (Reduce Motion: the camera's short form, a quicker approach, never a jump to the point each frame: 4 Dec M-02)
        const dt = this.followT > 0 ? Math.min(clock.hitchCap(100), Math.max(0, now - this.followT)) : 16, t = this.cur.shot.target;
        const k = 1 - Math.exp(-dt / (this.reduceMotion || reduced() ? REDUCED_TAU_MS : FOLLOW_TAU_MS));
        const dx = f[0] - t[0], dy = f[1] - t[1], dz = f[2] - t[2];
        if (Math.hypot(dx, dy, dz) > 1e-5) { t[0] += dx * k; t[1] += dy * k; t[2] += dz * k; this.dirty = true; moving = true; }
      }
      this.followT = now;
    } else this.followT = 0;
    if (this.stepChase(now)) moving = true;
    if (this.stepTilt(now)) moving = true;
    if (this.stepInspect(now)) moving = true;
    if (this.dirty) { this.apply(); this.dirty = false; }
    return moving;
  }

  /** One step of the gentle tilt: locked (easing to square) while the gate says so, the pointer's lean is locked (a talk) or the catheter's chase camera is in the picture (no tilt while measuring); a slide's own camera move does NOT lock it
   *  (parallax rides the glide, 28 Nov). Reduce Motion keeps it at zero with no easing; the switch off eases what is left home (C-16). Returns true while it still eases. */
  private stepTilt(now: number): boolean {
    const t = this.tilt, g = this.tiltGate, yaw = t.yaw, pitch = t.pitch;
    const moving = g ? t.step(now, g.on(), this.reduceMotion || reduced(), g.locked() || this.chaseCur !== null || (t.source === 'pointer' && !!g.pointerLocked?.())) : t.step(now, false, true, true);
    if (t.yaw !== yaw || t.pitch !== pitch) this.dirty = true;
    return moving;
  }

  private apply(): void {
    const { shot, room } = this.cur;
    const w = this.width, h = this.height;
    let fov = fovAt(this.bump);
    // (the dolly zoom: as the lens widens the camera comes in by the same ratio, so what the dive aims at keeps its size and the world opens round it)
    const sc = this.scaleNow.w > 1 ? { x: 0, y: 0, w: this.scaleNow.w, h: this.scaleNow.h } : room.w > 1 ? room : { x: 0, y: 0, w, h };
    let r = dollyDistance(this.distNow > 0 ? this.distNow : effectiveDistance(shot, sc, h, w), fov);
    // the chase camera (chase.ts): the pose of the shot the camera is on, mixed toward the catheter's chase by its eased share
    const cc = this.chaseCur, ck = cc ? easeCamera(this.chaseK) : 0;
    let shotYaw = shot.yaw, shotPitch = shot.pitch, aim = shot.target;
    if (cc && ck > 0) {
      shotYaw = lerp(shotYaw, cc.yaw, ck); shotPitch = lerp(shotPitch, cc.pitch, ck); fov = lerp(fov, cc.fov, ck); r = geo(r, cc.dist, ck);
      aim = [lerp(aim[0], cc.target[0], ck), lerp(aim[1], cc.target[1], ck), lerp(aim[2], cc.target[2], ck)];
    }
    this.zoomW = (effectiveDistance(VEIL_WHOLE, sc, h, w) / Math.max(r, 1e-9)) * this.hand.k;
    this.camera.fov = fov;
    // the tilt is added here, at render time, on top of the shot and the viewer's turn; `project` and every pick use this same camera, so tags and taps agree with what is drawn
    // (the viewer's turn and tilt are about the SCREEN's axes: a rolled camera (the sinusoid on a portrait screen) carries them round with the roll, so a drag to the right still swings the picture to the right)
    const roll = shot.roll ?? 0, oy = this.orbit + (this.noTilt ? 0 : this.tilt.yaw + this.inspectYaw), op = this.pitchOrbit + (this.noTilt ? 0 : this.tilt.pitch + this.inspectPitch);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const yaw = shotYaw + (roll === 0 ? oy : cr * oy - sr * op), pitch = shotPitch + (roll === 0 ? op : sr * oy + cr * op);
    const cp = Math.cos(pitch);
    const [tx, ty, tz] = aim;
    this.pos.set(tx + Math.sin(yaw) * cp * r, ty + Math.sin(pitch) * r, tz + Math.cos(yaw) * cp * r);
    this.camera.position.copy(this.pos);
    const cps = Math.cos(shotPitch);
    this.restEye.set(tx + Math.sin(shotYaw) * cps * r, ty + Math.sin(shotPitch) * r, tz + Math.cos(shotYaw) * cps * r);
    const a = this.offA.set(this.pos.x - tx, this.pos.y - ty, this.pos.z - tz), b = this.offB.set(this.restEye.x - tx, this.restEye.y - ty, this.restEye.z - tz), la = a.length(), lb = b.length();
    this.offRest = la > 0 && lb > 0 ? Math.min(1, Math.acos(Math.min(1, Math.max(-1, a.dot(b) / (la * lb)))) / ((TURN_LIMIT_DEG * Math.PI) / 180)) : 0;
    this.camera.lookAt(tx, ty, tz);
    if (roll !== 0) this.camera.rotateZ(roll);   // (about its own view axis, after the aim: the whole picture turns, the lobule and the sinusoid with it)
    const off = viewOffset(room.w > 1 ? room : { x: 0, y: 0, w, h }, w, h);
    // near and far follow the distance, so a dive from the body to a sinusoid (a few hundred to one) keeps its depth precision and nothing is cut early
    this.camera.near = Math.max(1e-6, r * 0.02); this.camera.far = r * 120;
    this.camera.zoom = this.hand.k;
    this.camera.setViewOffset(w, h, off.x - this.hand.x, off.y - this.hand.y, w, h);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(); // so tags projected before the next render see this pose
  }

  /** Where a scene point lands on the canvas now, in CSS pixels (for tags). Valid after `update`. */
  project(p: Vector3, out = { x: 0, y: 0 }): { x: number; y: number } {
    const v = PROJECTED.copy(p).project(this.camera);
    out.x = (v.x * 0.5 + 0.5) * this.width;
    out.y = (-v.y * 0.5 + 0.5) * this.height;
    return out;
  }

  /** `project` for a run of points of a body at `model`, the body, camera and projection joined into one matrix: one multiply a point, not three. Valid until the camera next updates. */
  projectorFor(model: Matrix4): (p: Vector3, out: { x: number; y: number }) => { x: number; y: number } {
    const e = FUSED.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse).multiply(model).elements, w = this.width, h = this.height;
    const [a0, a1, a3, a4, a5, a7, a8, a9, a11, a12, a13, a15] = [e[0]!, e[1]!, e[3]!, e[4]!, e[5]!, e[7]!, e[8]!, e[9]!, e[11]!, e[12]!, e[13]!, e[15]!];
    return (p, out) => {
      const x = p.x, y = p.y, z = p.z, d = 1 / (a3 * x + a7 * y + a11 * z + a15);
      out.x = ((a0 * x + a4 * y + a8 * z + a12) * d * 0.5 + 0.5) * w;
      out.y = (-((a1 * x + a5 * y + a9 * z + a13) * d) * 0.5 + 0.5) * h;
      return out;
    };
  }
}

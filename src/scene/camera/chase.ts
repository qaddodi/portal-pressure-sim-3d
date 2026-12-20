// The chase camera (approved 24 Nov 2026, move 4 variant A; docs/approved/camera-chase.md): on a slide that runs the HVPG catheter, the camera glides in from behind and outside the tip as it advances up the cava
// into the hepatic vein, swings with the vein's bend and stops framing the wedge with the balloon up. A pure function of how far the catheter has come, so it moves exactly as the catheter does (and Back runs it
// backwards): no clock, no scene. The rig (rig.ts setChase) eases into and out of it and draws it with the lens it names.
// The numbers are the approved mock's own (/mnt/project-files/camera-move-mocks-24nov/move4-A-camera-values.md, rendered from the real scene): distance in scene units from the aim, yaw and pitch of the rig's own
// orbit formula (negative yaw puts the camera toward the viewer's left), lens 20, the aim on the vein's centreline 0.015 of the way ahead of the tip. The mock's five frames are its keyframes, but from the second on pulled well back (final 2.4) (Mohammad, 24 Nov, twice: "zoomed out a bit", then "we agreed to make this view zoomed out"): the wedge frame holds the balloon behind the tip AND the vein ahead where the WHVP reading is taken (its leader ran to a dot off the left edge when the camera was at 0.75 to 1.0: the point 6.4 radii ahead of the tip was out of the picture), with the vein and liver round it.
import { Vector3 } from 'three';
// (the aim's scratch point: read into the pose at once, never kept; no allocation per frame, 4 Dec F-16)
const AIM = new Vector3();
import { route3d, type Route3D } from '../procedures/route3d.ts';
import { UNITS_PER_SCENE } from '../figure-frame.ts';
import { aheadD, bridgeAt, bridgeOfRoute } from '../procedures/bridge.ts';

/** The mock's five frames: the catheter's advance (the share of its way in), the distance from the aim (scene units), yaw and pitch (radians). */
export const CHASE_KEYS: readonly { u: number; d: number; yaw: number; pitch: number }[] = [
  { u: 0.62, d: 4.2, yaw: 0, pitch: 0.05 },
  { u: 0.74, d: 3.5, yaw: -0.12, pitch: 0.06 },
  { u: 0.82, d: 3.0, yaw: -0.3, pitch: 0.1 },
  { u: 0.92, d: 2.7, yaw: -0.45, pitch: 0.14 },
  { u: 0.995, d: 2.4, yaw: -0.55, pitch: 0.16 },
];
/** SHELVED (Mohammad, 24 Nov: "I don't like the 3D camera tilt while the catheter is measuring, remove it for now"): the swing round the tip (yaw) and the tilt above the horizon (pitch) of the mock's frames. Off, the chase glides in and out square on, with the same distances and aim; flip this to bring the swing back (CHASE_KEYS keeps its numbers). */
export const CHASE_TILT = false;
/** The lens the chase is shot on (degrees; the figure's rest lens is 14). */
export const CHASE_FOV = 20;
/** The aim is this far ahead of the tip, as a share of the way, at first; by the wedge it has moved to the middle of the stretch the readings use (below). */
export const CHASE_AHEAD = 0.015;
/** The stretch the wedge frame must hold, in radii of the vein the tip is in (cath-shot.ts AHEAD_RADII and BEHIND_RADII: the vein ahead where the wedged reading is taken, and the balloon behind): the aim moves to its middle as the tip arrives, and the distance (CHASE_KEYS) is enough to show all of it on a phone. */
export const CHASE_AHEAD_RADII = 6.4, CHASE_BEHIND_RADII = 4.6;

export interface ChasePose { yaw: number; pitch: number; dist: number; fov: number; target: [number, number, number] }

/** The geometry a chase reads: the route's own samples. (Route3D satisfies it; a test may give its own.) */
export type ChaseRoute = Pick<Route3D, 'point' | 'tipD'> & Partial<Pick<Route3D, 'lumen'>>;

/** A monotone cubic through the keys (Fritsch-Carlson), so the camera passes each approved frame exactly and never overshoots or stops between them. `f` picks the value; distance goes through its log (a geometric glide). */
function through(u: number, f: (k: (typeof CHASE_KEYS)[number]) => number): number {
  const K = CHASE_KEYS, n = K.length;
  if (u <= K[0]!.u) return f(K[0]!);
  if (u >= K[n - 1]!.u) return f(K[n - 1]!);
  let i = 0;
  while (u > K[i + 1]!.u) i++;
  const x = K.map((k) => k.u), y = K.map(f), h = x.slice(1).map((v, j) => v - x[j]!), s = h.map((hh, j) => (y[j + 1]! - y[j]!) / hh);
  const m = y.map((_, j) => (j === 0 ? s[0]! : j === n - 1 ? s[n - 2]! : s[j - 1]! * s[j]! <= 0 ? 0 : (s[j - 1]! + s[j]!) / 2));
  for (let j = 0; j < n - 1; j++) {
    if (s[j] === 0) { m[j] = 0; m[j + 1] = 0; continue; }
    const a = m[j]! / s[j]!, b = m[j + 1]! / s[j]!, q = a * a + b * b;
    if (q > 9) { const t = 3 / Math.sqrt(q); m[j] = t * a * s[j]!; m[j + 1] = t * b * s[j]!; }
  }
  const t = (u - x[i]!) / h[i]!, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y[i]! + (t3 - 2 * t2 + t) * h[i]! * m[i]! + (-2 * t3 + 3 * t2) * y[i + 1]! + (t3 - t2) * h[i]! * m[i + 1]!;
}

/** The camera for the tip at share `u` of its way (0 at the start of the route, 1 at the vein's end). */
export function chaseAt(r: ChaseRoute, u: number, out?: ChasePose): ChasePose {
  const s = Math.min(1, Math.max(0, u)), tipD = r.tipD(s);
  // the aim: just ahead of the tip, moving to the middle of (balloon behind, vein ahead) as the tip arrives, so the wedged reading's point stays in the frame with the tip
  const w = ((x) => x * x * (3 - 2 * x))(Math.min(1, Math.max(0, (s - 0.82) / 0.18)));
  const R = r.lumen ? r.lumen(tipD) * UNITS_PER_SCENE : 0;
  const mid = (CHASE_AHEAD_RADII - CHASE_BEHIND_RADII) / 2 * R;
  const a = r.point(Math.min(r.tipD(1), tipD + CHASE_AHEAD * (r.tipD(1) - r.tipD(0)) * (1 - w) + mid * w), AIM);
  const o = out ?? { yaw: 0, pitch: 0, dist: 0, fov: 0, target: [0, 0, 0] };
  o.yaw = CHASE_TILT ? through(s, (k) => k.yaw) : 0; o.pitch = CHASE_TILT ? through(s, (k) => k.pitch) : 0; o.dist = Math.exp(through(s, (k) => Math.log(k.d))); o.fov = CHASE_FOV;
  o.target[0] = a.x; o.target[1] = a.y; o.target[2] = a.z;
  return o;
}

/** What the vein-to-vein bridge asks of the chase (psvd-wedge.ts): the tip's advance past it and how much of it is drawn, each 0..1. */
export interface ChaseComm { ahead: number; bridge: number }
/** The camera backs off a third and turns a little to show the bridge's depth, aiming between the tip and the bridge's middle, so the bridge, both veins and the tip share one frame. */
export const COMM_DIST_K = 0.35, COMM_YAW = -0.4, COMM_PITCH = 0.1, COMM_AIM = 0.7;
const MID = new Vector3(), TIP = new Vector3();
/** The chase eased toward the bridge's frame by `comm.bridge` (the HVPG route only). */
export function commChase(r: Route3D, o: ChasePose, comm: ChaseComm): ChasePose {
  const k = Math.min(1, Math.max(0, comm.bridge)), b = k > 0 ? bridgeOfRoute(r) : null;
  if (!b) return o;
  r.point(r.tipD(1) + aheadD(r, comm.ahead), TIP); bridgeAt(b, 0.5, MID);
  const w = COMM_AIM * k;
  o.target[0] += ((TIP.x + MID.x) / 2 - o.target[0]) * w; o.target[1] += ((TIP.y + MID.y) / 2 - o.target[1]) * w; o.target[2] += ((TIP.z + MID.z) / 2 - o.target[2]) * w;
  o.dist *= 1 + COMM_DIST_K * k; o.yaw += COMM_YAW * k; o.pitch += COMM_PITCH * k;
  return o;
}

/** The chase for the HVPG route as the figure draws it now, or null when the route is not there. */
export function hvpgChase(u: number, out?: ChasePose, comm?: ChaseComm): ChasePose | null {
  const r3 = route3d('hvpg');
  if (!r3) return null;
  const o = chaseAt(r3, u, out);
  return comm && comm.bridge > 0 ? commChase(r3, o, comm) : o;
}

/**
 * The chase fitted to the room the cards leave (Mohammad, 3 Dec, camera audit Q3: "fit yes"). The approved look is the iPhone's (24 Nov): on an iPhone 18 Pro (874 pt tall) the cards
 * leave a room about 402 by 280, and the wedge, the balloon and the vein ahead fill the share of it that he approved. The chase's distances are those of that phone; on any other screen
 * they are scaled so the same stretch fills the same share of ITS room, on the side that limits: the room's height or its width, against the phone's. On the Mac the room is about
 * three times the phone's share of the screen, so the wedge no longer reads three times smaller there. The phone itself is unchanged (a factor of 1).
 */
export const CHASE_ROOM_REF = { vpH: 874, w: 402, h: 280 } as const;
export function chaseRoomScale(room: { w: number; h: number }, vpH: number): number {
  if (!(room.w > 1) || !(room.h > 1) || !(vpH > 1)) return 1;
  const ref = CHASE_ROOM_REF;
  return Math.max((vpH / room.h) / (ref.vpH / ref.h), (vpH / room.w) / (ref.vpH / ref.w));
}

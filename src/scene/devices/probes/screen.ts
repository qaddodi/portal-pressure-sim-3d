// The Tests devices keep clear of the cards the way the 2D app's do, and 2D does it in screen pixels (the stage's own): the Doppler probe's search (dop-probe.js fitPose), the FibroScan probe's turn
// (stage-scan.js scanTurn) and its labels all work on the screen, whatever the figure's zoom is. This is the bridge: where a scene point is on the screen (`project`), how the figure's plane maps to
// it there (a 2 by 2 basis, so a direction on the screen is a direction on the plate, and a length in px a length in scene units), and the boxes the devices keep off. Pure arithmetic over the
// scene's own projection: node judges it with a stand-in camera.
import { Vector3 } from 'three';

export interface Box { x0: number; y0: number; x1: number; y1: number }
export interface Pt { x: number; y: number }

/** `project` for a run of points in one go: the scene's projector when it has one (the figure's place read once), else `project` itself. */
export const projectorOf = (env: ScreenEnv): ((p: Vector3, out: Pt) => Pt) => env.projector?.() ?? ((p, out) => env.project(p, out));
/** What the scene gives the devices: the screen map and the boxes to keep off. The layer is built without it in tests (the devices then keep the 2D numbers at figure scale 1). */
export interface ScreenEnv {
  /** Where a scene point is on the stage now, CSS px (the figure's own transform included). */
  project(p: Vector3, out: Pt): Pt;
  /** `project` for many points in one go (the Doppler's look round the gate, thousands of points): the figure's place is read once, not once a point. Same numbers as `project`. */
  projector?(): (p: Vector3, out: Pt) => Pt;
  /** The stage's size, CSS px. */
  size(): { w: number; h: number };
  /** The pieces that cover the figure: the slide's cards, the Tests card, the bars (blockers.js BLOCKER_SEL, padded as the 2D probe pads them). */
  cards(): readonly Box[];
  /** The labels and callouts showing, which the probe's line of sight keeps off where a side allows. */
  avoid?(): readonly Box[];
  /** Reduce Motion: the probe fades where it stands and never swings (2D dprShape). */
  reduceMotion?(): boolean;
  /** The camera is in a glide (a shot, a card's room): a probe not yet shown waits for it to land. */
  moving?(): boolean;
  /** A slide is presenting: the FibroScan probe turns away from the slide's cards then (2D scanCards), not for the dock's card. */
  presenting?(): boolean;
}

/**
 * The map from the screen to the figure at a scene point, ONE rule for every device that stands on the body (the Doppler probe, the FibroScan probe, whatever comes next).
 *
 * A device is a screen-sized thing (a probe is 65 or 220 px at any zoom, 2D's own numbers), anchored at a 3D point on the body and drawn in the plane through that point
 * that FACES THE CAMERA (a billboard anchored at the point), never in the figure's own plane. The figure's plane turns edge-on when the figure is orbited to the side:
 * a map taken from it (the inverse of the plate's 2 by 2) goes to infinity there and the probe grew into a disc the size of the screen
 * (owner, 2 Dec 2026: "the fibroscan probe is insane when I move around"). The camera's own plane never degenerates.
 *
 * `px`/`qx`.. are the scene vectors that one screen px right and one screen px down are, at the point, in the plane facing the camera
 * (the pseudo-inverse of the 2 by 3 map the projection has at the point: the minimum-norm solution, which is square to the view line).
 * `n` is the unit vector from the point toward the camera. `sc` is the px a scene unit takes facing the camera: it depends on the distance only,
 * never on the turn, so a probe keeps its size on every angle. `a b c d` are the figure's plate map (screen per scene x and y), kept for the plate's own
 * directions (a vessel's heading) and as the view's signature; `ia ib ic id` its inverse (singular when the plate is edge-on: nothing sizes or places a device with it).
 */
export interface Basis {
  ox: number; oy: number;
  a: number; b: number; c: number; d: number;
  sc: number;
  ia: number; ib: number; ic: number; id: number;
  /** one screen px right, one screen px down, and the way to the camera, as scene vectors */
  px: number; py: number; pz: number; qx: number; qy: number; qz: number; nx: number; ny: number; nz: number;
}
export const newBasis = (): Basis => ({ ox: 0, oy: 0, a: 1, b: 0, c: 0, d: -1, sc: 1, ia: 1, ib: 0, ic: 0, id: -1, px: 1, py: 0, pz: 0, qx: 0, qy: -1, qz: 0, nx: 0, ny: 0, nz: 1 });

const EPS = 0.05;
const P0: Pt = { x: 0, y: 0 }, PX: Pt = { x: 0, y: 0 }, PY: Pt = { x: 0, y: 0 }, PZ: Pt = { x: 0, y: 0 };
const V = new Vector3();

/** The map at `at` (a scene point), written into `out`: four projections, one step along each axis of the figure. */
export function basisAt(env: ScreenEnv, at: Vector3, out: Basis = newBasis()): Basis {
  env.project(at, P0);
  env.project(V.copy(at).setX(at.x + EPS), PX);
  env.project(V.copy(at).setY(at.y + EPS), PY);
  env.project(V.copy(at).setZ(at.z + EPS), PZ);
  out.ox = P0.x; out.oy = P0.y;
  out.a = (PX.x - P0.x) / EPS; out.c = (PX.y - P0.y) / EPS;
  out.b = (PY.x - P0.x) / EPS; out.d = (PY.y - P0.y) / EPS;
  const e = (PZ.x - P0.x) / EPS, f = (PZ.y - P0.y) / EPS;
  const det = out.a * out.d - out.b * out.c;
  const k = Math.abs(det) > 1e-9 ? 1 / det : 0;
  out.ia = out.d * k; out.ib = -out.b * k; out.ic = -out.c * k; out.id = out.a * k;
  // the projection's two rows over (x, y, z): r1 gives the screen x, r2 the screen y; G = J J^T is 2 by 2 and never singular for a camera (its rows are the screen's two axes)
  const g11 = out.a * out.a + out.b * out.b + e * e, g22 = out.c * out.c + out.d * out.d + f * f, g12 = out.a * out.c + out.b * out.d + e * f;
  const gd = g11 * g22 - g12 * g12, gk = Math.abs(gd) > 1e-18 ? 1 / gd : 0;
  const h11 = g22 * gk, h22 = g11 * gk, h12 = -g12 * gk;
  out.px = out.a * h11 + out.c * h12; out.py = out.b * h11 + out.d * h12; out.pz = e * h11 + f * h12;
  out.qx = out.a * h12 + out.c * h22; out.qy = out.b * h12 + out.d * h22; out.qz = e * h12 + f * h22;
  out.sc = Math.sqrt((g11 + g22) / 2) || 1;
  // the view line is r1 x r2; the way to the camera is its opposite (the screen runs down: a figure facing the camera has +z toward it)
  const nx = -(out.b * f - e * out.d), ny = -(e * out.c - out.a * f), nz = -(out.a * out.d - out.b * out.c), nl = Math.hypot(nx, ny, nz) || 1;
  out.nx = nx / nl; out.ny = ny / nl; out.nz = nz / nl;
  return out;
}

/** A screen offset (px) as the scene offset in the plane facing the camera, written into `out` (all three components). */
export function toPlate(B: Basis, dx: number, dy: number, out: Vector3): Vector3 {
  out.x = B.px * dx + B.qx * dy; out.y = B.py * dx + B.qy * dy; out.z = B.pz * dx + B.qz * dy; return out;
}
/** The unit vector from the anchor toward the camera, written into `out` (a device's raised parts stand off the body this way, on every angle). */
export function towardCamera(B: Basis, out: Vector3): Vector3 { return out.set(B.nx, B.ny, B.nz); }
/** A scene offset on the plate as the screen offset (px). */
export function toScreen(B: Basis, x: number, y: number, out: Pt): Pt {
  out.x = B.a * x + B.b * y; out.y = B.c * x + B.d * y; return out;
}

/** Whether two boxes overlap. */
export const overlaps = (a: Box, b: Box): boolean => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/** A box grown by m on every side, into `out`. */
export const growBox = (b: Box, m: number, out: Box): Box => { out.x0 = b.x0 - m; out.y0 = b.y0 - m; out.x1 = b.x1 + m; out.y1 = b.y1 + m; return out; };

// The strands re-painted for the zoom (Mohammad, 2 Dec 2026, on the Reticulin in fibrosis: "the reticulin stain in the fibrosis is low quality?").
// ROOT CAUSE: the strands (strands.ts) are painted once into a fixed PLATE_PX canvas, about 840 px per lobule radius, whatever the camera does. At a station's zoom (the portal triad,
// the sinusoid, the central vein) the screen shows 2000 px or more per radius, so every septum and fibre was a 2.5 to 3 times upscaled picture: soft edges, a grey haze, fibres that thicken
// and blur as you zoom. The tubes and the cells are real geometry and stay sharp; the strands were the one raster layer that never followed the camera.
// FIX: while the camera rests on a zoomed view, the half of the strands on screen (the look's colours, or the stain's) is painted AGAIN, by the same painter, into a window of DETAIL_PX px
// that covers what the screen shows (plus a margin), and the plate shader lays it over the plate's own picture (uStrD, plate.ts). The arrival times still come from the plate's own picture:
// growth is a soft front, and the window only sharpens what has grown. Every stain shares it, since all of them are this one layer.
// This file: the geometry of the window (pure, tested in node) and the state that decides when to ask for one, when to show it, and when to let it go.
import { Plane, Ray, Vector3 } from 'three';
import type { Camera, Object3D } from 'three';
import { PLATE_PX } from './plate.ts';
import { D_SMALL } from '../../shared/motion.ts';

/** The window's side in px: 2560, 26 MB, with a window about as wide as the screen that is about one window px for each device px the screen has across it (the plate's own picture was 0.4). */
export const DETAIL_PX = 2560;
/** The window is wanted once the screen shows more than this many device px for each px of the plate's own strands (below that the plate's picture is sharp enough). */
export const DETAIL_MIN_MAG = 1.3;
/** The window is this much wider than what the screen shows, so a small pan or zoom stays inside it. */
export const DETAIL_PAD = 1.08;
/** The window's sides come in steps of this ratio, so a slow zoom asks for a new one a few times, not at every frame. */
export const DETAIL_STEP = 1.1;
/** The widest and the narrowest window, as a share of the plate (past the widest the plate's own picture is already near its size). */
export const DETAIL_MAX_S = 0.7, DETAIL_MIN_S = 0.05;
/** How long the camera must rest before a window is painted (ms), and how long a window takes to fade in and out. */
export const DETAIL_REST_MS = 350;
/** The window fades on the stain's own time (240 ms, the pill highlight's: trichrome.ts TRI_EASE_MS), so the fine fibres leave and return in step with the plate, the cells and the neighbours. */
export const DETAIL_FADE_MS = D_SMALL;

/** A rectangle of the plate in its uv, u from the left and v from the TOP (the strands' canvas rows). */
export interface UvRect { u0: number; u1: number; v0: number; v1: number }
/** A window: its top left corner and its side, in the plate's uv (v from the top). */
export interface DetailWindow { u: number; v: number; s: number }

/** The window that would serve a visible rectangle, or null when the plate's own picture is sharp enough there. `devAcross` is the device px the rectangle's width spans on screen. */
export function wantWindow(r: UvRect, devAcross: number): DetailWindow | null {
  const du = r.u1 - r.u0, dv = r.v1 - r.v0, side = Math.max(du, dv);
  if (!(side > 0) || !(devAcross > 0)) return null;
  // how many device px one px of the plate's own picture is shown at
  const mag = devAcross / (du * PLATE_PX);
  if (mag <= DETAIL_MIN_MAG) return null;
  let s = DETAIL_MIN_S;
  while (s < side * DETAIL_PAD) s *= DETAIL_STEP;
  if (s > DETAIL_MAX_S) return null;
  // (centred on the rectangle, kept inside the plate: the plate's own picture ends there)
  const cu = (r.u0 + r.u1) / 2, cv = (r.v0 + r.v1) / 2;
  return { u: Math.min(1 - s, Math.max(0, cu - s / 2)), v: Math.min(1 - s, Math.max(0, cv - s / 2)), s };
}
/** Whether a window still serves a rectangle: it covers it whole, and it is not so much wider that a narrower one would be a clearly sharper picture. */
export function windowServes(w: DetailWindow, r: UvRect, devAcross: number): boolean {
  const eps = 1e-4;
  if (r.u0 < w.u - eps || r.u1 > w.u + w.s + eps || r.v0 < w.v - eps || r.v1 > w.v + w.s + eps) {
    // (a rectangle past the plate's own edge cannot be covered by any window: what is outside the plate is not painted)
    const inside = { u0: Math.max(0, r.u0), u1: Math.min(1, r.u1), v0: Math.max(0, r.v0), v1: Math.min(1, r.v1) };
    if (inside.u0 < w.u - eps || inside.u1 > w.u + w.s + eps || inside.v0 < w.v - eps || inside.v1 > w.v + w.s + eps) return false;
  }
  const want = wantWindow(r, devAcross);
  return want !== null && w.s <= want.s * DETAIL_STEP * DETAIL_STEP * 1.01;
}

/** The plate's uv (v from the top) of the screen's corners and edge middles, on the plate's plane: the rectangle that holds what the screen shows of it. Null when the plane is not in view. */
export function visibleUvRect(camera: Camera, plate: Object3D, side: number): UvRect | null {
  plate.updateWorldMatrix(true, false);
  camera.updateMatrixWorld();
  const origin = new Vector3().setFromMatrixPosition(plate.matrixWorld);
  const normal = new Vector3(0, 0, 1).transformDirection(plate.matrixWorld);
  const plane = new Plane().setFromNormalAndCoplanarPoint(normal, origin);
  const eye = new Vector3().setFromMatrixPosition(camera.matrixWorld), inv = plate.matrixWorld.clone().invert();
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, seen = 0;
  const pt = new Vector3(), hit = new Vector3();
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) {
    pt.set(x, y, 0.5).unproject(camera);
    const ray = new Ray(eye, pt.sub(eye).normalize());
    if (!ray.intersectPlane(plane, hit)) continue;
    hit.applyMatrix4(inv);
    const u = hit.x / side + 0.5, v = 0.5 - hit.y / side;
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); seen++;
  }
  if (seen < 5 || !(u1 > u0) || !(v1 > v0)) return null;
  return { u0: Math.max(0, u0), u1: Math.min(1, u1), v0: Math.max(0, v0), v1: Math.min(1, v1) };
}

/** The window's numbers as the plate shader reads them (uDet: its corner in u and v-from-the-top, its side, and how much of it shows). */
export const detailUniform = (w: DetailWindow | null, k: number): [number, number, number, number] => (w ? [w.u, w.v, w.s, k] : [0, 0, 1, 0]);
/** The shader's twin of the window's place: where the plate's uv `uv` (v up) lies in the window's own texture (v up, as a flipped bitmap is read). */
export function windowUv(uv: readonly [number, number], d: readonly [number, number, number, number]): [number, number] {
  return [(uv[0] - d[0]) / d[2], 1 - ((1 - uv[1]) - d[1]) / d[2]];
}

/** What the page keeps of the window: which strands it holds (the key), what it covers, and how much of it shows now. */
export interface DetailState { key: string; win: DetailWindow | null; k: number }
/** The window's fade, a step of dt ms toward `to` (1 shown, 0 gone). */
export const stepDetailFade = (k: number, to: number, dtMs: number): number => (to > k ? Math.min(to, k + dtMs / DETAIL_FADE_MS) : Math.max(to, k - dtMs / DETAIL_FADE_MS));

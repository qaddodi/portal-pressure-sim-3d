// The splenic artery's course and its tie's place, in scene units: pure, so the label layer reads it without the scene's parts (splenic-tie.ts draws it).
import { CatmullRomCurve3, Vector3 } from 'three';

/** The course (scene units), first point at the celiac trunk, last in the spleen's hilum. */
export const COURSE: readonly (readonly [number, number, number])[] = [
  [-0.05, 0.18, -0.12], [0.06, 0.185, -0.12], [0.17, 0.235, -0.11], [0.28, 0.205, -0.1], [0.39, 0.27, -0.1],
  [0.5, 0.27, -0.11], [0.6, 0.355, -0.11], [0.7, 0.4, -0.12], [0.775, 0.52, -0.15], [0.83, 0.66, -0.2],
];
/** Where the tie stands along it. */
export const TIE_U = 0.45;
/** The radius before the tie and past it (the hepatic artery's own is 0.007), how far the tie pinches it and over how much of its length. */
export const R0 = 0.0135, R1 = 0.008, PINCH = 0.3, PINCH_W = 0.035;
export const curve = new CatmullRomCurve3(COURSE.map((p) => new Vector3(...p)));
/** The artery's radius at the share `u` of its length. */
export const radiusAt = (u: number): number => (u < TIE_U ? R0 : R1 + (R0 - R1) * Math.exp(-(((u - TIE_U) / 0.03) ** 2))) * (1 - (1 - PINCH) * Math.exp(-(((u - TIE_U) / PINCH_W) ** 2)));
/** The tie's place, for its label. */
export const tiePoint = (out: Vector3): Vector3 => curve.getPointAt(TIE_U, out);

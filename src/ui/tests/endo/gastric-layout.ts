// Where each Sarin type's gastric varices show on the retroflexed picture (units of the lumen's radius, y down): the bleed's tear and the glue's cast. The varices themselves are a 3D scene
// (gastric-scene.ts, the v4 mocks); this module keeps the small, picture-space facts the overlay and the motion read, taken from that scene.
import { scene } from './gastric-scene.ts';

/** The Sarin types the gastric view draws. GOV1 (esophageal varices running on down the lesser curve) is not one: the model's esophageal varix is the distal esophagus's and says nothing of the
 *  lesser curve, so the cardia stays clean (owner's ruling on a card, 2 Dec 2026: "Clean cardia, no GOV1"). */
export type SarinType = 'GOV2' | 'IGV1';
export const SARIN_TYPES: readonly SarinType[] = ['GOV2', 'IGV1'];

export interface Layout {
  /** where it bleeds from (the summit of the lobe that tears), at the largest varix */
  tear: { x: number; y: number };
  /** where glue's white cast sits, on the picture, at the largest varix */
  cast: { x: number; y: number; r: number };
}

const of = (t: SarinType): Layout => {
  const L = scene().types[t], [tx, ty] = L.tear[1];
  return { tear: { x: tx, y: ty }, cast: { x: tx, y: ty, r: 0.1 } };
};
const memo: Partial<Record<SarinType, Layout>> = {};
/** Each type's picture-space facts (built from the scene on first read). */
export const GASTRIC_LAYOUT: Readonly<Record<SarinType, Layout>> = {
  get GOV2() { return (memo.GOV2 ??= of('GOV2')); },
  get IGV1() { return (memo.IGV1 ??= of('IGV1')); },
};

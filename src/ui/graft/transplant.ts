// The living-donor graft as the patient's settings (docs/approved/liver-graft.md). The engine holds one number, `liverSize` (a share of a whole liver):
// a graft is a healthy liver of that size set into the patient as they are. Pure on the params, so Treat, the card, Changes and the tests share it.
import { WHOLE_LIVER_ML } from '../../engine/model/graft.ts';
import { PROCEDURES } from '../../scene/procedures/kit/procedure-names.js';
import { graftMl, isGraft } from '../../shared/graft.ts';
import type { Params } from '../../shared/params-type.ts';

export { WHOLE_LIVER_ML, graftMl, isGraft };
/** The sizes the card offers, mL (a left-lobe graft of a small donor to a large right lobe), and the one an order places. */
export const GRAFT_ML = { min: 300, max: 1200, step: 10, start: 600 } as const;
/** The hemiportocaval shunt's width when it is placed: the narrowest the stent law gives, since the model's shunt takes more flow than a measured one. */
export const HEMI_MM = 6;

export const setGraftMl = (p: Params, ml: number): Params => { p.liverSize = +(ml / WHOLE_LIVER_ML).toFixed(4); return p; };

/** The settings that belong to the liver itself, and leave with it. */
const LIVER_KEYS = ['cirrhosis', 'psvd', 'nrh', 'fibrosis', 'apShunt', 'fenestrae', 'tips', 'dips', 'liverSize'] as const;
/** The vessels inside the liver: a clot or a narrowing there goes with the old one. The portal trunk's stays (it is the recipient's). */
const LIVER_VESSELS = ['PVH_R', 'PVH_L', 'RHV_IVC', 'MHV_IVC', 'LHV_IVC', 'A_HR', 'A_HL', 'TIPS', 'DIPS'] as const;
/** The paraumbilical vein leaves the old liver's left portal vein and runs in its falciform ligament: it is tied off as that liver comes out. */
const PARAUMBILICAL = 'C3';
const ONE = () => ({ pre: 1, sin: 1, post: 1 });

/** The transplant: the old liver's disease and stents go, a healthy liver of `ml` stands in its place; the spleen, the collaterals and the ascites stay. */
export function transplant(p: Params, ml: number = GRAFT_ML.start): Params {
  p.cirrhosis = 0; p.psvd = 0; p.nrh = 0; p.apShunt = 0; p.fenestrae = 0;
  p.fibrosis = { R: ONE(), L: ONE() };
  p.tips = { ...p.tips, on: false }; p.dips = { ...p.dips, on: false };
  for (const id of LIVER_VESSELS) { delete p.thrombus[id]; delete p.stenosis[id]; }
  p.occluded = { ...p.occluded, [PARAUMBILICAL]: true };
  return setGraftMl(p, ml);
}

/** The patient's own liver back, from the settings they had it with (`own`: the patient as loaded); with none known, a whole healthy liver. */
export function removeGraft(p: Params, own: Params | null): Params {
  const { [PARAUMBILICAL]: _, ...occluded } = p.occluded ?? {};
  p.occluded = own?.occluded?.[PARAUMBILICAL] ? { ...occluded, [PARAUMBILICAL]: true } : occluded;
  if (!own || isGraft(own)) { p.liverSize = 1; p.dips = { ...p.dips, on: false }; return p; }
  for (const k of LIVER_KEYS) Object.assign(p, { [k]: structuredClone(own[k]) });
  for (const id of LIVER_VESSELS) for (const k of ['thrombus', 'stenosis'] as const) {
    if (own[k][id] != null) p[k][id] = own[k][id]; else delete p[k][id];
  }
  return p;
}

/** The direct shunt from the hilum to the cava is a DIPS in a patient's own liver and the surgeon's hemiportocaval shunt on a graft (engine explain.js says the same). */
export const dipsName = (p: { liverSize?: number } | null | undefined): string => PROCEDURES[isGraft(p) ? 'hemiportocaval' : 'dips'].label;

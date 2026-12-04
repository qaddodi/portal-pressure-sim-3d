// The structure kinds the 2D app's card gallery listed, and the selection each stands for: a test fixture that walks every card a structure opens (it was
// src/ui/action/structures.ts, which the app never loaded: 4 Dec UI review, E-28). What a tap actually picks is the live pickers' (scene/organs/pick.ts, scene/lobule/pick.ts).
import type { Sel } from '../src/ui/action/selection.ts';

const edge = (id: string): Sel => ({ type: 'edge', id });
const organ = (id: string): Sel => ({ type: 'organ', id });
const lobule = (part: string): Sel => ({ type: 'lobule', part });

/** In the gallery's order. */
export const STRUCTURES: readonly { id: string; sel: Sel }[] = [
  { id: 'portal-vein', sel: edge('PV_TRUNK') }, { id: 'mesenteric-vein', sel: edge('SMV_CONF') }, { id: 'splenic-vein', sel: edge('SV_CONF') },
  { id: 'hepatic-vein', sel: edge('RHV_IVC') }, { id: 'ivc', sel: edge('IVCS_RA') }, { id: 'hepatic-artery', sel: edge('A_HEP') },
  { id: 'small-artery', sel: edge('A_HR') }, { id: 'liver-bed', sel: edge('SIN_RR') }, { id: 'valve', sel: edge('V_LOW') },
  { id: 'collateral-varix', sel: edge('C1a') }, { id: 'collateral-umbilical', sel: edge('C3') }, { id: 'collateral-gastrorenal', sel: edge('C5') },
  { id: 'shunt-surgical', sel: edge('S_PC') }, { id: 'shunt-rex', sel: edge('REX') }, { id: 'shunt-crossing', sel: edge('X_SMV_RHV') },
  { id: 'tips', sel: edge('TIPS') }, { id: 'tips-offered', sel: edge('TIPS') }, { id: 'dips', sel: edge('DIPS') },
  { id: 'organ-liver', sel: organ('liver') }, { id: 'organ-heart', sel: organ('heart') }, { id: 'organ-varices', sel: organ('varices') },
  { id: 'organ-gastric', sel: organ('gastric') }, { id: 'organ-spleen', sel: organ('spleen') },
  { id: 'lobule-zone1', sel: { type: 'lobule', zone: 1 } }, { id: 'lobule-zone2', sel: { type: 'lobule', zone: 2 } }, { id: 'lobule-zone3', sel: { type: 'lobule', zone: 3 } },
  { id: 'lobule-sinusoid', sel: lobule('sin') }, { id: 'lobule-central-vein', sel: lobule('cv') }, { id: 'lobule-triad', sel: lobule('triad') },
  { id: 'lobule-artery', sel: lobule('ha') }, { id: 'lobule-bile-duct', sel: lobule('bd') },
];

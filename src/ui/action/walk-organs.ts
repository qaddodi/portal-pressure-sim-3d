// The organs the figure's keyboard walk stops on after the vessels (stage-pick.js figItems: ORGAN_KEYS, the organs a tap opens), in the original order and with its names.
// (each organ's name is the one its figure name says, stations.ts ORGAN_WORD: the heart was "Right heart" here and "Right atrium" in the vessels' walk; UI review 4 Dec, B-23)
import type { Sel } from './selection.ts';

export const WALK_ORGANS: readonly { id: string; name: string; sel: Extract<Sel, { type: 'organ' }> }[] = [
  { id: 'organ:heart', name: 'Right atrium', sel: { type: 'organ', id: 'heart' } },
  { id: 'organ:liver', name: 'Liver', sel: { type: 'organ', id: 'liver' } },
  { id: 'organ:spleen', name: 'Spleen', sel: { type: 'organ', id: 'spleen' } },
];

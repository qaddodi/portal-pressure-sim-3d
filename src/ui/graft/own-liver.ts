// Taking the graft out: the one way, from its card, its row in Treat and the note's Undo. The liver that comes back is the one the patient had just before the transplant,
// with whatever the learner had set on it; with no history of it (a link that opens on a graft), the loaded patient's.
import { historyNow, presetBase, updateParams } from '../action/params.ts';
import type { Params } from '../../shared/params-type.ts';
import { isGraft, removeGraft } from './transplant.ts';

export const ownLiver = (): Params | null => historyNow().findLast((h) => !isGraft(h.params))?.params ?? presetBase();
export const takeGraftOut = (): void => { updateParams((p) => removeGraft(p, ownLiver()), { label: 'Remove the graft' }); };

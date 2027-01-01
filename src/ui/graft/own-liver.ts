// Taking the graft out: the one way, from its card, its row in Treat and the note's Undo. The liver that comes back is the one the patient had just before the transplant,
// with whatever the learner had set on it; with no history of it, the loaded patient's (the list's own recipient: before the transplant).
import { useEngine } from '../../engine/index.ts';
import { beforeMade } from '../patients/catalog.ts';
import { historyNow, presetBase, updateParams } from '../action/params.ts';
import type { Params } from '../../shared/params-type.ts';
import { isGraft, removeGraft } from './transplant.ts';

export function ownLiver(): Params | null {
  const had = historyNow().findLast((h) => !isGraft(h.params))?.params ?? presetBase();
  return had && !isGraft(had) ? had : beforeMade(useEngine.getState().presetId) ?? had;
}
export const takeGraftOut = (): void => { updateParams((p) => removeGraft(p, ownLiver()), { label: 'Remove the graft' }); };

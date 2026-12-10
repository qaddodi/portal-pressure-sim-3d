// "Test TIPS in IR" on a stent card, as the IR pane handles it while it is up (IrPane.tsx): this pane on the TIPS view, on that stent. Kept out of the component so a node test runs the very
// code the pane's effect runs. The Tests slot registers the control first (TestsSlot.tsx, tests-features.ts); this registration stands over it while the pane is mounted, and its remover gives the
// control back to the slot's handler exactly as it was (shell/features.ts registerFeature), so the next tap hands the stent over again.
import { registerFeature } from '../../shell/features.ts';
import { useShell } from '../../shell/store.ts';
import { useSelection } from '../../action/selection.ts';
import { useTests } from '../store.ts';
import { takeStent } from '../from-orders.ts';

/** Open the stent a card handed over (or, while the card is still up, the selected one) on the TIPS view. Returns whether a stent was named. */
export function openHandedStent(openStent: (id: string) => boolean): boolean {
  const sel = useSelection.getState().sel, id = takeStent() ?? (sel?.type === 'edge' ? sel.id : null);
  return id ? openStent(id) : false;
}

/** The pane's own handler for the IR control, registered while it is mounted: it opens a handed-over stent now and on every tap. Returns the remover. */
export function bindIrFeature(openStent: (id: string) => boolean): () => void {
  openHandedStent(openStent);
  return registerFeature('ir', () => { useShell.getState().close(); useTests.getState().show('hvpg'); openHandedStent(openStent); });
}

// The controls the Tests card answers, wired at boot by the slot (TestsSlot.tsx), before the chunk is in. Kept out of the component so a node test runs the very registrations the slot runs.
import { registerFeature } from '../shell/features.ts';
import { closeMenu } from '../surface/wire.ts';
import { useTests } from './store.ts';
import { probeSelected, handOverStent } from './from-orders.ts';
import type { PaneId } from './panes.ts';

/** Register the Tests card's controls (the I key and the Tests button, Doppler, Endoscope, FibroScan, "Test TIPS in IR"). Returns the remover for all of them. */
export function registerTestsFeatures(): () => void {
  // (a menu goes; a panel beside the card stays, the slot table's: surface/wire.ts)
  const show = (id: PaneId) => () => { closeMenu(); useTests.getState().show(id); };
  const offs = [
    registerFeature('tests', () => useTests.getState().toggle()),
    registerFeature('doppler', () => { probeSelected(); show('doppler')(); }), registerFeature('endoscopy', show('endoscopy')),
    registerFeature('fibroscan', show('fibroscan')), registerFeature('graft', show('graft')),
    // the stent is named while the card is still selected: the card closes with the tap (shell/features.ts LEAVES_CARD), before the IR pane, loaded after the first paint, can read it
    registerFeature('ir', () => { handOverStent(); show('hvpg')(); }),
  ];
  return () => offs.forEach((f) => f());
}

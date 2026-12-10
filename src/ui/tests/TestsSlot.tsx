// Where the shell mounts the Tests dock (the chunk itself: ui/tests/tests-load.ts). The dock starts closed, so it comes in behind the first picture: in the page's first quiet slot
// once the cover has lifted, or at once when a pane is asked for (a tab, a slide, a deep link) or on the first touch or key. Unlike the sheets it is read in on a Save-Data page too,
// in that quiet slot: the live feed the traces show starts with it (feed.ts startFeed), so it should not wait for the first tap.
import { createElement, useEffect, useState } from 'react';
import { testsPart, loadTests, type TestsLayerProps } from './tests-load.ts';
import { useTests } from './store.ts';
import { quietSlot } from '../../boot/warm.ts';
import { registerFeature } from '../shell/features.ts';
import { closeMenu } from '../surface/wire.ts';
import { probeSelected, handOverStent } from './from-orders.ts';
import type { PaneId } from './panes.ts';

/** The Tests button (the I key, the palette) and the card buttons that open an instrument (Doppler, Endoscope, FibroScan, "Test TIPS in IR"): wired here, at boot, not in the chunk,
 *  so a tap before the chunk is in opens the card (the open store asks for the chunk) instead of saying the control is not there yet. */
function useTestsFeatures(): void {
  useEffect(() => {
    // (a menu goes; a panel beside the card stays, the slot table's: surface/wire.ts)
    const show = (id: PaneId) => () => { closeMenu(); useTests.getState().show(id); };
    const offs = [
      registerFeature('tests', () => useTests.getState().toggle()),
      registerFeature('doppler', () => { probeSelected(); show('doppler')(); }), registerFeature('endoscopy', show('endoscopy')), registerFeature('fibroscan', show('fibroscan')),
      registerFeature('ir', () => { handOverStent(); show('hvpg')(); }),
    ];
    return () => offs.forEach((f) => f());
  }, []);
}

export function TestsSlot(props: TestsLayerProps) {
  useTestsFeatures();
  const [Ready, set] = useState(testsPart.get);
  useEffect(() => {
    if (Ready) return;
    let live = true;
    const go = (): void => { void loadTests().then((ok) => { if (live && ok) set(() => testsPart.get()); }); };
    if (useTests.getState().open) go();
    const off = useTests.subscribe((s) => { if (s.open) go(); });
    const input = (): void => go();
    const events = ['pointerdown', 'keydown', 'touchstart'] as const;
    for (const e of events) addEventListener(e, input, { capture: true, passive: true, once: true });
    quietSlot(go);
    return () => { live = false; off(); for (const e of events) removeEventListener(e, input, { capture: true }); };
  }, [Ready]);
  return Ready ? createElement(Ready, props) : null;
}

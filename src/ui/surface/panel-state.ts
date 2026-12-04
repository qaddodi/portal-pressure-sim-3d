// Each slot panel's open state and its close, read when they are needed: the one place that says which store holds a panel's open flag and how its X closes it.
// Its own file, with no stylesheet, so code that only closes panels (a talk starting: shell/talk-closes.ts) reads it without the slot table's styles (surface/wire.ts uses it too).
import { useShell } from '../shell/store.ts';
import { useTreat } from '../treat/store.ts';
import { useTests } from '../tests/store.ts';
import { useSelection, selectStructure } from '../action/selection.ts';
import type { SlotPanel } from './slots.ts';

const shellPanel = (id: 'compare' | 'why') => ({
  open: () => useShell.getState().panels[id],
  close: () => useShell.getState().closePanel(id),
});
const slotPanel = (id: 'timeline') => ({
  open: () => useShell.getState().sheet === id,
  close: () => { if (useShell.getState().sheet === id) useShell.getState().close(); },
});

/** Each slot panel's open state and its close, read when they are needed. */
export const PANEL_STATE: Record<SlotPanel, { open(): boolean; close(): void }> = {
  tests: { open: () => useTests.getState().open, close: () => useTests.getState().close() },
  treat: { open: () => useTreat.getState().open, close: () => useTreat.getState().setOpen(false) },
  action: { open: () => !!useSelection.getState().sel, close: () => selectStructure(null) },
  compare: shellPanel('compare'), why: shellPanel('why'), timeline: slotPanel('timeline'),
};


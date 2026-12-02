// The History and Chart controls of the play bar (and Settings): both open the one Chart sheet through its door (bigtime/open.ts), History on its Story side, Chart on What to graph.
// The door, the chart's store and the record behind them are read in when a button is pressed, not before the first picture (the sheets are read in at the first touch anyway: shell/SheetsSlot.tsx;
// tests/boot-entry.test.ts).
import { registerFeature } from '../shell/features.ts';
import type { Panel } from '../bigtime/store.ts';

const toggle = (side: Panel) => () => { void import('../bigtime/open.ts').then((m) => m.toggleChart(side)); };
export function startHistory(): () => void {
  const offs = [registerFeature('history', toggle('story')), registerFeature('chart', toggle('graph'))];
  return () => { for (const o of offs) o(); };
}

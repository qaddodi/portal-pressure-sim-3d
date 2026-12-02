// The Chart control of the top bar, the play bar and Settings: one entry, one sheet (bigtime/open.ts toggleChart), the same on every device. History's story is the sheet's Story side.
// The door, the chart's store and the record behind them are read in when the button is pressed, not before the first picture (the sheets are read in at the first touch anyway:
// shell/SheetsSlot.tsx; tests/boot-entry.test.ts).
import { registerFeature } from '../shell/features.ts';

export function startHistory(): () => void {
  return registerFeature('chart', () => { void import('../bigtime/open.ts').then((m) => m.toggleChart()); });
}

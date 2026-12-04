// The Chart control of the top bar, the play bar and Settings: one entry, one sheet (bigtime/open.ts toggleChart), the same on every device. History's story is the sheet's Story side.
// The door, the chart's store and the record behind them are read in behind the first picture (the ladder's quiet slot) and again when the button is pressed, not before the first picture
// (the sheets are read in at the first touch anyway: shell/SheetsSlot.tsx; tests/boot-entry.test.ts). A read that fails (a tab left open across two deploys, offline) is tried three
// times and then SAYS so in words: a press never does nothing (owner, 2 Dec: "no chart on phone?").
import { registerFeature } from '../shell/features.ts';
import { useShell } from '../shell/store.ts';
import { lazyPart, type LazyPart } from '../../boot/lazy-part.ts';
import { chunkProblem } from '../../boot/lazy-retry.ts';
import { quietSlot } from '../../boot/warm.ts';

type Door = typeof import('../bigtime/open.ts');
export const chartDoor: LazyPart<Door> = lazyPart(() => import('../bigtime/open.ts'));

/** The Chart button's press: toggle the sheet once the door is in, or say why it cannot be (`door` is the test's own). */
export function pressChart(door: LazyPart<Door> = chartDoor): Promise<boolean> {
  return door.load().then((ok) => {
    if (ok) door.get()!.toggleChart();
    else useShell.getState().say(chunkProblem(door.failure(), {}, 'The chart').text, 'bad');
    return ok;
  });
}

export function startHistory(): () => void {
  const off = registerFeature('chart', () => { void pressChart(); });
  quietSlot(() => { void chartDoor.load(); });
  return off;
}

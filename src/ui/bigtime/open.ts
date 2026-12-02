// The doors into the Chart: the play bar's History button opens it on Story, its Chart button on What to graph, Settings' History row and the Histories menu's "as a chart" go the same way.
// One sheet, two sides (the side column's two parts on a wide screen; on a phone the story is under the chart and "What to graph" raises from the foot).
import { useShell } from '../shell/store.ts';
import { useUi } from '../ui-store.ts';
import { chartCompact } from './compact.ts';
import { useBig, type Panel } from './store.ts';

export interface ChartOpen { side?: Panel }

/** Open the Chart on a side (What to graph when none is named). The sheet that stands in the menus' slot (a menu) gives way to it. */
export function openChart(o: ChartOpen = {}): void {
  useBig.getState().set({ panel: o.side ?? 'graph', raised: false });
  if (useShell.getState().sheet !== 'timeline') useShell.getState().open('timeline');
}

/** A bar button's press: open the Chart on `side`. With the Chart up on the other side of a wide screen it turns to this side;
 *  with it up on this side (or on a phone, which has one layout) it closes. */
export function toggleChart(side: Panel): void {
  const sh = useShell.getState(), up = sh.sheet === 'timeline';
  if (!up) { openChart({ side }); return; }
  if (chartCompact(useUi.getState().vp) || useBig.getState().panel === side) { sh.close(); return; }
  useBig.getState().set({ panel: side });
}

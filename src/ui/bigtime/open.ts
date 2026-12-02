// The one door to the Chart (WS3b, 2 Dec 2026): `openChart({ side, win, preset })` opens the sheet on a side column and, if asked, at a window or a preset. History's button, the bar's
// Chart button, a case's look and the Tests card all call it, so what "open the Chart at ..." means is written once.
import { useShell } from '../shell/store.ts';
import { useBig, type Panel } from './store.ts';
import type { Preset, Win } from './presets.ts';

export interface OpenChartOpts {
  /** the side column to show: the patient's story (History's list) or What to graph; left out, whatever it was */
  side?: Panel;
  /** the stay days to show */
  win?: Win;
  /** or a preset (10 s, 2 min, 1 h, Days, All): the card turns it into a window of the record it has then */
  preset?: Preset;
}

/** What opening the Chart sets in the store, apart from the sheet itself (pure, so a test can read it). */
export function openPatch(o: OpenChartOpts = {}): Partial<ReturnType<typeof useBig.getState>> {
  const p: Partial<ReturnType<typeof useBig.getState>> = {};
  if (o.side) p.panel = o.side;
  if (o.win) { p.win = [o.win[0], o.win[1]]; p.preset = null; } else if (o.preset) { p.preset = o.preset; p.win = null; }
  return p;
}

export function openChart(o: OpenChartOpts = {}): void {
  // (a phone's What to graph sheet is never raised over the chart by opening it: it is the foot button's)
  useBig.getState().set({ ...openPatch(o), raised: false });
  const sh = useShell.getState();
  if (sh.sheet !== 'timeline') sh.open('timeline');
}

/** The Chart button's press (WS5, one home): open the sheet the way it was left (Story the first time), or close it when it is up. One entry, the same on every device. */
export function toggleChart(): void {
  const sh = useShell.getState();
  if (sh.sheet === 'timeline') sh.close(); else openChart();
}

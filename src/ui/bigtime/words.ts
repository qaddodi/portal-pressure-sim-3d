// The words of the timeline chart card (docs/approved/timeline-chart.md). Plain words, no abbreviations a student must look up.
import { count } from '../text/count.ts';
/** How long a stretch of stay days is, in the words a clinician says it: "8 s", "2 min", "1 h 20 min", "3 days". */
export function spanWord(days: number): string {
  // (whole seconds first: 120 s is 120 / 86400 days and back is 119.99999..)
  const t = Math.max(0, Math.round(days * 86400));
  if (t < 60) return `${Math.max(1, t)} s`;
  if (t < 3600) { const m = Math.floor(t / 60), r = t - m * 60; return r === 0 || m >= 10 ? `${m + (m >= 10 && r >= 30 ? 1 : 0)} min` : `${m} min ${r} s`; }
  if (t < 86400) { const h = Math.floor(t / 3600), m = Math.round((t - h * 3600) / 60); return m === 0 || m === 60 ? `${h + (m === 60 ? 1 : 0)} h` : `${h} h ${m} min`; }
  return count(days < 10 ? +days.toFixed(1) : Math.round(days), 'day');
}

export const BT = {
  title: 'Chart',
  open: 'See as a chart',
  graph: 'What to graph',
  story: 'Story',
  /** a phone's switch between the Chart, the Story and What to graph (its accessible name) */
  pages: 'Chart, Story or What to graph',
  undo: 'Undo',
  redo: 'Redo',
  backTo: (name: string) => `Back to ${name}`,
  reset: 'Reset zoom',
  /** the window in words: whole days read "Days 12 to 40"; a shorter one says which day it is on and how long it is ("Day 12 · 2 min") */
  range: (a: number, b: number) => (b - a >= 1.5 ? `Days ${Math.round(a)} to ${Math.round(b)}` : `Day ${Math.floor(a + 1e-9)} · ${spanWord(b - a)}`),
  now: 'Now',
  live: 'Live',
  backToNow: 'Back to now',
  presets: 'How much time',
  /** the preset words come from presets.ts (PRESETS): 10 s, 2 min, 1 h, Days, All */
  beats: 'Beats',
  meanWord: 'Mean',
  beatsOrMean: 'Lines as beats or their mean',
  day: (d: number) => `Day ${Math.round(d)}`,
  /** What to graph's marks (owner's pick B, 10 Dec): one ticked row per group, the names it holds under it */
  marksTitle: 'On the chart',
  barsAndLines: 'bars and lines',
  medsGroup: 'Medicines',
  procGroup: 'Procedures',
  diseaseGroup: 'Disease changes',
  markRow: (name: string, on: boolean) => `${name}: ${on ? 'hide' : 'show'} on the chart`,
  caseTitle: 'From the case',
  all: 'All',
  none: 'None',
  clearAll: 'Clear all',
  usual: 'Show the usual',
  graphed: (n: number) => (n ? `${n} graphed` : 'Nothing graphed'),
  /** one sentence, never a list of words that look like buttons (10 Dec): the labs a case gives, then what happens to them */
  caseNote: (names: readonly string[]) => {
    const ws = names.map((n, i) => (n === n.toUpperCase() || i === 0 ? n : n.toLowerCase()));
    return `${ws.slice(0, -1).join(', ')} and ${ws[ws.length - 1]} aren't made by the model. When a case gives one, it's drawn as a step on the day the blood was drawn.`;
  },
  noLines: 'Nothing graphed',
  noLinesHint: 'Pick the lines you want to follow.',
  empty: 'Nothing to draw yet.',
  emptyHint: ' Move the clock on and the lines draw here.',
  route: 'Route',
  stent: 'Stent',
  tipsRoute: 'Right portal vein to right hepatic vein',
  shortHint: 'Only today is recorded. Move the clock on and the lines draw here.',
} as const;

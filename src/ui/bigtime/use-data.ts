// The timeline chart's data as the page has it now: the record's days and History's entries. It re-reads when the days or History change, and every TICK_MS while the card is open (a run that goes
// on adds its newest day in place: the record raises no flag for that).
import { useEffect, useMemo, useState } from 'react';
import { clock } from '../../clock/frame.ts';
import { record } from '../tests/feed.ts';
import { timeline, getInterventionLabels } from '../timeline/index.ts';
import { useTimeline } from '../timeline/store.ts';
import { useHidden } from '../tests/hidden.ts';
import { buildData, type Data } from './data.ts';
import { chartRecord } from '../record/index.ts';
import { entryInOf, type EntryIn } from './marks.ts';
import { MIN_WIN } from './presets.ts';

export const TICK_MS = 250;

/** History's entries as the chart reads them: what was done up to the moment the model is at (later entries kept ahead by Undo are not yet) */
export function entriesNow(): EntryIn[] {
  const es = timeline.entries();
  return es.filter((_, i) => !timeline.isFuture(i)).map(entryInOf);
}

/**
 * The run the Chart can show, in stay days: what is recorded and nothing else. The day points' span, widened to what the record keeps
 * (so "Now" ends at the live edge, `chartRecord.head()`, and a 10 s window can reach it). One day point and nothing finer is a run of the point's
 * own width, never more; a run is at least 2 s wide (the narrowest window) and, with nothing kept but the point, a day.
 * (Root cause of "it zooms into empty space", 2 Dec: with one day recorded this was made a 30-day run, so every clamp, every zoom and "All" were on 30 days of nothing.)
 */
export function fullOf(days: readonly [number, number], span: readonly [number, number] | null, head: number | null): [number, number] {
  const a = span ? Math.min(days[0], span[0]) : days[0];
  const b = span ? Math.max(days[1], span[1], head ?? -Infinity) : days[1];
  if (b - a >= MIN_WIN) return [a, b];
  return [a, a + (span ? MIN_WIN : 1)];
}

/** The data with the bedside record laid in: the run reaches what the record keeps, and "only today is recorded" is said only while there is nothing to draw a line from
 *  (3 Dec audit #18: the hint stood over 45 s of bedside lines, because it read the day points alone) */
export function withRecord<D extends Pick<Data, 'empty' | 'short' | 'full'>>(d: D, span: readonly [number, number] | null, head: number | null): D {
  return d.empty ? d : { ...d, full: fullOf(d.full, span, head), short: d.short && !(span && span[1] > span[0]) };
}

export function useBigData(on: boolean): Data {
  const rev = useTimeline((s) => s.rev), hidden = useHidden();
  const [tick, setTick] = useState(0);
  useEffect(() => { if (!on) return; const id = clock.every(() => setTick((n) => n + 1), TICK_MS, 'bigtime-data'); return () => clock.cancel(id); }, [on]);
  // The tick only looks again; what is drawn is made anew when the days or History changed, or today's point moved (its readings are the signature).
  const last = record.days[record.days.length - 1];
  const sig = `${on}|${rev}|${record.daysVer}|${chartRecord.version}|${last ? `${last.day}:${Object.values(last.v).map((v) => Math.round(v * 10)).join(',')}` : ''}`;
  void tick;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => {
    const d = buildData({ calm: record.calm, entries: entriesNow(), labelsOf: getInterventionLabels(), hidden });
    // (the model's own readings at the head: the day record's newest point, rewritten by every frame; a line's end and What to graph say them at now, as the header and the dock do)
    const head = chartRecord.head(), now = last ? { at: head ?? last.day, v: { ...last.v } } : null;
    return { ...withRecord(d, chartRecord.span(), head), now };
  }, [sig, hidden]);
}

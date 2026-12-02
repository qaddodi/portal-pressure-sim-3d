// The record's reader as the Chart sees it: the shared contract (src/ui/record/types.ts, WS2), re-exported so the Chart's files import one place.
import type { RecordReader } from '../record/types.ts';
export type { StayDays, TraceKey, Visit, Band, SlowSeries, RecordReader } from '../record/types.ts';
/** the part of the reader a frame draws from */
export type RecordSource = Pick<RecordReader, 'visits' | 'band' | 'slow'> & Partial<Pick<RecordReader, 'beats' | 'hr'>>;

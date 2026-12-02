// The page's one record of the stay. (First push: the empty reader, so the Chart's threads can import the real name; the tiers fill it in the next push.)
import type { RecordReader, Band } from './types.ts';

const EMPTY: Band = { x: new Float64Array(0), lo: new Float32Array(0), hi: new Float32Array(0), mean: new Float32Array(0), n: 0, bin: 0 };
export const chartRecord: RecordReader = {
  version: 0,
  span: () => null,
  head: () => null,
  visits: () => [],
  band: () => EMPTY,
  slow: () => null,
  futureFrom: () => null,
};

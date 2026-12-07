import { Chart, type ChartCtx } from '../Chart.tsx';
import { rankedFrame } from './frame.ts';
import { rankedRows, rankedWords } from './model.ts';
import type { PlanePoint } from '../plane/model.ts';
import '../charts.css';

/** A summary of treatments, ranked (visual: 'ranked'): each patient the slide's `of` lists as a ring where it started and a dot where it is now, the lowest dot first. */
export function RankedCard({ points }: { points: readonly PlanePoint[] }) {
  const rows = rankedRows(points);
  return (
    <div className="pz-ranked">
      <Chart tag="chart:ranked" deps={[JSON.stringify(rows)]} label={rankedWords(rows)} build={(c: ChartCtx) => rankedFrame(rows, c)} />
    </div>
  );
}

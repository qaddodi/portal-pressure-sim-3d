import { useContext } from 'react';
import { Chart, ChartEnv } from '../Chart.tsx';
import { useProc } from '../../deck/procs-state.ts';
import { wordsAhead } from '../../deck/step-words.ts';
import { pendingFrame } from '../fit.ts';
import { flowLabel, flowsheetFrame, type FlowSpec } from './flowsheet.ts';
import '../charts.css';

type Props = FlowSpec & { slide: { lineAhead?: string; aheadUntil?: number }; stepKey: string };

/** The vital-sign flowsheet on a slide's data card. It draws the slide's own settled states, so it is still: nothing on it runs with the model. */
export function FlowsheetCard({ moments, now: reached, target, later, room, slide, stepKey }: Props) {
  // (a slide that plays a procedure keeps its result's column back until the figure shows it, as its words do; paper has the result)
  const step = useProc((p) => (p.key === stepKey ? p.at : null)) ?? -1, onPaper = !!useContext(ChartEnv)?.print;
  const held = !onPaper && wordsAhead(slide, step), now = held ? Math.max(0, reached - 1) : reached;
  const key = moments.map((m) => (m.fp ? `${m.fp.hr}/${m.fp.sbp}/${m.fp.dbp}/${m.fp.hb}/${m.fp.hbTo}` : '-')).join('|');
  const spec: FlowSpec = { moments, now, target, later, room };
  const label = flowLabel(spec);
  return (
    <div className="pz-vitals">
      <Chart
        tag="chart:flowsheet" memo="flowsheet" label={label} deps={[key, now, target, later, room]}
        build={(c) => (moments[now]?.fp ? flowsheetFrame(spec, c) : pendingFrame('flowsheet', c.w, 220, label))}
      />
    </div>
  );
}

import { useContext, useRef } from 'react';
import { Chart, ChartEnv } from '../Chart.tsx';
import { useProc } from '../../deck/procs-state.ts';
import { wordsAhead } from '../../deck/step-words.ts';
import { procOver } from '../../cards/proc-gate.ts';
import { pendingFrame } from '../fit.ts';
import { flowLabel, flowsheetFrame, type FlowSpec } from './flowsheet.ts';
import '../charts.css';

type Props = FlowSpec & { slide: { lineAhead?: string; aheadUntil?: number; procedure?: unknown }; stepKey: string };

/** The flowsheet on a slide's data card. It draws the slide's own settled states, so it is still: nothing on it runs with the model. */
export function FlowsheetCard({ moments, now: reached, pressures, target, later, room, slide, stepKey }: Props) {
  // (a slide that plays a procedure keeps its result's column back until the figure shows it, as its words do; paper has the result)
  const step = useProc((p) => (p.key === stepKey ? p.at : null)) ?? -1, onPaper = !!useContext(ChartEnv)?.print;
  // (with no words held, the column waits for the procedure to be done; once shown it stays while the card leaves)
  const over = useProc((p) => !slide.procedure || !!slide.lineAhead || procOver(p, stepKey)), shown = useRef('');
  if (over) shown.current = stepKey;
  const held = !onPaper && (wordsAhead(slide, step) || shown.current !== stepKey), now = held ? Math.max(0, reached - 1) : reached;
  const key = moments.map((m) => (m.fp ? `${m.fp.hr}/${m.fp.sbp}/${m.fp.dbp}/${m.fp.hb}/${m.fp.hbTo}/${m.fp.pv}/${m.fp.whvp}/${m.fp.fhvp}` : '-')).join('|');
  const spec: FlowSpec = { moments, now, pressures, target, later, room };
  const label = flowLabel(spec);
  return (
    <div className="pz-vitals">
      <Chart
        tag="chart:flowsheet" memo="flowsheet" label={label} deps={[key, now, pressures, target, later, room]}
        build={(c) => (moments[now]?.fp ? flowsheetFrame(spec, c) : pendingFrame('flowsheet', c.w, 220, label))}
      />
    </div>
  );
}

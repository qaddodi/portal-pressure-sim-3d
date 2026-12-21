// The Chart with no line chosen: words and one action in the plot's place, no axis until there is a line (pick 6:1, docs/approved/timeline-chart.md).
import { Fade } from '../fade.tsx';
import { Button } from '../surface/Button.tsx';
import { BT } from './words.ts';

/** `on` while nothing is graphed; `action` is off where What to graph is already beside the chart */
export function ChartEmpty({ on, action, onGraph }: { on: boolean; action: boolean; onGraph: () => void }) {
  return (
    <div className="bt-none" data-on={on || undefined} inert={!on}>
      <p><b>{BT.noLines}</b>{BT.noLinesHint}</p>
      <Fade on={action} as="span"><Button kind="text" onClick={onGraph}>{BT.graph}</Button></Fade>
    </div>
  );
}

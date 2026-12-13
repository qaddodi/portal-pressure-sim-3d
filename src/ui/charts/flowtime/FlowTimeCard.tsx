import { useContext, useEffect, useMemo, useRef } from 'react';
import { clock, DOM } from '../../../clock/frame.ts';
import { Chart, type ChartCtx } from '../Chart.tsx';
import { pendingFrame } from '../fit.ts';
import type { ChartPainter } from '../painter.ts';
import { headStep, HEAD_DT0 } from '../plot/follow.ts';
import { MEAL_LINES, flowTimeSeries, type FlowRef, type FlowView, type Trail } from './model.ts';
import { flowTimeFrame, flowTimeLabel, minuteOf } from './frame.ts';
import { flowTimeFit } from './model.ts';
import { ToolRoom } from '../../talk/tool-room.ts';
import { useUi } from '../../ui-store.ts';
import { layoutOf } from '../../layout/rules2d.ts';
import '../charts.css';

/** Two readings over a time-lapse (or around a meal). k (0 to 1) is how far along the time-lapse it is: the heads glide after it, never jump. A new trail dissolves in over the old chart. */
export function FlowTimeCard({ trail, k = 1, lines = MEAL_LINES, clock: ck = 'meal', given = null, view = null, rx = [], height, refs = [], ghost = null, stented = false }: {
  /** a stent is in (the slide's own state): the gradient line is the PSG */
  stented?: boolean; trail: Trail | null | undefined; k?: number;
  /** another patient's trail of the same lines, drawn whole and dotted under these (the After a meal card's healthy adult) */
  ghost?: Trail | null; lines?: readonly string[]; clock?: 'meal' | 'days'; given?: Record<string, number> | null; view?: FlowView | null; rx?: readonly string[]; height?: number;
  /** reference ticks (model.ts refsOf) */
  refs?: readonly FlowRef[] }) {
  const key = JSON.stringify([ck, lines, given, view, trail?.[0], trail?.at(-1), trail?.length, ghost?.[0], ghost?.at(-1), ghost?.length]);
  const ser = useMemo(() => flowTimeSeries(trail, ck, lines, given, view, ghost), [key]);  // eslint-disable-line react-hooks/exhaustive-deps
  const painter = useRef<ChartPainter | null>(null);
  const ctx = useRef<ChartCtx | null>(null);
  const shown = useRef(0), seen = useRef<unknown>(null);
  // The height the card leaves the picture (2D fitFlowTime's --ft-room), and a phone's one height for it (2D `.pz.stack.stack .pz-flowtime`, 144 px): the chart is drawn no taller, and its box is as tall as it (charts.css),
  // so it can never stand past the card's foot (Mohammad, 21 Nov: the lower values and the last point cut off).
  const room = useContext(ToolRoom), vp = useUi((s) => s.vp), lay = layoutOf(vp.w, vp.h), cap = lay === 'stack' || lay === 'tab' ? 144 : 0;
  const spec = { ser: ser!, clock: ck, keys: lines, rx, height, room, cap, refs, stented };
  const specRef = useRef(spec);
  specRef.current = spec;
  if (ser && seen.current !== ser) { seen.current = ser; shown.current = minuteOf(ser, k); }
  const goal = ser ? minuteOf(ser, k) : 0;

  useEffect(() => {
    if (!ser) return;
    const span = ser.ax.end - ser.ax.from;
    const draw = () => { if (ctx.current) painter.current?.show(flowTimeFrame(specRef.current, shown.current, ctx.current).frame, false); };
    if (Math.abs(goal - shown.current) < 0.001 * span) { shown.current = goal; draw(); return; }
    const hold = clock.hold('chart:flowtime', DOM);
    let first = true;
    const off = clock.on('tween', (fi) => {
      shown.current = headStep(shown.current, goal, first ? HEAD_DT0 : fi.motionDt / 1000); first = false;
      if (Math.abs(goal - shown.current) < 0.001 * span) shown.current = goal;
      draw();
      if (shown.current === goal) { off(); hold.release(); }
    }, 0, { name: 'FlowTimeCard' });
    return () => { off(); hold.release(); };
  }, [goal, ser]);  // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="pz-flowtime">
      <Chart
        tag="chart:flowtime" painter={painter} memo={`flowtime|${ck}`} deps={[ser, rx.join(), height, room, cap, JSON.stringify(refs)]}
        label={ser ? flowTimeLabel(ser, lines, ck, undefined, stented) : 'Readings over time'}
        build={(c) => {
          ctx.current = c;
          if (ser) return flowTimeFrame(spec, shown.current, c).frame;
          const band = rx.length ? 1.4 + 0.32 * rx.length : 0;
          return pendingFrame(`flowtime|${ck}`, c.w, height ?? flowTimeFit(Math.max(160, c.w), c.type.sm, lines, band, room, cap), '', c);
        }}
      />
    </div>
  );
}

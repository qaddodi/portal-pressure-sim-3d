import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useUi } from '../../ui-store.ts';
import { centredBox } from '../../layout/plan.ts';
import { observeThenFit } from '../../layout/fit-later.ts';
import { readRect, readStyle } from '../../layout-snap.ts';
import { carrierZoomOf, scaleOf } from '../fit.ts';
import { Chart } from '../Chart.tsx';
import { engine } from '../../../engine/index.ts';
import { allPatientsFrame } from './frame.ts';
import { bakedSeries, cohortSeries, type Run } from './data.ts';
import { allPatientsWords, type DeckLike, type Series } from './model.ts';
import '../charts.css';

/** The engine's own run: the worker's 'sequence' (what the original ctx.run is). */
// lint-ok unsafe-cast: the line is unchanged but for `export` (the capture's prepare step asks with the same run, so its kept answers are the card's)
export const engineRun: Run = (steps) => engine().sequence(steps) as unknown as ReturnType<Run>;

/** The height the chart may take in its card (px; 0: none known, on paper), from what stands round it: the panel's room less the title and words. The chart's own height is never in it,
 *  so it settles in one step. A card that cannot give the chart its natural height gets a lower plot, never smaller words (17 Dec). */
function useChartRoom(host: RefObject<HTMLDivElement | null>): number {
  const [room, setRoom] = useState(0);
  const vp = useUi((s) => s.vp);
  useLayoutEffect(() => {
    const el = host.current, inner = el?.closest<HTMLElement>('.dk-in'), card = el?.closest<HTMLElement>('.dk-card[data-card="visual"]');
    if (!el || !inner || !card) { setRoom(0); return; }
    const measure = () => {
      const cs = readStyle(card), k = scaleOf(inner) * carrierZoomOf(inner);
      const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0), other = (readRect(inner).height - readRect(el).height) / k;
      const r = Math.floor(centredBox(vp, 'panel', 'allpatients').maxH - pad - 2 - other);
      setRoom(r > 0 ? r : 0);
    };
    measure();
    return observeThenFit([inner], measure);
  }, [host, vp.w, vp.h]);
  return room;
}

/** All four patients on one chart (original visual: 'allpatients'): the HVPG over two years with the CSPH line and the key.
 *  slide: the slide with its `cohort` and `chartFoot`; deck: the deck it is in (the cohort names its slides); ser: the numbers when the caller already has them
 *  (a specimen, a test); run: how to ask the model (the engine's by default). Until the numbers are there the frame shows alone and the lines come in over it. */
export function AllPatientsCard({ slide, deck, ser: given, run = engineRun }: { slide: { id: string; cohort?: unknown; chartFoot?: unknown }; deck: DeckLike & { id?: string }; ser?: Series | null; run?: Run }) {
  const [got, setGot] = useState<Series | null>(null);
  const baked = useMemo(() => bakedSeries(slide, deck), [slide, deck]);   // (worked out at build time: the first drawing has it)
  useEffect(() => {
    if (given !== undefined || baked) return;
    let live = true;
    const p = cohortSeries(slide, deck, run);
    p?.then((s) => { if (live && s) setGot(s); }, () => undefined);
    return () => { live = false; };
  }, [slide, deck, given, run, baked]);
  const ser = given !== undefined ? given : baked ?? got;
  const foot = useMemo(() => [slide.chartFoot ?? []].flat().filter((t): t is string => typeof t === 'string'), [slide.chartFoot]);
  const key = ser ? ser.map((p) => p.pts.map((q) => q.hvpg.toFixed(1)).join()).join('|') : '';
  const host = useRef<HTMLDivElement>(null), room = useChartRoom(host);
  return (
    <div className="pz-allpatients" ref={host}>
      <Chart tag="chart:allpatients" deps={[key, foot.join('\n'), room]} label={allPatientsWords(ser)} build={(c) => allPatientsFrame(ser, foot, c, room).frame} />
    </div>
  );
}

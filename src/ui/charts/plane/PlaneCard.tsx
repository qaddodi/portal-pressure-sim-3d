import { useEffect, useMemo, useRef } from 'react';
import { Chart, type ChartCtx } from '../Chart.tsx';
import type { ChartPainter } from '../painter.ts';
import { clock, DOM } from '../../../clock/frame.ts';
import { fadeMoving, useBeforeFade, type BeforeFade } from '../before-fade.ts';
import { planeFrame } from './frame.ts';
import { planeCtx, planeOf, planeWords, summaryHeight, toolPlane, type Fp, type PlanePoint, type PlaneSpec, type Stop, type WalkState } from './model.ts';
import { useUi } from '../../ui-store.ts';
import { layoutOf } from '../../layout/rules2d.ts';
import { pzhOf } from '../../layout/plan.ts';
import '../charts.css';

export interface PlaneCardProps {
  /** the plane: a named one ('csph', 'hvpg-ppg', 'flow-ppg') or the deck's own { x, y, zones, boxes, cuts, … } (the slide's `plane`). The data card (`ring`) with none reads the CSPH plane. */
  plane?: PlaneSpec;
  /** a summary (visual: 'plane'): one point for each patient the slide's `of` lists, with its name (loadPoints) */
  points?: readonly PlanePoint[];
  /** the data card (tool: { kind: 'plane' }): the slide's case, its fingerprint as the tiles print it; null while it is not worked out. Passing it, even null, makes this the card. */
  ring?: Fp | null;
  /** the data card's trail: the slides the patient stood at before this one (trailStops) */
  stops?: readonly Stop[];
  /** the room the card leaves the chart, px (the guideline look's graph is never taller than it less its key and reading) */
  room?: number;
  /** the plot's height, px; the default is the 2D one at this width */
  height?: number;
  /** a widget card: stands at the tallest the reading can need (rec 75) */
  reserve?: boolean;
  /** the trail's fade (a live card's last change: the Pressure card's own fade, one source, rec 83, before-fade.ts); absent: the trail stands at full */
  stopsFade?: BeforeFade | null;
}

/** Two readings on one plane with a guideline's zones. A summary draws the slide's patients as named points; the data card draws the slide's own case as a dot that moves to each new reading, the trail of the slides before it, and the case's reading under the plot. */
export function PlaneCard({ plane, points, ring, stops, room, height, reserve = false, stopsFade = null }: PlaneCardProps) {
  const card = ring !== undefined;
  const pl = useMemo(() => (card ? toolPlane({ plane }) : planeOf(plane)), [card, JSON.stringify(plane ?? null)]);  // eslint-disable-line react-hooks/exhaustive-deps
  // the dot's way: kept between frames, started again when the trail or the plane changes
  const walk = useRef<WalkState & { key: string }>({ walk: [], armed: false, key: '' });
  const skey = JSON.stringify([plane ?? null, stops ?? null]);
  if (walk.current.key !== skey) walk.current = { walk: [], armed: false, key: skey };
  // where the dot was: the zones' words keep clear of its way
  const seen = useRef<{ cur: Fp | null; was: Fp | null; k: string }>({ cur: null, was: null, k: '' });
  const rk = JSON.stringify(ring ?? null);
  if (seen.current.k !== rk) seen.current = { was: seen.current.cur, cur: ring ?? null, k: rk };
  const vp = useUi((s) => s.vp);
  // (the trail's fade: drawn frame by frame while it eases, from the same opacity the Pressure card's Before line reads)
  const painter = useRef<ChartPainter | null>(null), last = useRef<((now: number) => void) | null>(null), loop = useRef<{ off(): void; hold: { release(): void } } | null>(null);
  const fadeRef = useRef(stopsFade);
  fadeRef.current = stopsFade;
  const stop = () => { loop.current?.off(); loop.current?.hold.release(); loop.current = null; };
  const kick = () => {
    if (loop.current || !last.current) return;
    const h = clock.hold('chart:plane-fade', DOM);
    const off = clock.on('tween', (fi) => { last.current?.(fi.time); if (!fadeMoving(fadeRef.current, fi.time)) stop(); });
    loop.current = { off, hold: h };
  };
  useBeforeFade(stopsFade, kick);
  useEffect(() => stop, []);  // eslint-disable-line react-hooks/exhaustive-deps
  if (!pl) return null;
  // (where Baveno VIII's stiffness rules do not apply to the case, a congested or a vascular liver, the card says so: one source with the bar and the FibroScan card, charts/stiff/context.ts)
  const ctx = card ? planeCtx(pl, ring) : null;
  // a summary on a wide screen is 2D's plot height (the window's, not the width's); the data card and a phone keep theirs
  const own = height ?? (card ? undefined : summaryHeight(pl, layoutOf(vp.w, vp.h), pzhOf(vp)));
  const key = JSON.stringify([plane ?? null, points ?? null, ring ?? null, stops ?? null, room ?? null, own ?? null, ctx, reserve]);
  return (
    <div className="pz-plane">
      <Chart tag="chart:plane" deps={[key, stopsFade]} painter={painter} label={planeWords(pl, (points ?? []).map((p) => ({ f: p.f, name: p.name })), ring, ctx)}
        build={(c: ChartCtx) => {
          const at = (now: number) => planeFrame({
            plane: pl, points, ring, ctx, card, stops, room, reserve, height: own, ringWas: seen.current.was, walk: card ? walk.current : undefined, trailA: fadeRef.current?.a(now),
          }, c).frame;
          last.current = stopsFade ? (now) => painter.current?.show(at(now), false) : null;
          return at(clock.now());
        }} />
    </div>
  );
}

// Tests > Pressure > Along the circuit (Mohammad, 3 Dec 2026: D, then the vessel band R2a with outline O1, docs/approved/tests-pressure-chart.md): the slide card's Gut to Heart chart
// with the HVPG and PPG brackets inside the plot, no red block, under a vessel band in the same panel, and one line of note above. The numbers follow the model on the slide card's
// own motion (glide.ts): each new state is aimed at, and the shown numbers, the vessel's colours and the brackets ease to it frame by frame.
// A box too short for the slide card's chart (a paired pane) keeps the 2D copy's compact chart (model.ts), which also writes the words a screen reader gets.
import { useEffect, useRef, useState } from 'react';
import { clock, DOM } from '../../../clock/frame.ts';
import { latest, onFrame, patient, useEngine } from '../../../engine/index.ts';
import { Chart, type ChartCtx } from '../../charts/Chart.tsx';
import type { ChartPainter } from '../../charts/painter.ts';
import type { Frame } from '../../charts/scene.ts';
import { useCompare } from '../../compare/store.ts';
import { profileLabel } from '../copied/instrument-aria.copied.js';
import { NOTE, LEGEND } from './copied/consts.copied.js';
import { bracketSummary, itemsOf, newLock, profileFrame, type ProfileInput } from './model.ts';
import type { PaneProps } from '../TestsLayer.tsx';
import { metricsOf } from '../frame.ts';
import { hiddenNow, useHidden, HV_BLOCKED, HV_STENTED } from '../hidden.ts';
import { Cv, useCv, usePaneHost } from '../Cv.tsx';
import { spansNow } from './spans.ts';
import { fpFromFrame, profileInputs } from '../../charts/profile/data.ts';
import { fitType, type Fp, type ProfilePlan } from '../../charts/profile/model.ts';
import { ProfileMotion } from '../../charts/profile/glide.ts';
import { planInside, rowsOf, vesselFrame, bandHeight } from '../../charts/profile/inside.ts';

type M = Record<string, number | undefined>;

/** A frame's inputs: the shown pressures (the beat-filtered ones where the frame has them), its metrics, the healthy reference and the pinned moment. */
export function inputOf(hidden: ReadonlySet<string> | null = hiddenNow()): ProfileInput | null {
  const f = latest.frame;
  if (!f) return null;
  const snap = useCompare.getState().snap;
  return { P: f.Pf || f.P, metrics: metricsOf(f) as M, healthy: patient.reference?.P ?? null, snap: snap?.P ?? null, hidden };
}
/** What the chart prints, as one string: a new frame aims the chart again only when a digit it prints (0.1 mmHg) or the compared moment changes. */
const keyOf = (i: ProfileInput): string => {
  let s = '';
  for (let k = 0; k < i.P.length; k++) s += `${Math.round(i.P[k]! * 10)},`;
  const m = i.metrics ?? {};
  const hid = ['trueHVPG', 'pv', HV_BLOCKED, HV_STENTED].map((k) => (i.hidden?.has(k) ? 1 : 0)).join('');
  return `${s}|${m.whvp?.toFixed?.(1)}|${m.fhvp?.toFixed?.(1)}|${m.pv?.toFixed?.(1)}|${m.ivc?.toFixed?.(1)}|${i.healthy ? 1 : 0}|${hid}|${i.snap ? i.snap[0] : ''}`;
};

/** The note over the chart: the 2D note's first two sentences (the brackets now stand in the plot, named). */
export const NOTE_LINE = NOTE.split(/(?<=\.)\s+/).slice(0, 2).join(' ');
/** The compared moment's name on its line. */
const SNAP_NAME = LEGEND[2]!;
/** The chart's three lines as the slide card reads them: now (the live frame), healthy (the reference) and the compared moment. */
function inputsNow(hidden: ReadonlySet<string> | null) {
  const f = latest.frame;
  if (!f) return null;
  const ref = patient.reference?.P, snap = useCompare.getState().snap?.P;
  return profileInputs(fpFromFrame(f), ref ? ({ at: { P: ref } } as Fp) : null, snap ? ({ at: { P: snap } } as Fp) : null);
}

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function ProfilePane({ plot }: PaneProps) {
  // the chart takes the height the 2D stylesheet gives its box (.dock-pane[data-pane="profile"] .chart-box), read by an observer (Cv.tsx)
  const h0 = Math.max(150, Math.round(plot)), cv = useCv(h0), h = cv.h, host = usePaneHost();
  const painter = useRef<ChartPainter | null>(null), ctx = useRef<ChartCtx | null>(null);
  const lock = useRef(newLock());
  const motion = useRef<ProfileMotion | null>(null);
  if (!motion.current) motion.current = new ProfileMotion();
  const plan = useRef<{ p: ProfilePlan; band: number } | null>(null), planKey = useRef('');
  const loop = useRef<{ off(): void; hold: { release(): void } } | null>(null);
  const last = useRef('');
  const snap = useCompare((s) => s.snap);
  const [label, setLabel] = useState('');
  useEngine((s) => s.presetId);
  useHidden();

  const frameNow = (c: ChartCtx, now: number): Frame | null => {
    const pl = plan.current, v = motion.current!.view(now);
    return pl && v ? vesselFrame(pl.p, v, c, pl.band) : null;
  };
  const stop = () => { loop.current?.off(); loop.current?.hold.release(); loop.current = null; };
  const kick = () => {
    if (loop.current) return;
    const m = motion.current!, hold = clock.hold('profile', DOM);
    const off = clock.on('tween', (fi) => {
      const busy = m.tick(fi.time);
      const c = ctx.current, fr = c ? frameNow(c, fi.time) : null;
      if (fr) painter.current?.show(fr, false);
      if (!busy) stop();
    });
    loop.current = { off, hold };
  };
  /** Aim the chart at the model as it stands now: the slide card's chart with the band where the box holds both, the chart alone where it holds that, else the 2D copy's compact chart. */
  const aim = (c: ChartCtx): { frame: Frame; still: boolean } => {
    const hidden = hiddenNow(), inp = inputsNow(hidden), old = inputOf(hidden);
    if (old) last.current = keyOf(old);
    if (!inp) { plan.current = null; planKey.current = ''; return { frame: { w: c.w, h, shapes: [], label: 'Pressure profile' }, still: true }; }
    const spans = spansNow(hidden), f0 = Math.max(12, c.type.sm), m = motion.current!, now = clock.now();
    m.reduce = reduced() || !!c.still;
    let band = bandHeight(c.w, h), f = fitType(c.w, h - band, f0);
    const key = [c.w, h, spans.map(([k, n]) => k + n).join(), inp.goal.v.join(), inp.goal.hvpg, inp.goal.ppg, inp.goal.top, inp.hl?.v.join() ?? '', inp.bf?.v.join() ?? ''].join('|');
    if (key !== planKey.current) {
      const prev = plan.current && plan.current.p.w === c.w ? rowsOf(plan.current.p) : null;
      let p = planInside(c.w, h - band, f, inp.goal, inp.hl, inp.bf, spans, SNAP_NAME, prev);
      // (no room for the band and the chart: the chart alone; no room for that either: the compact chart)
      if (!p) { band = 0; f = fitType(c.w, h, f0); p = planInside(c.w, h, f, inp.goal, inp.hl, inp.bf, spans, SNAP_NAME, prev); }
      if (!p || !old) { plan.current = null; planKey.current = ''; stop(); return { frame: old ? profileFrame(old, { w: c.w, h, pal: c.pal }, lock.current).frame : { w: c.w, h, shapes: [], label: '' }, still: false }; }
      planKey.current = key;
      plan.current = { p, band };
      m.aim(inp.goal, p, now);
      m.tick(now);
      kick();
    }
    return { frame: frameNow(c, now)!, still: true };
  };

  // a new model frame aims the chart when what it prints changed; the label for a screen reader is rewritten once a second
  useEffect(() => {
    let spoke = 0;
    const off = onFrame(() => {
      const inp = inputOf();
      if (!inp) return;
      if (keyOf(inp) !== last.current) {
        const c = ctx.current;
        if (c) { const r = aim(c); if (!r.still || !loop.current) painter.current?.show(r.frame, !r.still); }
        clock.invalidate('profile', DOM);
      }
      const now = clock.now();
      if (now - spoke > 1000) { spoke = now; const items = profileLabel(itemsOf(inp), !!inp.hidden?.has('pv')) + (!inp.hidden?.has('pv') ? bracketSummary(inp) : ''); setLabel((o) => (o === items ? o : items)); }
    });
    return () => { off(); stop(); };
  }, [h]);  // eslint-disable-line react-hooks/exhaustive-deps

  const aria = label || 'Pressure profile along the selected path';
  return (
    <div className={host.view} data-pane="profile">
      <div className="chart-box" style={host.box(h0)}>
        <Cv at={cv.ref}><Chart tag="profile" glide={false} painter={painter} deps={[h, snap]} label={aria}
          build={(c) => {
            ctx.current = c;
            planKey.current = '';
            const r = aim(c);
            return { ...r.frame, label: aria };
          }} /></Cv>
      </div>
      <div className="chart-side">
        <div className="sub">{NOTE_LINE}</div>
      </div>
    </div>
  );
}

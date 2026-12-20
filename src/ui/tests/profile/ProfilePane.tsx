// Tests > Pressure > Along the circuit (Mohammad, 3 Dec 2026: D, then the subway band, round 12 V1, docs/approved/tests-pressure-chart.md): the slide card's Gut to Heart chart,
// no red block, with the HVPG, EUS-PPG and PPG brackets between the plot and the x axis and the subway strip under the names (his "1", 4 Dec),
// one panel, and one line of note above. The numbers follow the model on the slide card's
// own motion (glide.ts): each new state is aimed at, and the shown numbers, the vessel's colours and the brackets ease to it frame by frame.
// A box too short for the slide card's chart (a paired pane) keeps the copy's compact chart (model.ts), which also writes the words a screen reader gets.
import { useEffect, useRef, useState } from 'react';
import { clock, DOM } from '../../../clock/frame.ts';
import { latest, onFrame, patient, useEngine } from '../../../engine/index.ts';
import { Chart, type ChartCtx } from '../../charts/Chart.tsx';
import type { ChartPainter } from '../../charts/painter.ts';
import type { Frame } from '../../charts/scene.ts';
import { useCompare } from '../../compare/store.ts';
import { profileLabel } from '../kit/instrument-aria.js';
import { NOTE, LEGEND } from './kit/consts.js';
import { bracketSummary, itemsOf, newLock, profileFrame, type ProfileInput } from './model.ts';
import type { PaneProps } from '../TestsLayer.tsx';
import { metricsOf } from '../frame.ts';
import { hiddenNow, useHidden, HV_BLOCKED, HV_STENTED, EUS_BLOCKED } from '../hidden.ts';
import { Cv, useCv, usePaneHost } from '../Cv.tsx';
import { spansNow } from './spans.ts';
import { fpFromFrame, profileInputs } from '../../charts/profile/data.ts';
import { fitType, type Fp, type ProfilePlan } from '../../charts/profile/model.ts';
import { ProfileMotion, restView } from '../../charts/profile/glide.ts';
import { eusNote } from './eus-line.ts';
import { geoKey, valueSig } from './target.ts';
import { planInside, planBelow, belowFrame } from '../../charts/profile/inside.ts';
import { profileFrame as chartFrame } from '../../charts/profile/frame.ts';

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
  const hid = ['trueHVPG', 'pv', HV_BLOCKED, HV_STENTED, EUS_BLOCKED].map((k) => (i.hidden?.has(k) ? 1 : 0)).join('');
  return `${s}|${m.whvp?.toFixed?.(1)}|${m.fhvp?.toFixed?.(1)}|${m.pv?.toFixed?.(1)}|${m.ivc?.toFixed?.(1)}|${i.healthy ? 1 : 0}|${hid}|${i.snap ? i.snap[0] : ''}`;
};

/** The note over the chart: the note's first two sentences (the brackets now stand in the plot, named). */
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


export function ProfilePane({ plot }: PaneProps) {
  // the chart takes the height the stylesheet gives its box (.dock-pane[data-pane="profile"] .chart-box), read by an observer (Cv.tsx)
  const h0 = Math.max(150, Math.round(plot)), cv = useCv(h0), h = cv.h, host = usePaneHost();
  const painter = useRef<ChartPainter | null>(null), ctx = useRef<ChartCtx | null>(null);
  const lock = useRef(newLock());
  const motion = useRef<ProfileMotion | null>(null);
  if (!motion.current) motion.current = new ProfileMotion();
  const plan = useRef<{ p: ProfilePlan; below: boolean } | null>(null), planKey = useRef(''), sigKey = useRef(''), told = useRef('');
  const line = useRef<HTMLSpanElement>(null);
  const [rev, setRev] = useState(0);
  const loop = useRef<{ off(): void; hold: { release(): void } } | null>(null);
  const last = useRef('');
  const snap = useCompare((s) => s.snap);
  const [label, setLabel] = useState('');
  useEngine((s) => s.presetId);
  useHidden();

  const frameAt = (c: ChartCtx, v: NonNullable<ReturnType<ProfileMotion['view']>>): Frame => {
    const pl = plan.current!;
    return pl.below ? belowFrame(pl.p, v, c) : chartFrame(pl.p, { ...v, blk: v.blk.map(() => 0), pills: null, pillA: 0 }, c);
  };
  const frameNow = (c: ChartCtx, now: number): Frame | null => {
    const v = motion.current!.view(now);
    return plan.current && v ? frameAt(c, v) : null;
  };
  /** The chart at rest on its target: what the hidden table is read from, so a screen reader hears the numbers the chart is aimed at, never a frame mid-glide. */
  const frameRest = (c: ChartCtx): Frame | null => (plan.current ? frameAt(c, restView(plan.current.p)) : null);
  const stop = () => { loop.current?.off(); loop.current?.hold.release(); loop.current = null; };
  const kick = () => {
    if (loop.current) return;
    const m = motion.current!, hold = clock.hold('profile', DOM);
    const off = clock.on('tween', (fi) => {
      const busy = m.tick(fi.time);
      const c = ctx.current, fr = c ? frameNow(c, fi.time) : null;
      if (fr) painter.current?.show(fr, false);
      if (!busy) stop();
    }, 0, { name: 'ProfilePane' });
    loop.current = { off, hold };
  };
  /** Aim the chart at the model as it stands now: the slide card's chart with the band where the box holds both, the chart alone where it holds that, else the copy's compact chart. */
  const aim = (c: ChartCtx): { frame: Frame; still: boolean } => {
    const hidden = hiddenNow(), inp = inputsNow(hidden), old = inputOf(hidden);
    if (old) last.current = keyOf(old);
    if (!inp) { plan.current = null; planKey.current = ''; sigKey.current = ''; return { frame: { w: c.w, h, shapes: [], label: 'Pressure profile' }, still: true }; }
    const spans = spansNow(hidden), f0 = Math.max(12, c.type.sm), m = motion.current!, now = clock.now();
    m.reduce = !!c.still;
    let below = true, f = f0;
    const key = geoKey(c.w, h, spans, inp.goal, inp.hl?.v.join() ?? '', inp.bf?.v.join() ?? ''), sig = valueSig(inp.goal, spans, !!inp.hl, !!inp.bf);
    if (key === planKey.current && sig !== sigKey.current && plan.current) {
      // (the layout stands but a number or a state the target is made of moved, an LPV or LHV alone for one: the same plan, aimed at the new goal, so the bracket and the table follow, audit M4)
      sigKey.current = sig;
      plan.current = { ...plan.current, p: { ...plan.current.p, goal: inp.goal } };
      m.aim(inp.goal, plan.current.p, now);
      m.tick(now);
      kick();
    }
    if (key !== planKey.current) {
      let p = planBelow(c.w, h, f0, inp.goal, inp.hl, inp.bf, spans, SNAP_NAME);
      // (no room for the strips under the plot: the chart alone; no room for that either: the compact chart)
      if (!p) { below = false; f = fitType(c.w, h, f0); p = planInside(c.w, h, f, inp.goal, inp.hl, inp.bf, spans, SNAP_NAME); }
      if (!p || !old) {
        plan.current = null; planKey.current = ''; sigKey.current = ''; stop();
        return { frame: old ? profileFrame(old, { w: c.w, h, pal: c.pal }, lock.current).frame : { w: c.w, h, shapes: [], label: '' }, still: false };
      }
      planKey.current = key; sigKey.current = sig;
      plan.current = { p, below };
      m.aim(inp.goal, p, now);
      m.tick(now);
      kick();
    }
    return { frame: frameNow(c, now)!, still: true };
  };

  /** The EUS-PPG's line under the note and its words for a screen reader, for the model as it stands: both operands beside the gradient, or why there is none (audit M3, H3). */
  const noteNow = () => {
    const f = latest.frame, hid = hiddenNow();
    return eusNote(f ? (fpFromFrame(f) as Record<string, unknown>) : null, !!f && !hid?.has('pv') && !hid?.has('eus'));
  };
  // a new model frame aims the chart when what it prints changed (the layout kept apart from the numbers it is aimed at); the label for a screen reader is rewritten once a second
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
      // (a target that moved, or the first one: the hidden table is read again from it, and the EUS line's numbers are written in their places)
      if (told.current !== sigKey.current) {
        told.current = sigKey.current;
        const t = noteNow().line;
        if (line.current && line.current.textContent !== t) line.current.textContent = t;
        setRev((n) => n + 1);
      }
      const now = clock.now();
      if (now - spoke > 1000) {
        spoke = now;
        const say = noteNow().say, items = profileLabel(itemsOf(inp), !!inp.hidden?.has('pv')) + (!inp.hidden?.has('pv') ? bracketSummary(inp) : '') + (say ? ` ${say}` : '');
        setLabel((o) => (o === items ? o : items));
      }
    });
    return () => { off(); stop(); };
  }, [h]);

  const aria = label || 'Pressure profile along the selected path';
  return (
    <div className={host.view} data-pane="profile">
      <div className="chart-box" style={host.box(h0)}>
        <Cv at={cv.ref}><Chart tag="profile" glide={false} painter={painter} deps={[h, snap, rev]} label={aria}
          build={(c) => {
            ctx.current = c;
            planKey.current = '';
            const r = aim(c), rest = frameRest(c);
            return { ...r.frame, label: aria, ...(rest ? { tableOf: { ...rest, label: aria } } : null) };
          }} /></Cv>
      </div>
      <div className="chart-side">
        <div className="sub"><span className="profile-intro">{NOTE_LINE} </span><span ref={line} className="num" /></div>
      </div>
    </div>
  );
}

// The HVPG catheter's tracing as a slide's data card (the tool-hvpg.js, `tool: { kind: 'hvpg' }`): the one pressure monitor on the HVPG script, the readings the slide's state settles at.
//   catheter: true on a slide whose figure has the catheter (cath 'free' | 'wedge' | 'result'): the card shows the step the catheter is at, the slide's number as the callout prints it, and the
//     trace rides the balloon: arriving on the wedge slide, the pressure rises over the balloon's own fill time; arriving on 'result' holds the finished tracing.
//   no catheter: stepped onto going forward it shows the free pressure and waits; each Next takes the next reading (the balloon up and the pressure riding it to the wedge, then the HVPG); Back
//     takes them back. Jumped to, or gone back to, it shows the finished tracing at once. `hvpgSteps` (ui/talk/tool-step.ts) is the Next and Back the presenter hands it.
// The trace is recorded as the clock passes (trace-tape, in the copied monitor): a jump writes the finished tape at once, a step writes it as time runs. Pure parts: stepsOf, targetOf.
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { clock, DOM } from '../../clock/frame.ts';
import { smoothstep } from '../../shared/motion.ts';
import { latest } from '../../engine/index.ts';
import { Monitor, type MonSource } from '../tests/ir/Monitor.tsx';
import { usePaneHost } from '../tests/Cv.tsx';
import { WAITING_ATTR } from '../charts/fit.ts';
import { ChartEnv } from '../charts/Chart.tsx';
import { hvpgFrame, type TraceSt } from '../tests/ir/hvpg.ts';
import { T, newWave, syncWave } from '../tests/kit/hvpg-clock.js';
import { HVPG_STEPS, STEP_T, stepsOf, levelsOf, startAt } from './hvpg-plan.ts';
import { setToolStep } from './tool-step.ts';
import { claimSlide } from './slide-claim.ts';
import { cathScript } from '../deck/cath-clock.ts';
import { tenthGap } from '../../engine/hales/core/gap.js';
import { wedgeNotIsolated } from '../../engine/hv-flag.ts';
import { reduceMotionMQ } from '../tests/kit/motion.js';

/** How long the tracing's levels take to ease to a new state on the slide (ms). */
const LEVEL_EASE_MS = 600;
const REDUCED = (): boolean => !!reduceMotionMQ?.matches;

type Rec = Record<string, unknown>;
/** What the card was showing when it was last taken down: a card that comes back within a moment (the next slide of the same measurement, or its re-mount) carries on from there (card-keep.js). */
let kept: { at: number; t: number; at0: number } | null = null;
const KEEP_MS = 1500;

export function HvpgTool({ fp, cath, catheter, forward, rewedge = false }: { fp: Rec | null; cath: unknown; catheter: boolean; forward: boolean; rewedge?: boolean }) {
  const follow = stepsOf({ catheter }, cath);
  // (a wedge the engine calls not isolated reads low: `low` while the catheter's result stands, before the contrast; then "Not isolated", no HVPG: hvpg-script.js scriptOf)
  const leak = wedgeNotIsolated(fp), low = leak && follow === 'result';
  const lv = useMemo(() => levelsOf(fp, leak), [fp, leak]);
  const host = usePaneHost();
  const first = useRef(true);
  // (on paper, the lecture notes: the whole tracing, free then wedged then released, filling the plot, whichever step the slide's catheter is at: a textbook prints the record, not
  // its first seconds; rendered to markup, no effect runs, so it starts there: notes-charts.ts)
  const paper = !!useContext(ChartEnv)?.print;
  const [at, setAt] = useState<number>(() => (paper ? 2 : follow ? HVPG_STEPS.indexOf(follow) : forward ? 0 : 2));
  const [n, setN] = useState(0);
  const L = useRef({ leak, low, rewedge, lv, t: paper ? STEP_T[HVPG_STEPS[at]!] : 0, to: 0, running: false, easing: false, at: -1, follow: false, off: null as null | (() => void) });
  L.current.follow = !!follow; L.current.leak = leak; L.current.low = low; L.current.rewedge = rewedge;
  // (readings that land after the card: the monitor's first frame already has them, never zeros)
  L.current.lv ??= lv;
  // a new state on the slide (a control pressed: the beta-blocker's response, a what-if) eases the levels from where they stand to the new ones, and the tracing redraws as they move
  // (the levels were set and never drawn: the chart's deps did not hold them, so "None" left the trace at the slide's own HVPG; Landmark trials 3, 26 Nov)
  const [lvN, setLvN] = useState(0);
  useEffect(() => {
    const c = L.current, from = c.lv;
    if (!lv || !from || REDUCED() || (from.fhvp === lv.fhvp && from.whvp === lv.whvp)) { c.lv = lv; c.easing = false; setLvN((x) => x + 1); return; }
    const t0 = clock.motionAt(), hold = clock.hold('hvpg-tool-levels', DOM);
    c.easing = true;
    const off = clock.on('tween', () => {
      const k = Math.min(1, (clock.motionAt() - t0) / LEVEL_EASE_MS), e = smoothstep(k);
      const fhvp = from.fhvp + (lv.fhvp - from.fhvp) * e, whvp = from.whvp + (lv.whvp - from.whvp) * e;
      c.lv = k >= 1 ? lv : { fhvp, whvp, hvpg: tenthGap(whvp, fhvp) as number };
      if (k >= 1) { c.easing = false; end(); setLvN((x) => x + 1); }
    }, 0, { name: 'HvpgTool 1' });
    let done = false;
    const end = () => { if (done) return; done = true; off(); hold.release(); };
    clock.invalidate('hvpg-tool-levels', DOM);
    return () => { end(); c.easing = false; };
  }, [lv]);
  const stepped = useRef(false);
  useEffect(() => { if (follow) setAt(HVPG_STEPS.indexOf(follow)); }, [follow]);
  const src = useMemo<MonSource>(() => {
    const key = {}, wave = newWave(), st: TraceSt = { ph: 'run', t: 0, v: null, blocked: false, running: false, wave, leak: false, low: false, rewedge: false };
    return {
      id: 'hvpg-tool', label: () => 'HVPG catheter tracing',
      active: () => L.current.running || L.current.easing,
      frame(w, h) {
        const c = L.current;
        st.t = c.t; st.v = c.lv ?? { fhvp: 0, whvp: 0, hvpg: 0 }; st.running = c.running; st.leak = c.leak; st.low = c.low; st.rewedge = c.rewedge;
        if (c.running) syncWave(wave, latest.frame, c.t, clock.now());
        // (the spoken label holds the HVPG back too, until the subtraction is on the trace: the headline's rule, T.sum)
        const free = c.lv ? c.lv.fhvp.toFixed(1) : '', whole = c.lv && c.t >= T.sum ? `, HVPG ${c.lv.hvpg.toFixed(1)}` : '';
        const said = !c.lv ? '' : c.leak && !c.low ? `: free ${free}, wedge ${c.lv.whvp.toFixed(1)}, HVPG not valid` : `: free ${free}, wedged ${c.lv.whvp.toFixed(1)}${whole} mmHg`;
        return hvpgFrame(key, st, w, h, `HVPG catheter tracing${said}`);
      },
    };
  }, []);
  // the clock runs to the time of the reading the card is at: a step forward is written as time passes (the balloon up, the pressure riding it), a step back or a jump is written at once
  useEffect(() => {
    const c = L.current, to = STEP_T[HVPG_STEPS[at]!];
    c.off?.(); c.off = null;
    const k = first.current ? kept : null, fresh = first.current;
    first.current = false;
    const from = fresh ? startAt({ to, carry: k && clock.now() - k.at0 < KEEP_MS && k.at < at ? k.t : null, follow: !!follow, figure: cathScript.on ? cathScript.t : null, forward }) : c.t;
    c.to = to; c.t = from; c.at = at;
    if (!c.lv || from >= to) { c.t = to; c.running = false; setN((x) => x + 1); return; }
    c.running = true; setN((x) => x + 1);
    const hold = clock.hold('hvpg-tool', DOM);
    const off = clock.on('tween', (f) => {
      const dt = f.motionDt;
      // (with the catheter on the figure the card reads the figure's own time (scene-link.ts, the one hvpg-clock script), so the trace steps in the frame the balloon fills; with none, its own)
      c.t = Math.min(c.to, c.follow && cathScript.on ? Math.max(c.t, cathScript.t) : c.t + dt);
      if (c.t >= c.to) { c.running = false; setN((x) => x + 1); c.off?.(); c.off = null; }
    }, 0, { name: 'HvpgTool 2' });
    let done = false;
    c.off = () => { if (done) return; done = true; off(); hold.release(); };
    return c.off;
  }, [at, !!lv]);
  useEffect(() => () => { kept = { at: L.current.at, t: L.current.t, at0: clock.now() }; }, []);
  // Next and Back on the slide (a card that takes its readings one Next at a time): ui/talk/tool-step.ts, asked by the presenter's move
  useEffect(() => {
    if (follow) { setToolStep(null); return; }
    const can = (dir: 1 | -1) => (dir > 0 ? at < 2 : stepped.current && at > 0);
    setToolStep({ can, step: (dir) => { if (!can(dir)) return false; stepped.current = true; setAt(at + dir); return true; } });
    return claimSlide('step', () => setToolStep(null));   // (a leaving HVPG card never clears the arriving card's stepper: slide-claim.ts)
  }, [at, follow]);
  return (
    <div className="pz-mon pz-hvpg dock-pane-host" data-instrument="hvpg" data-reading={at < 2 ? 'pending' : undefined}>
      {/* (no readings yet: the monitor's box, empty, at its height, never a tracing of zeros) */}
      {lv ? <Monitor src={src} h={190} deps={[n, at, lvN, leak, low, rewedge]} className="chart-box hvpg-box" />
        : <div className="chart-box hvpg-box" style={host.box(190)} data-fit={host.slide ? undefined : ''} {...{ [WAITING_ATTR]: '' }} />}
      {!follow && (
        <ol className="mon-steps" aria-label="Readings, one for each Next" data-at={at}>
          {([['FHVP', 'Free pressure'], ['WHVP', 'Wedge pressure'], ['HVPG', 'Wedge minus free']] as const).map(([k, t], i) => (
            <li key={k} title={t} data-state={i < at ? 'done' : i === at ? 'now' : undefined}><span className="ms-dot"><b>{i + 1}</b></span><span>{k}</span></li>
          ))}
        </ol>
      )}
    </div>
  );
}
